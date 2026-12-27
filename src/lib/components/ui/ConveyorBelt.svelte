<script lang="ts">
	/**
	 * A conveyor that delivers its boxes once, when it scrolls into view, then stops. Without
	 * JavaScript, or with reduced motion on, the boxes simply sit on the belt (WCAG 2.2.2, 2.3.3).
	 */
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	let root: HTMLElement;
	let phase = $state<'' | 'armed' | 'playing'>('');
	let delivered = $state(false);
	let run = $state(0);

	onMount(() => {
		phase = 'armed';
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				phase = 'playing';
				observer.disconnect();
			},
			{ threshold: 0.6 }
		);
		observer.observe(root);
		return () => observer.disconnect();
	});

	// Left offset, then size.
	const boxes = [
		'left-[5%] size-5',
		'left-[14%] size-3.5',
		'left-[40%] size-6',
		'left-[72%] size-4'
	];
</script>

<div class="belt relative pt-9 select-none {phase}" bind:this={root}>
	<div class="relative h-10 overflow-hidden" aria-hidden="true">
		<!-- Re-created on replay, which restarts the animation. Track and boxes travel together. -->
		{#key run}
			<div
				class="belt-content relative h-full w-[200%]"
				onanimationend={(e) => {
					if (e.target === e.currentTarget) delivered = true;
				}}
			>
				<div class="belt-track absolute bottom-1.5 h-0.5 w-full"></div>
				<div class="relative h-full w-1/2">
					{#each boxes as box (box)}
						<div class="box absolute bottom-3 {box}"></div>
					{/each}
				</div>
			</div>
		{/key}
		<div class="absolute inset-x-0 bottom-0 z-1 flex justify-between px-1">
			{#each { length: 30 } as _, i (i)}
				<span class="bg-surface size-1.5 rounded-full border-[1.5px] border-(--belt-line)"></span>
			{/each}
		</div>
	</div>
	<!-- `delivered` is false until after hydration, so the media query never causes a mismatch. -->
	{#if delivered && !prefersReducedMotion.current}
		<button
			type="button"
			class="text-ink-muted hover:text-ink-strong absolute top-2 right-0 text-[0.8125rem] font-semibold underline underline-offset-[0.2em]"
			onclick={() => run++}
		>
			Run the belt again
		</button>
	{/if}
</div>

<style>
	.belt {
		--belt-line: light-dark(var(--color-ink-muted), var(--color-edge-hover));
	}

	.belt-track {
		background: repeating-linear-gradient(to right, var(--belt-line) 0 6px, transparent 6px 12px);
	}

	/* Taped cartons, in the same cardboard and ink as the simulator's. */
	.box {
		border-radius: 3px;
		border: 1.5px solid #3b2a1e;
		background: linear-gradient(#b77a3c 0 0) center / 100% 3px no-repeat #e6bd85;
	}

	:global(.dark) .box {
		outline: 1px solid rgb(255 248 235 / 0.8);
	}

	@media (prefers-reduced-motion: no-preference) {
		/* Parked: the empty half of the belt is showing, the boxes wait off to the left. */
		.armed .belt-content {
			transform: translateX(-50%);
		}

		.playing .belt-content {
			animation: deliver 1.8s cubic-bezier(0.22, 0.61, 0.36, 1) both;
		}

		.playing .box {
			animation: box-bounce 0.3s ease-in-out 5;

			&:nth-child(2n) {
				animation-delay: 0.12s;
			}
		}
	}

	@keyframes deliver {
		from {
			transform: translateX(-50%);
		}
	}

	@keyframes box-bounce {
		50% {
			transform: translateY(-2px);
		}
	}
</style>
