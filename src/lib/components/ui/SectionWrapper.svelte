<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		id: string;
		title: string;
		/** Classes for the section's ground, and for the box around its content. */
		class?: string;
		inner?: string;
		children: Snippet;
	}

	let { id, title, class: ground, inner = 'wrap py-16 md:py-24', children }: Props = $props();
</script>

<section {id} aria-labelledby="{id}-heading" class={ground}>
	<div class={inner}>
		<h2 id="{id}-heading" class="section-title mb-9">{title}</h2>
		{@render children()}
	</div>
</section>
