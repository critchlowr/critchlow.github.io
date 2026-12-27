<script lang="ts" module>
	export const CART_CAPACITY = 6;
</script>

<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import {
		getPackShortfall,
		physicalOnHand,
		type GamePhase,
		type Run
	} from '#lib/data/warehouse.ts';

	interface Props {
		run: Run;
		phase: GamePhase;
		actions: Record<'wave' | 'ship', () => void> &
			Record<'pick' | 'empty' | 'shipShort' | 'hold', (id: string) => void> & {
				packReady: (orderIds: string[]) => void;
			};
	}

	let { run, phase, actions }: Props = $props();

	const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
	const count = (items: { status: string }[], ...statuses: string[]) =>
		items.filter((item) => statuses.includes(item.status)).length;

	// The first Assigned pick in the queue is the current one.
	const current = $derived.by(() => {
		const pick = run.picks.find((p) => p.status === 'Assigned');
		const line = run.orderLines.find(
			(l) => l.orderId === pick?.orderId && l.lineNum === pick.lineNum
		);
		const order = run.orders.find((o) => o.orderId === pick?.orderId);
		const inv = run.inventory.find((i) => i.sku === pick?.sku);
		if (!pick || !line || !order || !inv) return null;
		return { pick, line, order, hasEnough: physicalOnHand(inv) >= pick.qtyToPick };
	});
	const heldCount = $derived(count(run.orders, 'Held'));

	/** Orders at the pack station, split by whether each can ship complete. */
	const packQueue = $derived(
		run.orders
			.filter((o) => run.picks.some((p) => p.orderId === o.orderId && p.status === 'Staged'))
			.map((o) => ({ ...o, shortfall: getPackShortfall(o.orderId, run.orderLines, run.picks) }))
	);
	const ready = $derived(packQueue.filter((o) => o.shortfall.length === 0));
	const short = $derived(packQueue.filter((o) => o.shortfall.length > 0));

	/*
		A change of view removes the button that was just pressed and drops focus on <body>
		(SC 2.4.3), so focus moves to the new view's heading, or to its first control. Only when
		focus was lost or resting here: a replenishment timer can also change the view, and must not
		pull focus off the Close button.
	*/
	let root: HTMLElement;
	let settled = false;
	const view = $derived(
		[phase, run.staging || (current?.hasEnough ?? 'wait'), ready.length, short.length].join()
	);
	$effect(() => {
		void view;
		// Never steal focus on first mount.
		if (!settled) {
			settled = true;
			return;
		}
		const active = document.activeElement;
		// Safari and Firefox keep focus on a button that was just disabled.
		const lost = !active || active === document.body || active.matches(':disabled');
		if (!lost && !(root.contains(active) && active.matches('[tabindex="-1"]'))) return;
		const target = root.querySelector('h3') ?? root.querySelector('button:enabled') ?? root;
		(target as HTMLElement).focus();
	});

	// min-h-11 keeps every action 44px tall, the site's minimum for a touch target.
	const button =
		'min-h-11 rounded-md py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed';
	const go = 'bg-action-go hover:bg-action-go-hover text-white';
	const warn = 'bg-action-warn hover:bg-action-warn-hover flex-1 text-white';
	const title = 'text-ink-strong text-base font-bold';
	const code = 'font-mono text-xs font-semibold';
	const alert = 'text-ember-800 dark:text-ember-200';
	const amber = 'border-accent-300 bg-accent-50 dark:bg-accent-900 rounded-md';
</script>

{#snippet action(
	label: string,
	style: string,
	onclick: () => void,
	attributes: HTMLButtonAttributes = {}
)}
	<button type="button" class="{button} {style}" {onclick} {...attributes}>{label}</button>
{/snippet}

<!-- tabindex="-1" so this can catch focus when a view has no heading. -->
<div
	bind:this={root}
	tabindex="-1"
	class="border-edge bg-surface-raised text-ink-muted rounded-md border text-xs"
