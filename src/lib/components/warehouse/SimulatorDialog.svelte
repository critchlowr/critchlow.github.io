<script lang="ts">
	/*
		The simulator, in a native modal dialog mounted once in the layout. Its first screen is an
		introduction; "Start the shift" swaps in the game.
	*/
	import { tick } from 'svelte';
	import { WAREHOUSE_NAME } from '#lib/data/warehouse.ts';
	import { simulator } from '#lib/stores/simulator.svelte.ts';
	import Icon from '#lib/components/ui/Icon.svelte';
	import WarehouseGame from './WarehouseGame.svelte';

	let dialog: HTMLDialogElement;
	let game = $state<WarehouseGame>();
	let started = $state(false);

	const steps = ['Wave', 'Pick', 'Stage', 'Pack', 'Load', 'Ship'];

	$effect(() => {
		if (!simulator.open) return;
		dialog.showModal();
		// The dialog itself, so its name is read out. The browser would pick the first control.
		dialog.focus();
		document.body.style.overflow = 'hidden';

		return () => {
			dialog.close();
			document.body.style.overflow = '';
		};
	});

	async function close() {
		simulator.open = false;
		started = false;
		// After the dialog is gone and the page behind it can take focus again.
		await tick();
		if (simulator.opener?.isConnected) simulator.opener.focus();
	}

	async function start() {
		started = true;
		// The Start button is gone, so focus goes to the dialog, now named by the game's title.
		await tick();
		dialog.focus();
	}
</script>

<!--
	The element fills the screen and is its own backdrop, so a click on it, and not on the panel
	inside, closes the dialog. Escape arrives as `cancel` and takes the same path.
-->
<dialog
	bind:this={dialog}
	class="text-ink fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-stretch justify-center border-0 bg-black/60 p-0 backdrop-blur-sm backdrop:bg-transparent open:flex md:items-center"
	aria-labelledby="wms-dialog-title"
	tabindex="-1"
	oncancel={(e) => {
		e.preventDefault();
		close();
	}}
	onclick={(e) => {
		if (e.target === e.currentTarget) close();
	}}
>
	{#if simulator.open}
		<!--
			Fixed height, so the window does not resize between phases. h-full rather than 100dvh,
			which can push the header off the top while mobile toolbars animate. The padding clears
			a notch and the home indicator.
		-->
		<div
			class="bg-surface relative flex h-full w-screen flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-2xl md:h-[85vh] md:w-[90vw] md:max-w-5xl md:rounded-lg md:py-0"
		>
			<!-- The title truncates so that Reset and Close stay on screen at 320px. -->
			<div class="border-edge flex shrink-0 items-center gap-1.5 border-b px-3 py-2">
				<h2
					id="wms-dialog-title"
					class={[
						'text-ink-strong mr-auto truncate text-sm font-bold sm:text-base',
						!started && 'pl-2'
					]}
				>
					{started ? WAREHOUSE_NAME : 'Warehouse simulator'}
				</h2>
				{#if started}
					<button
						type="button"
						class="border-edge text-ink-muted hover:border-edge-hover hover:bg-band inline-flex h-11 shrink-0 items-center rounded-md border px-3 text-xs font-semibold transition-colors"
						onclick={() => game?.reset()}
					>
						Reset
					</button>
				{/if}
				<button
					type="button"
					class="text-ink-muted hover:bg-band hover:text-ink-strong inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors"
					onclick={close}
					aria-label="Close simulator"
				>
					<Icon name="close" />
				</button>
			</div>

			{#if started}
				<WarehouseGame bind:this={game} />
			{:else}
				<div
					class="flex flex-1 items-center justify-center gap-14 overflow-y-auto overscroll-contain p-[clamp(1.5rem,5vw,3rem)]"
				>
					<div class="max-w-[34rem]">
						<p class="text-ink text-lg leading-relaxed">
							For three years I administered warehouse management systems for four enterprise
							accounts. This walks through the flow I explained most often.
						</p>
						<ol
							class="my-5 flex flex-wrap items-center gap-x-1 gap-y-2"
							aria-label="Fulfillment sequence"
						>
							{#each steps as step, i (step)}
								<li class="flex items-center gap-1">
									<span class="bg-chip text-ink rounded-full px-3 py-1 text-[0.95rem] font-bold">
										{step}
									</span>
									{#if i < steps.length - 1}
										<span class="text-ink-muted" aria-hidden="true">&rarr;</span>
									{/if}
								</li>
							{/each}
						</ol>
						<p class="text-ink-muted mb-7">
							When a pick location is empty, the line shorts, replenishment refills the location,
							and the pick is tried again. If it can't be refilled in time, you choose whether the
							order waits or ships partial.
						</p>
						<button type="button" class="btn btn-primary" onclick={start}>
							<Icon name="play" class="h-4 w-4" />
							Start the shift
						</button>
					</div>
					<img
						class="ink-art hidden h-auto w-36 -rotate-3 md:block"
						src="/illustrations/cartons.svg"
						alt=""
						width="84"
						height="90"
					/>
				</div>
			{/if}
		</div>
	{/if}
</dialog>
