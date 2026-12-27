export type ThemeMode = 'light' | 'dark' | 'system';

const next = { light: 'dark', dark: 'system', system: 'light' } as const;

let mode = $state<ThemeMode>('system');

function apply() {
	const dark =
		mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
	document.documentElement.classList.toggle('dark', dark);
	// Mobile browsers colour their toolbars from this. It matches --color-surface.
	for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
		meta.content = dark ? '#1a1410' : '#efe4cf';
	}
}

export const theme = {
	get mode() {
		return mode;
	},
	init() {
		// ?theme= must win here too, or this would undo what app.html just applied.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read once
		let saved = new URLSearchParams(location.search).get('theme');
		try {
			saved ||= localStorage.getItem('theme');
		} catch {
			// Storage can be blocked; follow the system setting.
		}
		if (saved && saved in next) mode = saved as ThemeMode;
		apply();
		matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply);
	},
	toggle() {
		mode = next[mode];
		try {
			localStorage.setItem('theme', mode);
		} catch {
			// The choice still applies for this visit.
		}
		apply();
	}
};
