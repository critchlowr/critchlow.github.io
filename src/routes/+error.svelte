<script lang="ts">
	import { page } from '$app/state';

	const notFound = $derived(page.status === 404);
	const title = $derived(notFound ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} | Ryan Critchlow</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="flex min-h-[80vh] items-center px-5 pt-24 pb-16" aria-labelledby="error-heading">
	<div class="mx-auto w-full max-w-2xl">
		<span class="logo-mark text-ink-strong block h-28 w-44 mask-left" aria-hidden="true"></span>
		<h1 id="error-heading" class="font-display text-ink-strong text-display mt-8 font-extrabold">
			{title}
		</h1>
		<p class="text-ink text-body mt-6 max-w-xl">
			{#if notFound}
				There is nothing at <code class="font-mono text-base">{page.url.pathname}</code>. The link
				may have a typo, or the page may have moved.
			{:else}
				{page.error?.message ?? 'An unexpected error stopped this page from loading.'}
			{/if}
		</p>
		<a href="/" class="btn btn-primary mt-10"> Back to the main page </a>
	</div>
</section>
