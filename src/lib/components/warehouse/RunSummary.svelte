<script lang="ts">
	import { onMount } from 'svelte';
	import { getPackShortfall, type Order, type Run } from '#lib/data/warehouse.ts';

	let { run, onreset }: { run: Run; onreset: () => void } = $props();

	// The button that ended the run is gone, so focus would fall to <body>. Landing on the
	// heading restores it and reads the result.
	let heading: HTMLElement;
	onMount(() => heading.focus());

	function resultOf({ orderId, status }: Order) {
		const lines = run.orderLines.filter((l) => l.orderId === orderId);
		const ordered = lines.reduce((sum, l) => sum + l.qtyOrdered, 0);
		const shipped = lines.reduce((sum, l) => sum + l.qtyShipped, 0);
		const missing = getPackShortfall(orderId, run.orderLines, run.picks)
			.map((s) => `${s.missingQty} ${s.itemName}`)
			.join(', ');

		if (status === 'Held')
			return `Held in staging, waiting on ${missing}. Ships complete when stock arrives.`;
		if (shipped >= ordered) return `Shipped complete, ${ordered} units.`;
		return `Shipped short, ${shipped} of ${ordered} units. Missing ${missing}.`;
	}

	const heldCount = $derived(run.orders.filter((o) => o.status === 'Held').length);
	const pickCount = $derived(run.picks.filter((p) => p.status !== 'Short').length);
</script>

<div class="text-ink-strong mx-auto max-w-xl py-6 text-sm">
	<h3 bind:this={heading} tabindex="-1" class="text-2xl font-bold">Shift summary</h3>
	<p class="text-ink-muted mt-1">
		{run.orders.length - heldCount} of {run.orders.length} orders shipped today{heldCount > 0
			? `, ${heldCount} held`
			: ''}.
	</p>

	<h4 class="mt-6 font-semibold">Orders</h4>
	<ul class="mt-2 space-y-2">
		{#each run.orders as order (order.orderId)}
			<li class="border-edge bg-surface-raised rounded-md border px-3 py-2">
				<span class="font-mono text-xs font-semibold">Order #{order.orderId}</span>
				<span class="text-ink-muted">{order.customer}</span>
				<p class="mt-0.5">{resultOf(order)}</p>
			</li>
		{/each}
	</ul>

	<!-- A location code stays on one line; it is hard to read broken at a hyphen. -->
	<h4 class="mt-6 font-semibold">On the floor</h4>
	<ul class="mt-2 list-disc space-y-1 pl-5">
		<li>{pickCount} picks confirmed.</li>
		{#each run.emptyReports as { location, itemName }, i (i)}
			<li><span class="whitespace-nowrap">{location}</span> reported empty ({itemName}).</li>
		{:else}
			<li>No locations reported empty.</li>
		{/each}
		{#each run.replenishments as { qty, itemName, location }, i (i)}
			<li>
				Replenished {qty}
				{itemName} from reserve to
				<span class="whitespace-nowrap">{location}</span>.
			</li>
		{:else}
			<li>No replenishments.</li>
		{/each}
	</ul>

	<button type="button" class="btn btn-primary mt-6" onclick={onreset}> Run another shift </button>
</div>
