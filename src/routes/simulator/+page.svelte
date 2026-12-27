<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { showSimulator } from '#lib/stores/simulator.svelte.ts';

	// The simulator opens over the main page, so this old address goes there. It opens after the
	// move, because a navigation resets focus. ?theme= is kept for the accessibility runs.
	onMount(async () => {
		await goto(`/${location.search}`, { replace: true });
		showSimulator();
	});
</script>

<svelte:head>
	<title>Warehouse simulator | Ryan Critchlow</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<!-- Shown only for a moment, or when scripts are off. -->
<section class="wrap pt-28 pb-20" aria-labelledby="simulator-heading">
	<h1 id="simulator-heading" class="section-title">Warehouse simulator</h1>
	<p class="text-ink text-body max-w-measure mt-6">
		The simulator opens on the main page, from the Körber tile at the top or the Körber role under
		Experience.
	</p>
	<a href="/" class="btn btn-primary mt-8">Go to the main page</a>
</section>
