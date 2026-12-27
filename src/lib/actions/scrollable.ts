import type { Action } from 'svelte/action';

/**
 * Makes a horizontal scroll container keyboard-operable (SC 2.1.1), but only while it
 * overflows: a permanent tabindex="0" would add a useless tab stop on wide screens.
 */
export const scrollable: Action<HTMLElement, string> = (node, label) => {
	const attributes = { tabindex: '0', role: 'region', 'aria-label': label };

	const observer = new ResizeObserver(() => {
		// 1px of slack for sub-pixel layout.
		const overflows = node.scrollWidth > node.clientWidth + 1;
		// Never remove focusability from the focused element; focus would drop to <body>.
		if (!overflows && document.activeElement === node) return;
		for (const [name, value] of Object.entries(attributes)) {
			if (overflows) node.setAttribute(name, value);
			else node.removeAttribute(name);
		}
	});
	// The content too, since overflow can come from it growing.
	observer.observe(node);
	if (node.firstElementChild) observer.observe(node.firstElementChild);

	return { destroy: () => observer.disconnect() };
};
