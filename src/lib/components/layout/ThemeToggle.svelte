<script lang="ts">
	import { theme } from '#lib/stores/theme.svelte.ts';
	import Icon from '#lib/components/ui/Icon.svelte';

	// Current state, then what activating does. "Click" would assume a mouse.
	const modes = {
		light: { label: 'Theme: light. Switch to dark', icon: 'sun' },
		dark: { label: 'Theme: dark. Switch to system', icon: 'moon' },
		system: { label: 'Theme: system. Switch to light', icon: 'monitor' }
	} as const;
</script>

<button
	onclick={theme.toggle}
	aria-label={modes[theme.mode].label}
	class="text-ink-muted hover:bg-band hover:text-ink-strong rounded-lg p-3 transition-colors"
>
	<Icon name={modes[theme.mode].icon} />
</button>
