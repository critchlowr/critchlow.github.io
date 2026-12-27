<script lang="ts">
	import { education, skills } from '#lib/data/content.ts';
	import SectionWrapper from '#lib/components/ui/SectionWrapper.svelte';

	const title = 'font-display text-ink-strong text-[1.6rem] leading-[1.1] font-bold';
</script>

<div class="wrap grid gap-x-16 gap-y-16 py-16 md:py-24 lg:grid-cols-[2fr_3fr]">
	<SectionWrapper id="education" title="Education" inner="">
		<ul class="space-y-8">
			{#each education as { degree, school, period, notes } (degree)}
				<li>
					<h3 class={title}>{degree}</h3>
					<p class="text-olive mt-1 font-bold">{school}</p>
					<p class="text-ink-muted text-sm font-semibold">{period}</p>
					<ul class="text-ink-muted text-body mt-2 space-y-1">
						{#each notes as note (note)}<li>{note}</li>{/each}
					</ul>
				</li>
			{/each}
		</ul>
	</SectionWrapper>

	<!-- Each group links to where its skills were used, so the list reads as evidence. -->
	<SectionWrapper id="skills" title="Skills" inner="">
		<ul class="space-y-8">
			{#each skills as { label, items, from } (label)}
				<li>
					<h3 class={title}>{label}</h3>
					<ul class="mt-3 flex flex-wrap gap-2" aria-label="{label} skills">
						{#each items as item (item)}
							<li class="bg-chip text-ink rounded-full px-3 py-1">{item}</li>
						{/each}
					</ul>
					<p class="text-ink-muted mt-3 text-sm">
						From
						{#each from as place, i (place.href)}
							{i > 0 ? (i === from.length - 1 ? ' and ' : ', ') : ''}<a
								href={place.href}
								class="link py-1 font-medium">{place.label}</a
							>
						{/each}
					</p>
				</li>
			{/each}
		</ul>
	</SectionWrapper>
</div>
