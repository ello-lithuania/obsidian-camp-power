# Camp Power Planner

A plugin for [Obsidian](https://obsidian.md) that works out how many days a battery or power station lasts at a campsite. Write the plan in the note of your trip and the table updates as you edit.

## Installation

1. In Obsidian open **Settings → Community plugins** and turn community plugins on.
2. Choose **Browse**, search for **Camp Power Planner** and select **Install**.
3. Select **Enable**.

To install it by hand, download `main.js`, `manifest.json` and `styles.css` from the latest release into `.obsidian/plugins/camp-power-planner/` in your vault and enable the plugin.

## Usage

Run the command **Insert a power plan**, or type a `camp-power` code block:

````
```camp-power
battery: 100 Ah
solar: 100 W
sun: 4 h
nights: 3
fridge: 45 W, 10 h
light: 5 W, 4 h, x2
```
````

This gives 490 Wh used a day, 280 Wh from the sun, 960 Wh usable in the battery and about 4.6 days.

| Line | Meaning | If left out |
|---|---|---|
| `battery` | Capacity in Ah, or in Wh as printed on power stations | required |
| `volts` | Battery voltage, used with Ah | 12 |
| `usable` | Percent of the capacity you want to use; 50 is common for lead-acid | 80 |
| `efficiency` | Percent left after inverter losses | 100 |
| `solar`, `sun` | Panel power in W and hours of full sun a day | 0 |
| `yield` | Percent of the panel power that reaches the battery | 70 |
| `nights` | Length of the trip, to see whether the battery is enough | not shown |
| any other name | An appliance: `name: watts W, hours h` and, if needed, `x2` | at least one |

Hours are the time an appliance really runs. A compressor fridge switches on and off, so count only its running hours. Lines that start with `#` are ignored.

The result is an estimate. Cold, battery age and real sunshine change it.

## Privacy

The plugin works offline. It makes no network requests and collects nothing.

Made by [aktyviam.lt](https://aktyviam.lt/), a Lithuanian shop for sports, camping and outdoor leisure. MIT licence.
