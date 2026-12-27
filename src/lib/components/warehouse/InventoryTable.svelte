<script lang="ts">
	import { scrollable } from '#lib/actions/scrollable.ts';
	import type { InventoryItem } from '#lib/data/warehouse.ts';

	let { inventory }: { inventory: InventoryItem[] } = $props();
</script>

<div class="overflow-x-auto" use:scrollable={'Inventory, scrolls horizontally'}>
	<table class="text-ink-muted w-full text-left text-sm">
		<caption class="sr-only"
			>Warehouse inventory by location, with inbound, on-hand, and allocated quantities.</caption
		>
		<thead>
			<tr class="border-edge border-b text-xs font-semibold">
				{#each ['Location', 'Item', 'Inbound', 'On Hand', 'Allocated'] as name, i (name)}
					<th scope="col" class={['px-3 py-2', i > 1 && 'text-right']}>{name}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each inventory as item (item.sku)}
				<tr class="border-edge hover:bg-band border-b transition-colors">
					<td class="px-3 py-2 font-mono text-xs">{item.location}</td>
					<td class="px-3 py-2">{item.itemName}</td>
					<td class="px-3 py-2 text-right font-mono">{item.qtyAvailable}</td>
					<td class="px-3 py-2 text-right font-mono">{item.qtyOnHand}</td>
					<td
						class={[
							'px-3 py-2 text-right font-mono font-semibold',
							item.qtyAllocated > 0 && 'text-accent-700 dark:text-accent-400'
						]}>{item.qtyAllocated}</td
					>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
