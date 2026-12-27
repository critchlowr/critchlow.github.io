<script lang="ts">
	import { onMount } from 'svelte';
	import { navLinks } from '#lib/data/content.ts';
	import Icon from '#lib/components/ui/Icon.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	let active = $state('');
	let menuOpen = $state(false);
	let menuButton = $state<HTMLButtonElement>();

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !menuOpen) return;
		menuOpen = false;
		menuButton?.focus();
	}

	// Close once focus leaves the header, so an open menu never covers the content a
	// keyboard user has moved on to.
	function onfocusout(e: FocusEvent & { currentTarget: HTMLElement }) {
		if (!e.currentTarget.contains(e.relatedTarget as Node | null)) menuOpen = false;
	}

	/** Scrollspy: the current section is the last whose top has passed 30% down the viewport. */
	function spy() {
		const sections = navLinks.flatMap(({ id }) => document.getElementById(id) ?? []);
		// The last section can be too short to reach the line, so it wins at the page's end.
		const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
		const passed = sections.filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.3);
		active = (atBottom ? sections : passed).at(-1)?.id ?? '';
	}
	onMount(spy);
</script>

<svelte:window {onkeydown} onscroll={spy} onresize={spy} />

<header
	class="border-edge bg-surface/90 fixed top-0 right-0 left-0 z-40 border-b-2 backdrop-blur-md"
	{onfocusout}
>
	<nav aria-label="Main navigation" class="wrap flex items-center justify-between py-2">
		<a href="/" class="text-ink-strong flex items-center" aria-label="Ryan Critchlow, home">
			<!-- The negative margin lets it run larger without making the header taller. -->
			<span class="logo-mark -my-1.5 h-10 w-[3.9rem] [--mark:LinkText]" aria-hidden="true"></span>
		</a>

		<div class="hidden items-center gap-1 md:flex">
			{#each navLinks as { id, label } (id)}
				<a
					href="/#{id}"
					class="nav-link text-ink-muted hover:text-ink-strong aria-[current]:text-ink-strong relative px-3 py-3 text-sm font-semibold transition-colors"
					aria-current={active === id ? 'true' : undefined}>{label}</a
				>
			{/each}
			<ThemeToggle />
		</div>

		<div class="flex items-center gap-2 md:hidden">
			<ThemeToggle />
			<button
				bind:this={menuButton}
				onclick={() => (menuOpen = !menuOpen)}
				aria-expanded={menuOpen}
				aria-controls="mobile-menu"
				aria-label={menuOpen ? 'Close menu' : 'Open menu'}
				class="text-ink-muted hover:bg-band rounded-lg p-3 transition-colors"
			>
				<Icon name={menuOpen ? 'close' : 'menu'} />
			</button>
		</div>
	</nav>

	<!-- Scrolls in the space under the header, so 400% zoom still reaches every link (SC 1.4.10). -->
	{#if menuOpen}
		<div
			id="mobile-menu"
			class="border-edge bg-surface max-h-[calc(100dvh-4rem)] overflow-y-auto border-t px-[clamp(1.25rem,4vw,2.5rem)] py-2 md:hidden"
		>
			{#each navLinks as { id, label } (id)}
				<a
					href="/#{id}"
					onclick={() => (menuOpen = false)}
					class={[
						'block rounded-md px-3 py-3 text-base font-semibold transition-colors',
						active === id ? 'bg-chip text-ink-strong' : 'text-ink-muted hover:bg-band'
					]}
					aria-current={active === id ? 'true' : undefined}>{label}</a
				>
			{/each}
		</div>
	{/if}
</header>

<style>
	/* The active marker grows from the centre, so the scrollspy's swaps don't flicker. */
	.nav-link::after {
		content: '';
		position: absolute;
		inset: auto 0.75rem 0.45rem;
		height: 3px;
		border-radius: 2px;
		background: var(--color-brand);
		transform: scaleX(0);
	}

	.nav-link[aria-current]::after {
		transform: scaleX(1);
	}

	@media (prefers-reduced-motion: no-preference) {
		.nav-link::after {
			transition: transform 0.22s var(--ease-spring);
		}
	}
</style>
