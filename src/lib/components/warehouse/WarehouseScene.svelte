<script lang="ts">
	import { onDestroy } from 'svelte';
	import { WAREHOUSE_NAME, physicalOnHand, type Run } from '#lib/data/warehouse.ts';

	let { run }: { run: Run } = $props();

	// Loose goods are colour-coded by SKU, so an item can be followed from the rack to the cart to
	// staging. Fill, then edge: green, plum, amber, blue, terracotta, periwinkle.
	const TONES = [
		['#a3c99d', '#3d7a31'],
		['#c98ec8', '#6f2a6d'],
		['#efd48a', '#b18816'],
		['#a8c4e6', '#3f6ea8'],
		['#f0b49a', '#c05a28'],
		['#bfb3d9', '#5b4a8a']
	];

	/** Which rack column holds this SKU, and so where the workers walk to. */
	const columnOf = (sku: string) => run.inventory.findIndex((item) => item.sku === sku);

	function tone(sku: string) {
		const [fill, edge] = TONES[columnOf(sku)];
		return `background: ${fill}; border-color: ${edge};`;
	}

	/** Cartons shown per rack column, as a coarse gauge of stock on hand. */
	const stockBars = (qty: number) => [0, 3, 7].filter((step) => qty > step).length;

	const skusWith = (status: string) =>
		run.picks.filter((p) => p.status === status).map((p) => p.sku);
	const packed = $derived(skusWith('Packed').slice(0, 12));

	// `at` is a CSS class, `carrying` a SKU, and `column` the rack column to walk to.
	const worker = () => ({ at: 'home', left: false, walking: false, carrying: '', column: 0 });
	let picker = $state(worker());
	let runner = $state(worker());
	let puzzled = $state(false);
	let shelfFlash = $state(false);
	let packFlash = $state(false);
	let truck = $state('');
	let cartAway = $state(false);
	/** Overrides the cart's contents mid-walk, so they change when the picker arrives. */
	let cartShown = $state<string[] | null>(null);

	/** The legs move exactly while the body does: from the CSS transition on `left`. */
	function onWalk(e: TransitionEvent, who: typeof picker, walking: boolean) {
		if (e.propertyName !== 'left' || e.target !== e.currentTarget) return;
		who.walking = walking;
		if (!walking && who.at === 'home') who.left = false;
	}

	/*
		Each worker, and the truck, makes one timed trip at a time. A new trip cancels the old one,
		whose pending wait then never resolves, so its remaining steps never run.
	*/
	type Mover = 'picker' | 'runner' | 'truck';
	const timers: Partial<Record<Mover, ReturnType<typeof setTimeout>>> = {};
	const wait = (who: Mover, ms: number) =>
		new Promise((done) => (timers[who] = setTimeout(done, ms)));
	const cancel = (who: Mover) => clearTimeout(timers[who]);
	const cancelAll = () => (['picker', 'runner', 'truck'] as const).forEach(cancel);
	onDestroy(cancelAll);

	/** Starts a picker trip from rest, so a trip cut short never strands the cart at staging. */
	function sendPicker(at: string, column = picker.column) {
		cancel('picker');
		Object.assign(picker, { at, column, left: at === 'rack', carrying: '' });
		puzzled = cartAway = false;
		cartShown = null;
	}

	export function reset() {
		cancelAll();
		sendPicker('home');
		Object.assign(runner, { at: 'home', left: false, carrying: '' });
		shelfFlash = packFlash = false;
		truck = '';
	}

	/** Walks to the rack, lifts the item, and drops it in the cart. Call before the cart changes. */
	export async function pick(sku: string) {
		sendPicker('rack', columnOf(sku));
		cartShown = [...run.cart];
		await wait('picker', 700);
		picker.carrying = sku;
		await wait('picker', 600);
		Object.assign(picker, { at: 'home', left: false });
		await wait('picker', 450);
		picker.carrying = '';
		cartShown = null;
	}

	/** The same trip, but the slot is empty: a beat at the rack, then back with nothing. */
	export async function short(sku: string) {
		sendPicker('rack', columnOf(sku));
		await wait('picker', 700);
		puzzled = true;
		await wait('picker', 800);
		puzzled = false;
		Object.assign(picker, { at: 'home', left: false });
	}

	/** Wheels the cart to staging, unloads it, and brings it back. Call before the cart empties. */
	export async function stage() {
		sendPicker('away');
		cartAway = true;
		cartShown = [...run.cart];
		await wait('picker', 700);
		cartShown = [];
		await wait('picker', 300);
		Object.assign(picker, { at: 'home', left: true });
		cartAway = false;
		cartShown = null;
	}

	export async function pack() {
		sendPicker('away');
		packFlash = true;
		await wait('picker', 700);
		packFlash = false;
		await wait('picker', 200);
		Object.assign(picker, { at: 'home', left: true });
	}

	/** The dock stays empty for a beat, so the truck that backs in reads as a new one. */
	export async function ship() {
		cancel('truck');
		truck = 'leaving';
		await wait('truck', 2800);
		truck = 'arriving';
		await wait('truck', 1200);
		truck = '';
	}

	/** Carries a carton from receiving to the rack. It lands at 1500ms, along with the stock. */
	export async function replen(sku: string) {
		cancel('runner');
		Object.assign(runner, { at: 'home', carrying: sku, column: columnOf(sku) });
		await wait('runner', 600);
		runner.at = 'rack';
		await wait('runner', 900);
		runner.carrying = '';
		shelfFlash = true;
		await wait('runner', 600);
		shelfFlash = false;
		Object.assign(runner, { at: 'home', left: true });
	}
