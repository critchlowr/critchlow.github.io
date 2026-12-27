<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		type GamePhase,
		type PickStatus,
		createRun,
		waveRelease,
		executePick,
		reportEmpty,
		completeReplen,
		stageAll,
		packOrder,
		loadAll,
		shipAllLoaded,
		refreshOrderStatuses,
		allOrdersResolved,
		holdOrder,
		getShortQtyForSku,
		getReplenishableDemand,
		nextPickId
	} from '#lib/data/warehouse.ts';
	import WarehouseScene from './WarehouseScene.svelte';
	import OrderStatusBar from './OrderStatusBar.svelte';
	import PickingPanel, { CART_CAPACITY } from './PickingPanel.svelte';
	import InventoryTable from './InventoryTable.svelte';
	import RunSummary from './RunSummary.svelte';

	// Delays that keep the model in step with the animations in WarehouseScene.
	const PICK_WALK_MS = 1800;
	/** The runner's walk from receiving to the rack; stock lands when it ends. */
	const REPLEN_CARRY_MS = 1500;
	/** Waits before the runner sets off, so the slot is seen empty first. */
	const REPLEN_AFTER_PICK_MS = 2000;
	const REPLEN_AFTER_EMPTY_MS = 900;

	// Deeply reactive, so the model can mutate it in place and the UI follows.
	let run = $state(createRun());
	let scene: WarehouseScene;

	const anyPick = (status: PickStatus) => run.picks.some((p) => p.status === status);
	const stockOf = (sku: string) => run.inventory.find((i) => i.sku === sku)!;
	const openPick = (id: string) =>
		run.picks.find((p) => p.pickId === id && p.status === 'Assigned');
	const refresh = () => refreshOrderStatuses(run.orders, run.orderLines, run.picks);

	const phase = $derived.by<GamePhase>(() => {
		if (allOrdersResolved(run.orders)) return 'victory';
		if (run.picks.length === 0) return 'pre-wave';
		if (run.cart.length > 0 || anyPick('Assigned') || anyPick('Picked')) return 'picking';
		// A location reported empty may still be refilled from reserve.
		if (run.picks.some((p) => p.status === 'Short' && stockOf(p.sku).qtyAvailable > 0))
			return 'picking';
		if (anyPick('Staged')) return 'packing';
		return anyPick('Packed') ? 'loading' : 'picking';
	});

	// Reset and closing the dialog cancel every wait, which then never resolves. Otherwise a step
	// from the old run would change the new run's stock.
	let timers: ReturnType<typeof setTimeout>[] = [];
	const wait = (ms: number) => new Promise((done) => timers.push(setTimeout(done, ms)));
	const cancelTimers = () => timers.forEach(clearTimeout);
	onDestroy(cancelTimers);

	let announcement = $state('');
	// Some screen readers skip a repeat of identical text, so a trailing zero-width space
	// alternates. One announcement per action: a second would overwrite the first unread.
	function announce(message: string) {
		announcement = announcement.endsWith('​') ? message : message + '​';
	}

	export function reset() {
		cancelTimers();
		run = createRun();
		scene.reset();
		announce('Simulation reset. Ready to release a new wave.');
	}

	function wave() {
		run.picks = waveRelease(run.orders, run.orderLines, run.inventory);
		announce(`Wave released. ${run.picks.length} pick tasks created.`);
	}

	/** Sends the runner after `delay`, and calls `landed` once the stock is on the shelf. */
	async function replenish(sku: string, qty: number, delay: number, landed: () => void) {
		const { itemName, location } = stockOf(sku);
		run.replensInFlight++;
		run.replenishments.push({ itemName, location, qty });
		await wait(delay);
		scene.replen(sku);
		await wait(REPLEN_CARRY_MS);
		completeReplen(sku, qty, run.inventory, run.picks);
		landed();
		run.replensInFlight--;
		refresh();
		stageIfDone();
	}

	function pick(pickId: string) {
		const pick = openPick(pickId);
		if (!pick) return;
		const { orderId, lineNum, sku, fromLocation, qtyToPick } = pick;
		const { itemName } = stockOf(sku);

		// Before the cart changes, so the scene shows the old one until the picker walks back.
		scene.pick(sku);
		executePick(pick, run.inventory, run.orderLines);
		run.cart.push(sku);
		refresh();

		let narration = `Picked ${qtyToPick} ${itemName} from ${fromLocation}. Cart ${run.cart.length} of ${CART_CAPACITY}.`;

		const demand = getReplenishableDemand(
			orderId,
			lineNum,
			run.orderLines,
			run.picks,
			run.inventory
		);
		if (demand) {
			const qty = demand.replenQty;
			run.notice = `${qty} ${itemName} moving from reserve to the pick location.`;
			narration += ` Replenishment scheduled: ${qty} ${itemName} moving to ${fromLocation}.`;

			replenish(sku, qty, REPLEN_AFTER_PICK_MS, () => {
				stockOf(sku).qtyAllocated += qty;
				const pickId = nextPickId();
				const reissued = { pickId, orderId, lineNum, sku, fromLocation, qtyToPick: qty };
				run.picks.push({ ...reissued, status: 'Assigned' });
				run.notice = '';
				announce(`Replenishment complete. ${itemName} back at ${fromLocation}. Pick re-issued.`);
			});
		}

		announce(narration);
		stageIfDone();
	}

	function empty(pickId: string) {
		const pick = openPick(pickId);
		if (!pick) return;
		const { sku, fromLocation: location } = pick;
		const item = stockOf(sku);

		scene.short(sku);
		const { pickedQty, canReplen } = reportEmpty(pick, run.inventory, run.picks, run.orderLines);
		// A partial pick still goes in the cart.
		if (pickedQty > 0) run.cart.push(sku);
		run.emptyReports.push({ location, itemName: item.itemName });

		if (canReplen) {
			const qty = Math.min(getShortQtyForSku(sku, run.picks), item.qtyAvailable);
			replenish(sku, qty, REPLEN_AFTER_EMPTY_MS, () => {
				// Re-issued picks go to the back of the queue.
				const reissued = run.picks.filter((p) => p.sku === sku && p.status === 'Assigned');
				run.picks = [...run.picks.filter((p) => !reissued.includes(p)), ...reissued];
			});
		}

		announce(
			`Location ${location} reported empty. ` +
				(pickedQty > 0 ? `${pickedQty} of ${pick.qtyToPick} picked. ` : 'Nothing picked. ') +
				(canReplen ? 'Replenishment scheduled.' : 'Line will ship short.')
		);
		refresh();
		stageIfDone();
	}

	/**
	 * Stages the cart once it is full, or once nothing is left to pick and no replenishment is on
	 * the way. Delayed so the picker finishes walking the last item back first.
	 */
	async function stageIfDone() {
		if (run.staging || run.cart.length === 0) return;
		const pickingDone = !anyPick('Assigned') && run.replensInFlight === 0;
		if (run.cart.length < CART_CAPACITY && !pickingDone) return;

		run.staging = true;
		await wait(PICK_WALK_MS);
		const count = run.cart.length;
		// Before the cart is emptied, so the scene can wheel it over with items in it.
		scene.stage();
		stageAll(run.picks);
		run.cart = [];
		run.staging = false;
		refresh();
		announce(`Cart staged. ${count} ${count === 1 ? 'item' : 'items'} moved to staging.`);
	}

	function packReady(orderIds: string[]) {
		for (const id of orderIds) packOrder(id, run.orderLines, run.picks);
		refresh();
		scene.pack();
		announce(`Packed ${orderIds.length === 1 ? 'order' : 'orders'} ${orderIds.join(', ')}.`);
	}

	function shipShort(orderId: string) {
		if (!packOrder(orderId, run.orderLines, run.picks, true)) return;
		refresh();
		scene.pack();
		announce(`Order ${orderId} packed short.`);
	}

	function hold(orderId: string) {
		holdOrder(orderId, run.orders, run.picks);
		scene.pack();
		announce(`Order ${orderId} held in staging until stock arrives.`);
	}

	function ship() {
		const cartons = run.picks.filter((p) => p.status === 'Packed').length;
		loadAll(run.picks);
		shipAllLoaded(run.picks, run.orderLines, run.orders);
		scene.ship();
		announce(`Truck loaded with ${cartons} cartons and shipped.`);
	}
</script>

<!-- Outside every {#if}: a live region must exist before its text changes to be announced. -->
<p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

<WarehouseScene bind:this={scene} {run} />

<!-- min-h-0 lets this flex child shrink and scroll instead of squeezing the scene. -->
<div class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
	{#if phase === 'victory'}
		<RunSummary {run} onreset={reset} />
	{:else}
		<OrderStatusBar {run} />
		<PickingPanel {run} {phase} actions={{ wave, pick, empty, packReady, shipShort, hold, ship }} />
		<details class="mt-4">
			<summary class="text-ink-muted hover:text-ink-strong cursor-pointer text-sm font-medium">
				View Inventory
			</summary>
			<div class="mt-2"><InventoryTable inventory={run.inventory} /></div>
		</details>
	{/if}
</div>
