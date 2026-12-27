<script lang="ts">
	import { hero, publications } from '#lib/data/content.ts';
	import { showSimulator } from '#lib/stores/simulator.svelte.ts';
	import Icon from '#lib/components/ui/Icon.svelte';

	const [paper] = publications;
	const tile = 'tile relative leading-[1.45]';
	const pad = 'p-[clamp(1.25rem,2.6vw,2rem)]';
</script>

<!-- The board: one fact per tile. Linked tiles lead to the sections that back them up. -->
<section
	id="hero"
	class="wrap board:grid-cols-12 grid grid-cols-2 gap-3 pt-20 pb-[clamp(1rem,3vw,2rem)]"
	aria-label="Introduction"
>
	<div
		class="{tile} on-dark bg-hero text-on-hero board:col-span-7 board:row-span-2 col-span-full p-[clamp(1.5rem,4vw,3rem)]"
		style="--i:0"
	>
		<h1
			class="font-display text-[clamp(3rem,9vw,6.25rem)] leading-[0.9] font-extrabold tracking-[-0.035em]"
		>
			{hero.name}
		</h1>
		<p class="font-display mt-4 text-[clamp(1.3rem,2.4vw,1.75rem)] leading-[1.45] font-semibold">
			{hero.tagline}
		</p>
		<p class="mt-3 max-w-[30rem] text-[1.125rem]">{hero.intro}</p>
		<div class="mt-7 flex flex-wrap gap-2.5">
			<a href="#contact" class="btn btn-light">Get in touch</a>
			<a href={hero.resumeHref} class="btn btn-ghost">Résumé (PDF)</a>
		</div>
	</div>

	<div class="{tile} board:col-span-2 col-span-1 min-h-40 overflow-hidden" style="--i:1">
		<img
			class="h-full w-full object-cover object-[50%_25%]"
			src="/images/ryancritchlow-325.webp"
			alt="Ryan Critchlow"
			width="325"
			height="325"
			fetchpriority="high"
		/>
	</div>

	<div
		class="{tile} {pad} bg-tan text-on-tan board:col-span-3 col-span-1 flex items-end font-semibold"
		style="--i:2"
	>
		<p>{hero.availability}</p>
	</div>

	<div
		class="{tile} col-span-full {pad} on-dark bg-feature text-on-feature board:col-span-5"
		style="--i:3"
	>
		<p
			class="bg-on-feature mb-[0.9rem] inline-block rounded-full px-3 py-[0.15rem] text-[0.9rem] font-bold text-[#262d12]"
		>
			{hero.paper.label}
		</p>
		<h2><a href={hero.paper.href}>{hero.paper.title}</a></h2>
		<p>Co-author of “{paper.title}”. {paper.honor}.</p>
	</div>

	<div
		class="{tile} col-span-full {pad} on-dark bg-espresso text-on-espresso board:col-span-5"
		style="--i:4"
	>
		<img
			class="sticker-edge float-right mb-2 ml-4 h-auto w-[clamp(4rem,9vw,6rem)] rotate-5"
			src="/illustrations/cartons.svg"
			alt=""
			width="84"
			height="90"
		/>
		<h2><a href={hero.korber.href}>{hero.korber.title}</a></h2>
		<p>{hero.korber.detail}</p>
		<!-- Above the tile's own link target. -->
		<button type="button" class="btn btn-light relative z-1 mt-5" onclick={showSimulator}>
			<Icon name="play" class="h-4 w-4" />
			Play the warehouse simulator
		</button>
	</div>

	<div class="{tile} col-span-full {pad} bg-chip board:col-span-3" style="--i:5">
		<h2><a href={hero.degree.href}>{hero.degree.title}</a></h2>
		<p>{hero.degree.detail}</p>
	</div>

	<div
		class="{tile} col-span-full {pad} bg-surface-raised board:col-span-4 board:flex-col board:items-start flex items-center gap-5"
		style="--i:6"
	>
		<span
			class="logo-mark text-ink-strong aspect-[297/192] w-[clamp(6rem,12vw,8.5rem)] shrink-0"
			aria-hidden="true"
		></span>
		<p>{hero.personal}</p>
	</div>
</section>

<style>
	h2 {
		margin-bottom: 0.5rem;
		font: 700 clamp(1.35rem, 2.2vw, 1.7rem) / 1.1 var(--font-display);
		letter-spacing: -0.015em;
	}

	h2 a {
		text-decoration: underline 2px;
		text-underline-offset: 4px;

		/* The whole tile is the link's target, and its focus ring goes just inside the edge. */
		&::after {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: var(--radius-tile);
			outline-offset: -7px;
		}

		&:focus-visible {
			outline: none;

			&::after {
				outline: 3px solid var(--color-focus);
			}
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		/* On load the tiles are placed one after another, once. */
		.tile {
			animation: place 0.45s var(--ease-out) calc(var(--i) * 60ms) backwards;
		}

		@keyframes place {
			from {
				opacity: 0;
				scale: 0.96;
			}
		}

		/* A linked tile lifts a little under a mouse. Touch screens would leave it stuck. */
		@media (hover: hover) and (pointer: fine) {
			.tile:has(h2 a) {
				transition: translate 0.15s ease-out;

				&:hover {
					translate: 0 -3px;
				}
			}
		}
	}
</style>
