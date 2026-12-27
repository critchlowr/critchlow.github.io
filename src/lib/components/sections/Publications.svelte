<script lang="ts">
	import {
		publications,
		inPreparation,
		credentials,
		researchInterests
	} from '#lib/data/content.ts';
	import SectionWrapper from '#lib/components/ui/SectionWrapper.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';

	const pill = 'inline-block rounded-full border-2 px-[0.8rem] py-[0.2rem] text-[0.9rem] font-bold';
	const link = 'inline-flex items-center gap-1.5 font-semibold underline underline-offset-4';
</script>

<SectionWrapper id="publications" title="Research">
	<p class="text-ink max-w-measure mb-10 text-[clamp(1.15rem,2vw,1.4rem)] leading-snug">
		{researchInterests}
	</p>

	<ul class="space-y-6">
		{#each publications as pub (pub.title)}
			<li class="on-dark bg-feature text-on-feature tile p-[clamp(1.5rem,4vw,3.25rem)]">
				<p class="mb-5 flex flex-wrap gap-2">
					<span class="{pill} bg-on-feature border-on-feature text-[#262d12]">Peer-reviewed</span>
					<span class="{pill} border-current">{pub.honor}</span>
				</p>
				<h3
					class="font-display max-w-[24ch] text-[clamp(1.75rem,4.2vw,3rem)] leading-[1.04] font-bold tracking-[-0.015em]"
				>
					{pub.title}
				</h3>
				<p class="text-on-feature-muted mt-5 max-w-[44rem]">{pub.authors}. {pub.venue}</p>

				<div class="mt-8 border-t-2 border-white/20 pt-8 *:max-w-[44rem]">
					<h4 class="font-display mb-2 text-xl font-bold">My contribution</h4>
					<p class="text-body">{pub.contribution}</p>
					<p class="mt-5">
						<a href={pub.href} class={link} target="_blank" rel="noopener noreferrer">
							{pub.hrefLabel}
							<Icon name="external" class="h-3.5 w-3.5" />
							<span class="sr-only">(opens in a new tab)</span>
						</a>
					</p>
					<p class="mt-3"><a href={pub.pdfHref} class={link}>{pub.pdfLabel}</a></p>
					<p class="text-on-feature-muted mt-5 text-sm">{pub.funding}</p>
				</div>

				<!-- The abstract is long, so it starts folded, like the roles in Experience. -->
				<details class="fold mt-8 border-t-2 border-white/20">
					<summary class="flex min-h-11 items-center justify-between gap-4 py-4">
						<h4 class="font-display text-xl font-bold">What the paper found</h4>
						<span class="plus size-5 [--bar:3px]" aria-hidden="true"></span>
					</summary>
					<p class="text-body max-w-[44rem] pb-2">{pub.summary}</p>
				</details>
			</li>
		{/each}
	</ul>

	<ul class="mt-7 grid gap-6 md:grid-cols-2">
		{#each inPreparation as pub (pub.title)}
			<li class="bg-surface-raised tile p-[clamp(1.25rem,3vw,2rem)]">
				<p><span class="{pill} border-current">In preparation</span></p>
				<h3 class="font-display text-ink-strong mt-4 text-[1.6rem] leading-[1.1] font-bold">
					{pub.title}
				</h3>
				<p class="text-ink-muted mt-2 text-sm">{pub.authors}. {pub.venue}</p>
				<p class="text-ink text-body mt-3">
					<span class="text-ink-strong font-semibold">My contribution:</span>
					{pub.contribution}
				</p>
			</li>
		{/each}
	</ul>

	<ul class="text-ink-muted mt-8 space-y-1 text-sm">
		<li>
			<a
				href={credentials.orcidHref}
				target="_blank"
				rel="noopener noreferrer"
				class="link inline-flex items-center gap-1.5 py-1"
			>
				<img src="/images/orcid-id.svg" alt="" class="h-4 w-4" width="16" height="16" />
				<span>ORCID iD {credentials.orcid}</span>
				<span class="sr-only">(opens in a new tab)</span>
			</a>
		</li>
		<li>Member, {credentials.membershipDetail}</li>
	</ul>
</SectionWrapper>
