<script lang="ts">
	import { onMount } from 'svelte';
	import { experience } from '#lib/data/content.ts';
	import SectionWrapper from '#lib/components/ui/SectionWrapper.svelte';
	import ConveyorBelt from '#lib/components/ui/ConveyorBelt.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';
	import JobStickers from '#lib/components/ui/JobStickers.svelte';
	import { showSimulator } from '#lib/stores/simulator.svelte.ts';

	// Skills links to roles by id, so when the address names a row, that row is opened.
	function openTarget() {
		const id = decodeURIComponent(location.hash.slice(1));
		const row = document.getElementById(id)?.querySelector('details');
		if (row) row.open = true;
	}
	onMount(openTarget);
</script>

<svelte:window onhashchange={openTarget} />

<SectionWrapper id="experience" title="Experience" class="bg-band">
	<ul class="border-edge border-b-2">
		{#each experience as job (job.company + job.title)}
			<li id={job.id} class="row border-edge scroll-mt-18 border-t-2">
				<!-- Native details: a closed row's text still matches find-in-page. -->
				<details class="fold" open={job.open}>
					<summary>
						<span class="min-w-0">
							<h3 class="font-display text-ink-strong text-row font-bold">{job.title}</h3>
							<span class="text-olive mt-1 block font-bold">{job.company}</span>
						</span>
						<span class="text-ink-muted text-sm font-semibold max-sm:row-start-2 sm:text-right">
							<span class="block">{job.period}</span>
							<span class="block font-normal">{job.location}</span>
						</span>
						<span
							class="plus size-6 [--bar:4px] max-sm:col-start-2 max-sm:row-start-1"
							aria-hidden="true"
						></span>
					</summary>

					<div
						class="grid gap-x-12 gap-y-6 pt-1 pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
					>
						<div class="max-w-measure">
							<p class="text-ink text-body">{job.summary}</p>
							{#if job.bullets.length > 0}
								<ul class="text-ink-muted text-body mt-3 list-disc space-y-2 pl-5">
									{#each job.bullets as bullet (bullet)}
										<li>{bullet}</li>
									{/each}
								</ul>
							{/if}
							{#if job.showSimulator}
								<div
									class="on-dark bg-espresso text-on-espresso tile mt-6 mb-2 flex flex-wrap items-center justify-between gap-4 px-6 py-5"
								>
									<p class="font-display text-2xl leading-tight font-bold">
										See how the work flowed
									</p>
									<button type="button" class="btn btn-light" onclick={showSimulator}>
										<Icon name="play" class="h-4 w-4" />
										Play the warehouse simulator
									</button>
								</div>
								<ConveyorBelt />
							{/if}
						</div>
						{#if job.stickers}
							<div class="lg:w-64"><JobStickers set={job.stickers} /></div>
						{/if}
					</div>
				</details>
			</li>
		{/each}
	</ul>
</SectionWrapper>

<style>
	/* Hovering a row tips its objects a little further over. */
	.row:hover {
		--lean: 2.4;
	}

	/* On a phone the dates go under the employer, so the title keeps the full width. */
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 1.5rem;
		align-items: center;
		gap: 0.25rem 1.25rem;
		margin-inline: -0.75rem;
		padding: 1rem 0.75rem;

		@media (width >= 40rem) {
			grid-template-columns: minmax(0, 1fr) auto 1.5rem;
		}

		&:hover {
			background: var(--color-chip);
		}
	}
</style>
