/**
 * The warehouse model behind the simulator: types, seed data, and the functions that move
 * orders through wave, pick, stage, pack, load and ship. Functions mutate the arrays they are
 * given; WarehouseGame passes in $state, so the UI follows.
 */

export type OrderStatus =
	| 'Open'
	| 'Released'
	| 'Picking'
	| 'Partial Stage'
	| 'Staged'
	| 'Packed'
	| 'Partial Pack'
	| 'Loaded'
	| 'Partial Ship'
	| 'Shipped'
	/** Kept back to ship complete once stock arrives, rather than shipped short. */
	| 'Held';
export type PickStatus =
	'Assigned' | 'Picked' | 'Staged' | 'Packed' | 'Loaded' | 'Shipped' | 'Short' | 'Held';
export type GamePhase = 'pre-wave' | 'picking' | 'packing' | 'loading' | 'victory';

export interface Order {
	orderId: string;
	customer: string;
	status: OrderStatus;
}

export type OrderLine = ReturnType<typeof createSeedOrderLines>[number];
export type InventoryItem = ReturnType<typeof createSeedInventory>[number];

export interface Pick {
	pickId: string;
	orderId: string;
	lineNum: number;
	sku: string;
	fromLocation: string;
	qtyToPick: number;
	status: PickStatus;
	/** Set on a Short pick that came from a location reported empty. */
	source?: 'report-empty';
}

export const WAREHOUSE_NAME = 'Really Cool Big Warehouse';

const ITEM_NAMES: Record<string, string> = {
	'BBP-01': 'Baby Bottle Pop',
	'HMM-01': 'Hannah Montana Microphone',
	'STH-01': 'Stiletto Hammer',
	'MAYO-01': 'Mayonnaise',
	'RTV-01': 'Really Tiny Violin',
	'PKZ-01': 'Pocket Kazoo'
};

export const createSeedOrders = (): Order[] => [
	{ orderId: '1001', customer: 'Little Baby Toy Shop', status: 'Open' },
	{ orderId: '1002', customer: 'Giraffe General Store', status: 'Open' },
	{ orderId: '1003', customer: 'Small Town Party Supply', status: 'Open' }
];

export function createSeedOrderLines() {
	const line = (orderId: string, lineNum: number, sku: string, qtyOrdered: number) => {
		const itemName = ITEM_NAMES[sku];
		return { orderId, lineNum, sku, itemName, qtyOrdered, qtyPicked: 0, qtyShipped: 0 };
	};
	return [
		line('1001', 1, 'BBP-01', 3),
		line('1001', 2, 'HMM-01', 2),
		line('1002', 1, 'STH-01', 4),
		line('1002', 2, 'MAYO-01', 2),
		line('1002', 3, 'RTV-01', 6),
		line('1003', 1, 'PKZ-01', 5),
		line('1003', 2, 'BBP-01', 2),
		line('1003', 3, 'HMM-01', 1)
	];
}

export function createSeedInventory() {
	const stock = (sku: string, location: string, reserve: number, onHand: number, missing = 0) => ({
		sku,
		itemName: ITEM_NAMES[sku],
		location,
		/** Reserve stock at the back of the warehouse, used to replenish. */
		qtyAvailable: reserve,
		/** Stock the system counts in the forward pick location. */
		qtyOnHand: onHand,
		/** On-hand units promised to open picks. */
		qtyAllocated: 0,
		/** Units counted in the pick location that are not physically there. */
		qtyMissing: missing
	});
	return [
		stock('BBP-01', 'A-01-01', 5, 10),
		stock('HMM-01', 'A-01-02', 4, 8),
		stock('STH-01', 'B-02-01', 3, 6),
		// Counted at 5 but physically empty, so every run has a location to report.
		stock('MAYO-01', 'B-02-03', 2, 5, 5),
		stock('RTV-01', 'C-03-01', 6, 12),
		// One unit under order 1003's demand, so every run has a hold-or-ship decision.
		stock('PKZ-01', 'C-03-02', 2, 2)
	];
}

/** What is actually on the shelf, as opposed to what the system thinks. */
export const physicalOnHand = (inv: InventoryItem) => Math.max(0, inv.qtyOnHand - inv.qtyMissing);

const stockOf = (sku: string, inventory: InventoryItem[]) => inventory.find((i) => i.sku === sku);

const linesOf = (orderId: string, orderLines: OrderLine[]) =>
	orderLines.filter((l) => l.orderId === orderId);

type LineRef = { orderId: string; lineNum: number };

const onLine = (ref: LineRef) => (other: LineRef) =>
	other.orderId === ref.orderId && other.lineNum === ref.lineNum;

const totalQty = (picks: Pick[]) => picks.reduce((sum, p) => sum + p.qtyToPick, 0);

/** Units of a line that no pick covers: ordered, less every pick that has not shorted. */
const missingQty = (line: OrderLine, picks: Pick[]) =>
	line.qtyOrdered - totalQty(picks.filter(onLine(line)).filter((p) => p.status !== 'Short'));

