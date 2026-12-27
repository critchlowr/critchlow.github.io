<script lang="ts">
	import { orderLineStatus, type OrderStatus, type Run } from '#lib/data/warehouse.ts';

	let { run }: { run: Run } = $props();

	// Each pairs a pale fill with text that clears 4.5:1 on it, in both themes.
	const waiting = 'bg-warm-200 text-warm-700 dark:bg-warm-700 dark:text-warm-200';
	const working = 'bg-accent-100 text-accent-700 dark:bg-accent-900 dark:text-accent-300';
	const staged = 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
	const done = 'bg-moss-100 text-moss-700 dark:bg-moss-900 dark:text-moss-300';
	const outbound = 'bg-plum-100 text-plum-700 dark:bg-plum-900 dark:text-plum-300';

	/** Each status's badge colours, and the line count to show: the furthest step reached. */
	const looks = {
		Open: [waiting, 'picked'],
		Released: [working, 'picked'],
		Picking: [working, 'picked'],
		'Partial Stage': [staged, 'staged'],
		Staged: [staged, 'staged'],
		Held: [staged, 'picked'],
		Packed: [done, 'packed'],
		'Partial Pack': [outbound, 'packed'],
		Loaded: [outbound, 'loaded'],
		'Partial Ship': [outbound, 'loaded'],
		Shipped: [done, 'loaded']
	} as const satisfies Record<OrderStatus, unknown>;
</script>

<div class="mb-4 space-y-2">
	{#each run.orders as { orderId, customer, status } (orderId)}
		{@const lines = orderLineStatus(orderId, run.orderLines, run.picks)}
		{@const [tone, step] = looks[status]}
		<!-- On a phone the progress drops to a second line, so the name is shown in full. -->
		<div
			class="border-edge bg-surface-raised text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-3 py-2 text-xs"
		>
			<span class="shrink-0 font-mono font-semibold whitespace-nowrap">Order #{orderId}</span>
			<span class="min-w-0 flex-1 text-sm">{customer}</span>
			<div class="flex min-h-6 shrink-0 items-center gap-2 max-sm:w-full sm:ml-auto">
				<span class="whitespace-nowrap">{lines[step]}/{lines.total} {step}</span>
				<div class="flex gap-0.5">
					{#each { length: lines.total } as _, i (i)}
						<div
							class={[
								'h-1.5 w-3 rounded-full',
								i < lines[step]
									? 'bg-moss-400 dark:bg-moss-500'
									: i >= lines.total - lines.shorted
										? 'bg-ember-300 dark:bg-ember-700'
										: 'bg-warm-200 dark:bg-warm-600'
							]}
						></div>
					{/each}
				</div>
				<span class="rounded-full px-2.5 py-0.5 font-semibold max-sm:ml-auto {tone}">
					{status}{lines.shorted > 0 && status !== 'Shipped' ? ' (Short)' : ''}
				</span>
			</div>
		</div>
	{/each}
</div>
