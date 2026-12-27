export interface Load {
	name: string;
	watts: number;
	hours: number;
	quantity: number;
	whPerDay: number;
}

export interface PowerPlan {
	loads: Load[];
	usedWh: number;
	solarWh: number;
	batteryWh: number;
	/** Days the battery lasts, or null when the sun covers the daily use. */
	days: number | null;
	nights: number | null;
}

export class PlanError extends Error {}

const DEFAULTS = {
	volts: 12,
	usable: 80,
	efficiency: 100,
	solar: 0,
	sun: 0,
	yield: 70,
};

const NUMBER = String.raw`(\d+(?:[.,]\d+)?)`;

function readNumber(text: string, units: string, line: string): number {
	const match = new RegExp(`^${NUMBER}\\s*(?:${units})?$`, "i").exec(text.trim());
	if (!match?.[1]) throw new PlanError(`Cannot read the value in "${line}"`);
	return Number(match[1].replace(",", "."));
}

/** Reads "45 W, 10 h" or "5 W, 4 h, x2". */
function readLoad(name: string, value: string, line: string): Omit<Load, "whPerDay"> {
	const match = new RegExp(
		`^${NUMBER}\\s*w\\s*[,;]?\\s+${NUMBER}\\s*h(?:\\s*[,;]?\\s+x\\s*(\\d+))?$`,
		"i",
	).exec(value.trim());
	if (!match?.[1] || !match[2]) {
		throw new PlanError(`Write an appliance as "fridge: 45 W, 10 h" or "light: 5 W, 4 h, x2", not "${line}"`);
	}
	const hours = Number(match[2].replace(",", "."));
	if (hours > 24) throw new PlanError(`A day has 24 hours: "${line}"`);
	const quantity = match[3] ? Number(match[3]) : 1;
	if (quantity < 1) throw new PlanError(`The quantity must be at least 1: "${line}"`);
	return { name, watts: Number(match[1].replace(",", ".")), hours, quantity };
}

function percent(key: string, value: number, allowZero = false): number {
	if (value > 100 || value < 0 || (value === 0 && !allowZero)) {
		throw new PlanError(`"${key}" is a percentage and must be ${allowZero ? "from 0" : "above 0 and"} up to 100`);
	}
	return value;
}

export function parsePlan(source: string): PowerPlan {
	const values = { ...DEFAULTS };
	const parsed: Omit<Load, "whPerDay">[] = [];
	let battery: { value: number; wh: boolean } | null = null;
	let nights: number | null = null;

	for (const raw of source.split("\n")) {
		const line = raw.trim();
		if (!line || line.startsWith("#")) continue;
		const colon = line.indexOf(":");
		if (colon < 1) throw new PlanError(`Expected "name: value", not "${line}"`);
		const name = line.slice(0, colon).trim();
		const value = line.slice(colon + 1).trim();
		const key = name.toLowerCase();

		if (key === "battery") {
			const wh = /wh$/i.test(value);
			battery = { value: readNumber(value, "wh|ah", line), wh };
		} else if (key === "nights") {
			nights = readNumber(value, "nights?", line);
		} else if (key === "volts") {
			values.volts = readNumber(value, "v", line);
		} else if (key === "solar") {
			values.solar = readNumber(value, "w", line);
		} else if (key === "sun") {
			values.sun = readNumber(value, "h", line);
		} else if (key === "usable" || key === "efficiency") {
			values[key] = percent(key, readNumber(value, "%", line));
		} else if (key === "yield") {
			values.yield = percent(key, readNumber(value, "%", line), true);
		} else {
			parsed.push(readLoad(name, value, line));
		}
	}

	if (!battery || battery.value === 0) throw new PlanError('Add the battery, for example "battery: 100 Ah" or "battery: 500 Wh"');
	if (!parsed.length) throw new PlanError('Add at least one appliance, for example "fridge: 45 W, 10 h"');
	if (values.volts === 0) throw new PlanError("The voltage must be above zero");
	if (values.sun > 24) throw new PlanError("A day has 24 hours");

	const loads = parsed.map((load) => ({
		...load,
		whPerDay: (load.watts * load.hours * load.quantity * 100) / values.efficiency,
	}));
	const usedWh = loads.reduce((sum, load) => sum + load.whPerDay, 0);
	const solarWh = (values.solar * values.sun * values.yield) / 100;
	const batteryWh = (battery.value * (battery.wh ? 1 : values.volts) * values.usable) / 100;
	const net = usedWh - solarWh;
	return { loads, usedWh, solarWh, batteryWh, days: net > 0 ? batteryWh / net : null, nights };
}