export const getShortQtyForSku = (sku: string, picks: Pick[]) =>
	totalQty(picks.filter((p) => p.sku === sku && p.status === 'Short'));

let pickCounter = 0;

/** Restarts pick numbering at PCK-001, for a new run. */
export function resetPickIds() {
	pickCounter = 0;
}

export const nextPickId = () => `PCK-${String(++pickCounter).padStart(3, '0')}`;

/** Allocates stock to every open order. Demand with no stock gets no pick. */
export function waveRelease(orders: Order[], orderLines: OrderLine[], inventory: InventoryItem[]) {
	const newPicks: Pick[] = [];
	for (const order of orders.filter((o) => o.status === 'Open')) {
		for (const { orderId, lineNum, sku, qtyOrdered, qtyPicked } of linesOf(
			order.orderId,
			orderLines
		)) {
			const inv = stockOf(sku, inventory);
			if (!inv) continue;
			const qtyToPick = Math.min(inv.qtyOnHand - inv.qtyAllocated, qtyOrdered - qtyPicked);
			if (qtyToPick <= 0) continue;

			inv.qtyAllocated += qtyToPick;
			const pickId = nextPickId();
			const fromLocation = inv.location;
			newPicks.push({ pickId, orderId, lineNum, sku, fromLocation, qtyToPick, status: 'Assigned' });
		}
		order.status = 'Released';
	}
	return newPicks;
}

/** Confirms a pick: takes it from the shelf and credits the order line. */
export function executePick(pick: Pick, inventory: InventoryItem[], orderLines: OrderLine[]) {
	const inv = stockOf(pick.sku, inventory);
	if (inv) {
		inv.qtyOnHand -= pick.qtyToPick;
		inv.qtyAllocated -= pick.qtyToPick;
	}
	const line = orderLines.find(onLine(pick));
	if (line) line.qtyPicked += pick.qtyToPick;
	pick.status = 'Picked';
}

/**
 * Reports a pick location empty. If some stock was there, the pick shrinks to what was taken and
 * the rest becomes a Short pick; otherwise the whole pick shorts. The location is zeroed, so
 * every other open pick of the SKU shorts too.
 */
export function reportEmpty(
	pick: Pick,
	inventory: InventoryItem[],
	picks: Pick[],
	orderLines: OrderLine[]
): { pickedQty: number; canReplen: boolean } {
	if (pick.status !== 'Assigned') return { pickedQty: 0, canReplen: false };

	const inv = stockOf(pick.sku, inventory);
	const onShelf = inv ? physicalOnHand(inv) : 0;
	const pickedQty = onShelf < pick.qtyToPick ? onShelf : 0;

	if (pickedQty > 0) {
		// Assigned for now: the sweep below shorts it with the rest.
		picks.push({ ...pick, pickId: nextPickId(), qtyToPick: pick.qtyToPick - pickedQty });
		pick.qtyToPick = pickedQty;
		executePick(pick, inventory, orderLines);
	}

	for (const open of picks) {
		if (open.sku !== pick.sku || open.status !== 'Assigned') continue;
		open.status = 'Short';
		open.source = 'report-empty';
	}

	if (inv) inv.qtyOnHand = inv.qtyMissing = inv.qtyAllocated = 0;
	return { pickedQty, canReplen: !!inv && inv.qtyAvailable > 0 };
}

/** Moves up to `qty` units from reserve to the pick location, then re-opens the short picks it covers. */
export function completeReplen(
	sku: string,
	qty: number,
	inventory: InventoryItem[],
	picks: Pick[]
) {
	const inv = stockOf(sku, inventory);
	if (!inv) return;
	const moved = Math.min(qty, inv.qtyAvailable);
	inv.qtyAvailable -= moved;
	inv.qtyOnHand += moved;

	for (const pick of picks) {
		if (pick.sku !== sku || pick.status !== 'Short' || pick.qtyToPick > qty) continue;
		pick.status = 'Assigned';
		inv.qtyAllocated += pick.qtyToPick;
		qty -= pick.qtyToPick;
	}
}

/** Demand on an order line that no pick covers but reserve stock can, or null if there is none. */
export function getReplenishableDemand(
	orderId: string,
	lineNum: number,
	orderLines: OrderLine[],
	picks: Pick[],
	inventory: InventoryItem[]
) {
	const line = orderLines.find(onLine({ orderId, lineNum }));
	const inv = line && stockOf(line.sku, inventory);
	const replenQty = inv ? Math.min(missingQty(line, picks), inv.qtyAvailable) : 0;
	return inv && replenQty > 0 ? { sku: line.sku, replenQty, location: inv.location } : null;
}

/** Moves every pick with status `from` on to `to`, optionally for one order only. */
function advance(picks: Pick[], from: PickStatus, to: PickStatus, orderId?: string) {
	const moving = picks.filter((p) => p.status === from && (!orderId || p.orderId === orderId));
	for (const pick of moving) pick.status = to;
	return moving;
}

export const stageAll = (picks: Pick[]) => void advance(picks, 'Picked', 'Staged');