</script>

{#snippet truckArt(name: string)}
	<img class="ink-art absolute h-full w-full" src="/illustrations/sim/{name}.svg" alt="" />
	{#each [8.3, 20.8, 72.5] as left (left)}
		<img
			class="wheel ink-art absolute top-[71.9%] w-[13.33%]"
			style="left: {left}%"
			src="/illustrations/sim/wheel.svg"
			alt=""
		/>
	{/each}
{/snippet}

{#snippet figure(name: string, who: typeof picker)}
	<div
		class={['worker', name, who.at, { walking: who.walking, 'face-left': who.left }]}
		style="--column: {who.column}"
		ontransitionrun={(e) => onWalk(e, who, true)}
		ontransitionend={(e) => onWalk(e, who, false)}
		ontransitioncancel={(e) => onWalk(e, who, false)}
	>
		<div class={['absolute inset-0', who.left && '-scale-x-100']}>
			{#each ['left-[5px]', 'left-[11px]'] as side (side)}
				<img
					class="leg ink-art absolute top-[33px] h-4 w-2 origin-[50%_2px] {side}"
					src="/illustrations/sim/worker-leg.svg"
					alt=""
				/>
			{/each}
			<img
				class="torso ink-art absolute h-[37px] w-6"
				src="/illustrations/sim/worker-{name}.svg"
				alt=""
			/>
			{#if who.carrying}
				<div
					class="carton carried absolute top-5 right-[calc(3px-var(--carton))]"
					style={tone(who.carrying)}
				></div>
			{/if}
		</div>
		{#if name === 'picker' && puzzled}
			<div
				class="puzzled text-ember-800 absolute -top-[17px] left-1/2 -translate-x-1/2 rounded-md border-[1.5px] border-[#3b2a1e] bg-white px-[5px] py-0.5 text-xs leading-none"
			>
				?
			</div>
		{/if}
	</div>
{/snippet}

<!-- Cartons, the rack and the cart are plain boxes because their number and colour change. -->
<div
	class="scene border-edge bg-band relative shrink-0 overflow-hidden border-b font-bold whitespace-nowrap"
	aria-hidden="true"
>
	<div
		class="stand right-(--dock-out) left-(--dock-in) h-[66%] rounded-t-md border-2 border-b-0 bg-[light-dark(#fbf6ea,#2a231b)] pt-[7px] text-center text-[13px] max-[640px]:text-[11px]"
	>
		{WAREHOUSE_NAME}
	</div>
	<div
		class="absolute inset-x-0 bottom-0 h-(--ground) border-t-2 bg-[light-dark(#e2dccd,#382e23)]"
	></div>

	<div class="stand truck inbound">{@render truckArt('truck-in')}</div>
	<div class="stand conveyor mb-[5px] h-1.5 w-[10%]">
		{#each [0, 22, 44, 66, 88] as left (left)}
			<div
				class="absolute -bottom-[3px] size-1.5 rounded-full border-[1.5px] bg-[#d3d8de]"
				style="left: {left}%"
			></div>
		{/each}
	</div>
	<div class="stand label left-[calc(var(--receiving)+var(--carton)+7px)]">Receiving</div>
	<div
		class="stand area left-(--receiving) h-[calc(var(--carton)*2+12px)] w-[calc(var(--carton)*2+14px)] items-end gap-[3px]"
	>
		<div class="carton sealed"></div>
		<div class="carton sealed"></div>
	</div>
	{@render figure('runner', runner)}

	<div
		class={[
			'stand shelf die-cut left-(--rack) flex h-[calc(var(--carton)*3+22px)] gap-0.5 rounded-t-[3px] border-2 border-[#3b2a1e] bg-[#c8914f] p-[3px] transition-shadow duration-300',
			shelfFlash && 'shadow-[0_0_14px_3px_var(--color-accent-400)]'
		]}
	>
		{#each run.inventory as item (item.sku)}
			<div
				class="shelf-col flex w-[calc(var(--carton)+4px)] flex-col-reverse items-center gap-0.5 rounded-[1px] border border-[#3b2a1e] bg-[#f2d3a0] pb-px"
				title="{item.itemName} ({physicalOnHand(item)})"
			>
				{#each { length: stockBars(physicalOnHand(item)) } as _, i (i)}
					<div class="carton placed" style={tone(item.sku)}></div>
				{/each}
			</div>
		{/each}
	</div>
	{@render figure('picker', picker)}

	<!-- Holds CART_CAPACITY (6): two across, three down. -->
	<div class={['stand cart', cartAway && 'cart-away']}>
		<div
			class="die-cut absolute bottom-[5px] flex h-[calc(var(--carton)*3+8px)] w-[calc(var(--carton)*2+10px)] flex-wrap-reverse content-start gap-px overflow-hidden rounded-b-[3px] border-[1.5px] border-t-0 border-[#3b2a1e] bg-[light-dark(#fff,#e9e4d8)] p-px"
		>
			{#each cartShown ?? run.cart as sku, i (i)}
				<div class="carton placed" style={tone(sku)}></div>
			{/each}
		</div>
		<div
			class="absolute -right-[3px] bottom-[5px] h-[calc(var(--carton)*3+11px)] w-[5px] rounded-tr-[3px] border-t-[1.5px] border-r-[1.5px]"
		></div>
		<div class="absolute bottom-0 left-[3px] size-[5px] rounded-full bg-current"></div>
		<div class="absolute right-[5px] bottom-0 size-[5px] rounded-full bg-current"></div>
	</div>

	<!-- Holds 12 cartons: four across, three down. -->
	<div class="stand label left-[calc(var(--staging)+var(--carton)*2+7px)]">Staging</div>
	<div
		class={[
			'stand area staging left-(--staging) h-[calc(var(--carton)*3+12px)] w-[calc(var(--carton)*4+15px)] flex-wrap-reverse content-start gap-0.5 overflow-hidden [direction:rtl]',
			packFlash && 'pack-flash'
		]}
	>
		{#each packed as _, i (i)}
			<div class="carton sealed placed"></div>
		{/each}
		{#each skusWith('Staged').slice(0, 12 - packed.length) as sku, i (i)}
			<div class="carton placed" style={tone(sku)}></div>
		{/each}
		<!-- A held order's goods stay loose, outlined so they read as set aside. -->
		{#each skusWith('Held').slice(0, 6) as sku, i (i)}
			<div
				class="carton placed outline-ember-700 outline-1 outline-offset-1 outline-dashed"
				style={tone(sku)}
			></div>
		{/each}
	</div>
	<div class="stand truck outbound {truck}">{@render truckArt('truck-out')}</div>
</div>

<style>
	.scene {
		/* One carton size everywhere, so goods keep their size as they move. */
		--carton: 10px;
		/* Scale the outbound and inbound trucks. */
		--u: 1;
		--u-in: 0.85;
		/* Height of the floor strip; everything stands on its top edge. */
		--ground: 20%;
		/* Where things stand. The workers' stops at the rack are derived from --rack. */
		--truck-in: 88%;
		--dock-in: 12%;
		--receiving: 22%;
		--rack: 34%;
		--picker: 52%;
		--cart: 56%;
		--staging: 60%;
		--picker-away: 62%;
		--cart-away: 63%;
		--dock-out: 15%;
		--truck: 85%;

		height: 210px;
		/* Matches the illustrations' ink. */
		color: light-dark(#3b2a1e, #d6cdbf);
		font-size: 10px;
	}

	.stand,
	.worker {
		position: absolute;
		bottom: var(--ground);
	}

	/* Clear of the workers' hard hats. */
	.label {
		margin-bottom: 54px;
		translate: -50%;
		z-index: 5;
	}

	.truck {
		/* The drawing leaves 2px under the wheels at full size. */
		margin-bottom: calc(-2px * var(--u));
		width: calc(120px * var(--u));
		height: calc(64px * var(--u));
	}

	/* Mirrored, so its trailer backs onto the building and the cab points away. */
	.inbound {
		--u: var(--u-in);
		right: var(--truck-in);
		transform: scaleX(-1);
	}

	.outbound {
		left: var(--truck);
		transition: transform 1s ease-in;
	}

	.leaving {
		transform: translateX(220%);
	}

	.conveyor {
		left: 12%;
		background: repeating-linear-gradient(to right, currentColor 0 4px, transparent 4px 7px) top /
			100% 2px no-repeat;
	}

	.area {
		display: flex;
		padding: 3px;
		border: 1.5px dashed;
		border-bottom: none;
		border-radius: 3px 3px 0 0;
	}

	.pack-flash {
		border-color: var(--color-ember-600);
	}

	.worker {
		width: 24px;
		height: 49px;
		z-index: 10;
		transition: left 0.4s ease-in-out;
	}

	.runner {
		left: 24%;
		transition-duration: 0.7s;
	}

	.picker {
		left: var(--picker);
	}

	.picker.away {
		left: var(--picker-away);
	}

	/* The centre of the column: one pitch per index, then half a column, less half the worker. */
	.worker.rack {
		left: calc(
			var(--rack) + 5px + var(--column) * (var(--carton) + 6px) + (var(--carton) + 4px) / 2 - 12px
		);
	}

	.cart {
		left: var(--cart);
		width: calc(var(--carton) * 2 + 14px);
		height: calc(var(--carton) * 3 + 14px);
		transition: left 0.4s ease-in-out;
		z-index: 9;
	}

	.cart-away {
		left: var(--cart-away);
	}

	/* Cartons, rack and cart keep their colours in both themes. Loose goods are tinted inline. */
	.carton {
		width: var(--carton);
		height: var(--carton);
		flex-shrink: 0;
		border: 1.5px solid #3b2a1e;
		border-radius: 2px;
	}

	/* Packed: every item becomes the same cardboard with a stripe of tape. */
	.sealed {
		background: linear-gradient(#b77a3c 0 0) center / 100% 2px no-repeat #e6bd85;
	}

	:global(.dark) .die-cut {
		outline: 1px solid rgb(255 248 235 / 0.8);
	}

	@media (prefers-reduced-motion: no-preference) {
		.area {
			transition: 0.25s ease;
			transition-property: box-shadow, border-color;
		}

		.pack-flash {
			box-shadow: 0 0 8px 1px var(--color-ember-400);
		}

		/* Legs swing and the figure bobs for exactly as long as the worker is moving. */
		.walking .leg {
			animation: stride 0.3s ease-in-out infinite alternate;

			& + .leg {
				animation-direction: alternate-reverse;
			}
		}

		.walking :is(.torso, .carried) {
			animation: bob 0.15s ease-in-out infinite alternate;
		}

		/* Wheels turn with the truck: forward as it pulls out, back as it reverses in. */
		.leaving .wheel {
			animation: roll 0.45s linear infinite;
		}

		.arriving {
			animation: arrive 1s cubic-bezier(0.2, 0.7, 0.3, 1);

			.wheel {
				animation: roll 0.6s linear infinite reverse;
			}
		}

		/* A carton settles as it is set down, wherever it lands. */
		.placed {
			animation: set-down 0.22s var(--ease-spring) backwards;
		}

		.puzzled {
			animation: pop 0.2s var(--ease-spring) backwards;
		}
	}

	@keyframes stride {
		from {
			rotate: -24deg;
		}
		to {
			rotate: 24deg;
		}
	}

	@keyframes bob {
		to {
			translate: 0 -1px;
		}
	}

	@keyframes roll {
		to {
			rotate: 360deg;
		}
	}

	@keyframes arrive {
		from {
			transform: translateX(220%);
		}
	}

	@keyframes set-down {
		from {
			translate: 0 -5px;
			scale: 0.75;
		}
	}

	@keyframes pop {
		from {
			scale: 0.4;
		}
	}

	/* Not zero: the walk is read from the transition's own events. */
	@media (prefers-reduced-motion: reduce) {
		.worker,
		.cart,
		.outbound {
			transition-duration: 0.01s;
		}
	}

	/* On a wide modal the fixed-size figures would look lost, so the scene is drawn larger. */
	@media (min-width: 900px) and (min-height: 720px) {
		.scene {
			zoom: 1.2;
			--u: 0.85;
			--u-in: 0.72;
		}
	}

	/* A phone on its side: the scene is decoration, so hiding it frees height for the game. */
	@media (orientation: landscape) and (max-height: 500px) and (pointer: coarse) {
		.scene {
			display: none;
		}
	}

	/* On a narrow screen, spread the chain across the space that is actually there. */
	@media (max-width: 640px) {
		.scene {
			height: 160px;
			font-size: 8px;
			--carton: 7px;
			--u: 0.55;
			--u-in: 0.5;
			--truck-in: 89%;
			--dock-in: 13%;
			--receiving: 19%;
			--rack: 32%;
			--picker: 53%;
			--cart: 60%;
			--staging: 68%;
			--picker-away: 69%;
			--cart-away: 71%;
			--dock-out: 18%;
			--truck: 82.5%;
		}
	}
</style>
