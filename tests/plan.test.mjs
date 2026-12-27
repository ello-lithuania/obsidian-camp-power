import test from "node:test";
import assert from "node:assert/strict";
import { parsePlan, PlanError } from "../build/plan.mjs";

test("battery in Ah with sun", () => {
	const p = parsePlan("battery: 100 Ah\nsolar: 100 W\nsun: 4 h\nnights: 3\nfridge: 45 W, 10 h\nlight: 5 W, 4 h, x2");
	assert.equal(p.usedWh, 490);
	assert.equal(p.solarWh, 280);
	assert.equal(p.batteryWh, 960);
	assert.ok(Math.abs(p.days - 960 / 210) < 1e-9);
	assert.equal(p.nights, 3);
});
test("battery in Wh ignores the voltage", () => assert.equal(parsePlan("battery: 500 Wh\nvolts: 24\nfan: 10 W, 5 h").batteryWh, 400));
test("sun covers everything", () => assert.equal(parsePlan("battery: 50\nsolar: 200\nsun: 5\nfan: 10 W 5 h").days, null));
test("inverter losses and decimal comma", () => assert.equal(parsePlan("battery: 50\nefficiency: 80 %\npump: 12,5 W, 2 h").usedWh, 31.25));
test("comments and empty lines", () => assert.equal(parsePlan("# trip\n\nbattery: 50\nfan: 1 W, 1 h\n").loads.length, 1));
for (const bad of ["", "battery: 100", "fan: 1 W, 1 h", "battery: x\nfan: 1 W, 1 h", "battery: 0\nfan: 1 W, 1 h", "battery: 10\nfan: 1 W, 25 h",
	"battery: 10\nfan: 1 W, 1 h, x0", "battery: 10\nusable: 0\nfan: 1 W, 1 h", "battery: 10\nusable: 120\nfan: 1 W, 1 h", "battery: 10\nnonsense", "battery: 10\nvolts: 0\nfan: 1 W, 1 h"])
	test(`rejects ${JSON.stringify(bad)}`, () => assert.throws(() => parsePlan(bad), PlanError));
