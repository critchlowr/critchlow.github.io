<script lang="ts">
	import { contact, hero } from '#lib/data/content.ts';
	import Icon from '#lib/components/ui/Icon.svelte';
</script>

<footer id="contact" class="bg-band" aria-labelledby="contact-heading">
	<div class="wrap py-16">
		<h2 id="contact-heading" class="section-title">Get in touch</h2>
		<p class="text-ink-muted text-body mt-4 max-w-xl">{hero.availability}</p>
		<ul class="mt-6 flex flex-wrap items-center gap-3">
			{#each contact as { label, href, icon, display } (href)}
				<li>
					<a {href} aria-label="{label}: {display}" class="btn btn-secondary px-4 py-2.5 text-sm">
						<Icon name={icon} />
						<span>{display}</span>
					</a>
				</li>
			{/each}
		</ul>
		<p class="text-ink-muted max-w-measure mt-12 text-sm">
			&copy; {new Date().getFullYear()} Ryan Critchlow. Built to WCAG 2.2 AA. Every change is checked
			with <a href="https://github.com/dequelabs/axe-core" class="link">axe</a> and
			<a href="https://pa11y.org/" class="link">pa11y</a> before it goes live. Found a barrier?
			<a href="mailto:critchlow.rc@gmail.com?subject=Accessibility%20barrier" class="link"
				>Email me</a
			>.
		</p>
	</div>
</footer>
