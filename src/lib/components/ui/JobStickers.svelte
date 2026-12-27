<script lang="ts">
	/** Hand-drawn objects from a job, set down in a row. Decorative, so hidden from assistive tech. */
	let { set }: { set: keyof typeof sets } = $props();

	// Icon, the SVG's intrinsic width and height, display width (px), tilt (deg).
	const sets = {
		bar: [
			['coupe', 110, 108, 79.8, -5],
			['beaker', 99, 149, 58.8, 4],
			['rocks', 68, 75, 63, -3],
			['spoons', 55, 133, 35.7, 8]
		],
		saw: [
			['lumber', 180, 82, 117.6, 2],
			['saw', 200, 109, 176.4, -3]
		],
		bench: [
			['square', 54, 111, 42, 5],
			['tape', 132, 71, 100.8, -3],
			['chiselboard', 148, 43, 138.6, 2]
		],
		research: [
			['clipboard', 81, 105, 71.4, -3],
			['notes', 71, 73, 67.2, 4],
			['pencil', 70, 16, 84, -6]
		],
		warehouse: [['cartons', 84, 90, 92.4, 2]]
	} as const;
</script>

<div class="flex flex-wrap items-end gap-x-3 gap-y-2" aria-hidden="true">
	{#each sets[set] as [icon, width, height, shown, tilt] (icon)}
		<!-- `--lean` is set by a hovered row, and tips each object further the way it leans. -->
		<img
			class="ink-art ease-spring h-auto origin-bottom rotate-[calc(var(--tilt)*var(--lean,1))] motion-safe:transition-[rotate] motion-safe:duration-350"
			src="/illustrations/{icon}.svg"
			alt=""
			{width}
			{height}
			loading="lazy"
			decoding="async"
			style="width: {shown}px; --tilt: {tilt}deg;"
		/>
	{/each}
</div>
