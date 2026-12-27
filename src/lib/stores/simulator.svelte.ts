/** The simulator dialog, mounted once in the layout and opened by any button on the page. */
export const simulator = $state({ open: false, opener: null as HTMLElement | null });

/**
 * Used directly as a click handler, so the pressed button is remembered and gets focus back.
 * Safari does not focus a clicked button, so the focused element alone would not do.
 */
export function showSimulator(event?: Event) {
	simulator.opener = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
	simulator.open = true;
}