/** The lines of an order with units missing. Drives the warning on the pack station. */
export const getPackShortfall = (orderId: string, orderLines: OrderLine[], picks: Pick[]) =>
	linesOf(orderId, orderLines)
		.map((line) => {
			const { lineNum, sku, itemName } = line;
			return { lineNum, sku, itemName, missingQty: missingQty(line, picks) };
		})
		.filter((s) => s.missingQty > 0);

/** Is every ordered unit accounted for? */
export const canPackComplete = (orderId: string, orderLines: OrderLine[], picks: Pick[]) =>
	getPackShortfall(orderId, orderLines, picks).length === 0;

/** Packs an order's staged picks. Refuses an incomplete order unless forced. */
export function packOrder(orderId: string, orderLines: OrderLine[], picks: Pick[], force = false) {
	if (!force && !canPackComplete(orderId, orderLines, picks)) return false;
	return advance(picks, 'Staged', 'Packed', orderId).length > 0;
}

/** Keeps a short order in staging until the next inbound, instead of shipping it partial. */
export function holdOrder(orderId: string, orders: Order[], picks: Pick[]) {
	advance(picks, 'Staged', 'Held', orderId);
	const order = orders.find((o) => o.orderId === orderId);
	if (order) order.status = 'Held';
}

/** Loads every packed item. Nothing goes on the truck until it has been packed. */
export const loadAll = (picks: Pick[]) => void advance(picks, 'Packed', 'Loaded');

/** Ships every loaded item, credits the order lines, and updates order statuses. */
export function shipAllLoaded(picks: Pick[], orderLines: OrderLine[], orders: Order[]) {
	for (const pick of advance(picks, 'Loaded', 'Shipped')) {
		const line = orderLines.find(onLine(pick));
		if (line) line.qtyShipped += pick.qtyToPick;
	}
	refreshOrderStatuses(orders, orderLines, picks);
}

/** The status an in-flight order should show, worked out from its lines and picks. */
function statusFor(orderId: string, orderLines: OrderLine[], picks: Pick[]): OrderStatus {
	const lines = linesOf(orderId, orderLines);
	const statuses = picks.filter((p) => p.orderId === orderId).map((p) => p.status);
	const has = (status: PickStatus) => statuses.includes(status);

	if (statuses.length === 0) return 'Released';
	// Every pick shipped or shorted: the order is done, even if partial.
	if (statuses.every((s) => s === 'Shipped' || s === 'Short')) return 'Shipped';
	if (lines.some((l) => l.qtyShipped > 0)) return 'Partial Ship';

	// Otherwise the order takes the furthest status among its picks.
	const picking = has('Assigned') || has('Picked');
	if (has('Loaded')) return 'Loaded';
	if (has('Packed')) return has('Short') ? 'Partial Pack' : 'Packed';
	if (has('Staged')) return picking ? 'Partial Stage' : 'Staged';
	return picking ? 'Picking' : 'Released';
}

/** Recomputes in-flight orders' statuses. Call after any pick changes. */
export function refreshOrderStatuses(orders: Order[], orderLines: OrderLine[], picks: Pick[]) {
	for (const order of orders) {
		if (['Open', 'Shipped', 'Held'].includes(order.status)) continue;
		order.status = statusFor(order.orderId, orderLines, picks);
	}
}

/** The run is over once every order has either shipped or been held. */
export const allOrdersResolved = (orders: Order[]) =>
	orders.every((o) => o.status === 'Shipped' || o.status === 'Held');

/**
 * Per-order progress counted in lines, not picks. Each line counts at the furthest step any of
 * its picks has reached, and at every step before it.
 */
export function orderLineStatus(orderId: string, orderLines: OrderLine[], picks: Pick[]) {
	const steps: PickStatus[] = ['Picked', 'Staged', 'Packed', 'Loaded', 'Shipped'];
	const lines = linesOf(orderId, orderLines).map((line) =>
		picks.filter(onLine(line)).map((p) => p.status)
	);
	const [picked, staged, packed, loaded, shipped] = steps.map(
		(_, i) => lines.filter((line) => line.some((s) => steps.indexOf(s) >= i)).length
	);
	const shorted = lines.filter((line) => line.includes('Short')).length;
	return { picked, staged, packed, loaded, shipped, shorted, total: lines.length };
}

/** Everything about one run of the simulator. */
export function createRun() {
	resetPickIds();
	return {
		orders: createSeedOrders(),
		orderLines: createSeedOrderLines(),
		inventory: createSeedInventory(),
		picks: [] as Pick[],
		/** SKUs in the picker's cart. */
		cart: [] as string[],
		/** True between the last pick of a cart and the cart arriving at staging. */
		staging: false,
		/** Replenishments scheduled but not yet on the shelf. */
		replensInFlight: 0,
		/** Shown to the picker while a replenishment is on its way. */
		notice: '',
		/** For the shift summary. */
		emptyReports: [] as { itemName: string; location: string }[],
		replenishments: [] as { itemName: string; location: string; qty: number }[]
	};
}

export type Run = ReturnType<typeof createRun>;
