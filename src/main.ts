import { Editor, Plugin } from "obsidian";
import { parsePlan, PlanError, PowerPlan } from "./plan";

const TEMPLATE = `\`\`\`camp-power
battery: 100 Ah
solar: 100 W
sun: 4 h
nights: 3
fridge: 45 W, 10 h
light: 5 W, 4 h, x2
\`\`\`
`;

export default class CampPowerPlugin extends Plugin {
	onload() {
		this.registerMarkdownCodeBlockProcessor("camp-power", (source, el) => {
			try {
				renderPlan(el, parsePlan(source));
			} catch (error) {
				if (!(error instanceof PlanError)) throw error;
				el.createDiv({ cls: "camp-power-error", text: error.message });
			}
		});

		this.addCommand({
			id: "insert-plan",
			name: "Insert a power plan",
			editorCallback: (editor: Editor) => editor.replaceSelection(TEMPLATE),
		});
	}
}

function wh(value: number): string {
	return `${Math.round(value)} Wh`;
}

function renderPlan(el: HTMLElement, plan: PowerPlan) {
	const table = el.createEl("table", { cls: "camp-power-table" });
	const head = table.createEl("thead").createEl("tr");
	for (const title of ["Appliance", "Power", "Hours a day", "Energy a day"]) head.createEl("th", { text: title });

	const body = table.createEl("tbody");
	for (const load of plan.loads) {
		const row = body.createEl("tr");
		row.createEl("td", { text: load.quantity > 1 ? `${load.name} × ${load.quantity}` : load.name });
		row.createEl("td", { text: `${load.watts} W` });
		row.createEl("td", { text: `${load.hours} h` });
		row.createEl("td", { text: wh(load.whPerDay) });
	}
	const total = (label: string, value: number) => {
		const row = body.createEl("tr", { cls: "camp-power-total" });
		row.createEl("td", { text: label, attr: { colspan: "3" } });
		row.createEl("td", { text: wh(value) });
	};
	total("Used a day", plan.usedWh);
	if (plan.solarWh > 0) total("From the sun a day", plan.solarWh);
	total("Usable in the battery", plan.batteryWh);

	const enough = plan.days === null || plan.nights === null || plan.days >= plan.nights;
	let text = plan.days === null ? "The sun covers the daily use." : `The battery lasts about ${plan.days.toFixed(1)} days.`;
	if (plan.nights !== null) text += enough ? ` Enough for ${plan.nights} nights.` : ` Not enough for ${plan.nights} nights.`;
	el.createDiv({ cls: ["camp-power-result", enough ? "is-enough" : "is-short"], text });
}