>
	{#if phase === 'pre-wave'}
		<div class="p-4 py-6 text-center">
			<h3 tabindex="-1" class="text-ink-strong text-lg font-bold">Ready to start</h3>
			<p class="mt-1 text-sm">
				{plural(count(run.orders, 'Open'), 'order')} waiting, {plural(
					run.orderLines.length,
					'line'
				)} in total.
			</p>
			{@render action(
				'Wave orders',
				`bg-brand text-on-brand hover:bg-brand-strong mt-4 px-6`,
				actions.wave
			)}
			<p class="mt-2">Allocates inventory and creates the pick list.</p>
		</div>
	{:else if phase === 'picking'}
		<div class="border-edge flex items-center gap-2 border-b px-4 py-2">
			<span class="font-semibold">Cart</span>
			<div class="flex gap-0.5" aria-hidden="true">
				{#each { length: CART_CAPACITY } as _, i (i)}
					<div
						class="h-3 w-3 rounded-sm {i < run.cart.length
							? 'bg-accent-400 dark:bg-accent-500'
							: 'bg-warm-200 dark:bg-warm-600'}"
					></div>
				{/each}
			</div>
			<span class="font-mono">{run.cart.length}/{CART_CAPACITY}</span>
			<span class="ml-auto">Stages itself when full or when picking is done</span>
		</div>

		<div class="p-4">
			{#if run.notice}
				<div
					class="{amber} text-accent-800 dark:text-accent-200 dark:border-accent-600 mb-4 border px-4 py-3"
				>
					<p class="text-sm font-semibold">Replenishment scheduled</p>
					<p class="mt-1">{run.notice}</p>
				</div>
			{/if}

			{#if run.staging}
				<h3 tabindex="-1" class="{title} py-4 text-center">Taking the cart to staging</h3>
			{:else if current}
				{@const { pick, line, order, hasEnough } = current}
				{@const picked = count(run.picks, 'Picked', 'Staged', 'Packed', 'Loaded', 'Shipped')}
				<p class="mb-3 text-center font-medium">Pick {picked + 1} of {run.picks.length}</p>

				<div class="{amber} dark:border-accent-500 border-2 p-4">
					<div class="mb-3 flex items-center justify-between">
						<span class="{code} text-accent-700 dark:text-accent-200">Order #{pick.orderId}</span>
						<span>{order.customer}</span>
					</div>
					<div class="mb-4 text-center">
						<p class="text-ink-strong text-lg font-bold">{line.itemName}</p>
						<p class="mt-1 font-mono text-sm">{pick.sku}</p>
					</div>
					<dl class="mb-4 flex justify-center gap-6 text-center">
						{#each [['Location', pick.fromLocation], ['Ordered', line.qtyOrdered], ['Pick qty', pick.qtyToPick]] as [label, value] (label)}
							<div>
								<dt class="dark:text-accent-200 font-semibold">{label}</dt>
								<dd class="text-ink-strong mt-0.5 font-mono text-lg font-bold">{value}</dd>
							</div>
						{/each}
					</dl>
					{#if !hasEnough}
						<p
							id="short-reason"
							class="text-ember-700 dark:text-ember-300 mb-2 text-center font-medium"
						>
							The location doesn't have enough. Report it empty to continue.
						</p>
					{/if}
					<div class="flex gap-2">
						{@render action(
							'Confirm pick',
							`${go} disabled:bg-warm-300 dark:disabled:bg-warm-600 flex-1`,
							() => actions.pick(pick.pickId),
							{
								'aria-label': `Confirm pick: ${pick.qtyToPick} ${line.itemName} from ${pick.fromLocation}`,
								disabled: !hasEnough
							}
						)}
						{@render action('Report empty', warn, () => actions.empty(pick.pickId), {
							'aria-label': `Report empty: location ${pick.fromLocation}`,
							'aria-describedby': hasEnough ? undefined : 'short-reason'
						})}
					</div>
				</div>
			{:else}
				<div class="py-4 text-center">
					<h3 tabindex="-1" class={title}>Waiting for replenishment</h3>
					<p class="mt-1 text-sm">The runner is bringing stock from reserve.</p>
				</div>
			{/if}
		</div>
	{:else if phase === 'packing'}
		<div class="border-edge border-b px-4 py-3">
			<h3 tabindex="-1" class={title}>Pack station</h3>
			<p class="mt-0.5">
				Orders with every line picked can be packed. A short order can be held until stock arrives,
				or shipped without the missing units.
			</p>
		</div>

		<div class="space-y-3 p-4">
			{#if ready.length > 0}
				<div
					class="border-moss-300 bg-moss-50 dark:border-moss-600 dark:bg-moss-900 rounded-md border-2 p-4 text-sm"
				>
					<p class="text-moss-800 dark:text-moss-200 mb-2 font-medium">
						Complete and ready to pack:
					</p>
					<ul class="text-ink-strong mb-3 space-y-0.5">
						{#each ready as { orderId, customer } (orderId)}
							<li><span class={code}>Order #{orderId}</span> {customer}</li>
						{/each}
					</ul>
					{@render action(`Pack ${plural(ready.length, 'order')}`, `${go} w-full`, () =>
						actions.packReady(ready.map((o) => o.orderId))
					)}
				</div>
			{/if}

			{#each short as { orderId, customer, shortfall } (orderId)}
				{@const missing = shortfall.reduce((sum, line) => sum + line.missingQty, 0)}
				<div
					class="border-ember-300 bg-ember-50 dark:border-ember-600 dark:bg-ember-950 rounded-md border-2 p-4"
				>
					<div class="mb-2 flex items-center justify-between">
						<span class="{code} text-ink-strong">Order #{orderId}</span>
						<span>{customer}</span>
					</div>
					<p class="{alert} text-sm font-medium">
						Short {plural(missing, 'unit')}. Reserve can't cover it.
					</p>
					<ul class="{alert} mb-3 font-mono">
						{#each shortfall as line (line.lineNum)}
							<li>{line.sku} {line.itemName}: {line.missingQty} missing</li>
						{/each}
					</ul>
					<div class="flex gap-2">
						{@render action(
							'Hold order',
							`bg-action-neutral hover:bg-action-neutral-hover flex-1 text-white`,
							() => actions.hold(orderId),
							{ 'aria-describedby': `hold-help-${orderId}` }
						)}
						{@render action('Ship short', warn, () => actions.shipShort(orderId), {
							'aria-describedby': `short-help-${orderId}`
						})}
					</div>
					<ul class="text-ink-strong mt-3 space-y-1">
						<li id="hold-help-{orderId}">
							Hold: the order stays in staging and ships complete when stock arrives.
						</li>
						<li id="short-help-{orderId}">
							Ship short: the rest ships today. The missing units are backordered or canceled.
						</li>
					</ul>
				</div>
			{/each}
		</div>
	{:else}
		<div class="p-4 py-6 text-center">
			<h3 tabindex="-1" class="text-ink-strong text-lg font-bold">Ready to ship</h3>
			<p class="mt-1 text-sm">
				{plural(count(run.picks, 'Packed'), 'carton')} packed.{heldCount > 0
					? ` ${plural(heldCount, 'held order')} ${heldCount === 1 ? 'stays' : 'stay'} in staging.`
					: ''}
			</p>
			{@render action(
				'Load truck and ship',
				`bg-action-ship hover:bg-action-ship-hover mt-4 px-6 text-white`,
				actions.ship
			)}
		</div>
	{/if}
</div>
