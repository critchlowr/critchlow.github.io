<script lang="ts">
	import '../app.css';
	import { onMount, type Snippet } from 'svelte';
	import { theme } from '#lib/stores/theme.svelte.ts';
	import Nav from '#lib/components/layout/Nav.svelte';
	import Footer from '#lib/components/layout/Footer.svelte';
	// The font packages' exports block direct file imports, hence the root-relative paths.
	import sansLatin from '/node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url';
	import displayFont from '#lib/assets/fonts/gabarito-display.woff2?url';
	import SimulatorDialog from '#lib/components/warehouse/SimulatorDialog.svelte';

	let { children }: { children: Snippet } = $props();

	onMount(() => {
		theme.init();

		// A note for anyone who opens the console.
		console.log(
			'%cOrder #1000  ·  1 line  ·  Staged\n%cYou found the pick list. Say hello: critchlow.rc@gmail.com',
			'font-family:monospace;font-weight:700;color:#7a2a26',
			'font-family:monospace;color:#5a4d3f'
		);
	});
</script>

<!-- The two fonts used above the fold, which the browser would otherwise find late. -->
<svelte:head>
	<link rel="preload" href={sansLatin} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={displayFont} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<a
	href="#main-content"
	class="focus:bg-brand-strong focus:text-on-brand sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:shadow-lg"
>
	Skip to main content
</a>
<Nav />
<main id="main-content" tabindex="-1">
	{@render children()}
</main>
<Footer />
<SimulatorDialog />
