# Octopus Energy Dashboard Cards

Two independent Home Assistant dashboard cards in a single installation, using a pink and dark-navy design. No Button Card or additional frontend plugins are required.

- **Octopus Account** — current credit/debit balance, manual monthly direct debit, annual payment total and balance history.
- **Octoplus Rewards** — points, Happy Hour tokens, joined Saving Sessions/Power Down events, recorded points, upcoming or active events and available Wheel of Fortune spins and Scratchcard availability.

Download the [standalone preview](preview.html) and open it in your browser for an illustrative demonstration of both cards and their configuration editors. All example values are fictional.

These are unofficial community cards. They are not developed by or affiliated with Octopus Energy or the Home Assistant Octopus Energy integration.

## Card previews

Illustrative images using fictional account balances, rewards and event dates; these are not live offers or personal account data.

### Octopus Account

![Octopus Account card showing credit balance, monthly direct debit and account balance history](https://raw.githubusercontent.com/peterbuch4/octopus-energy-dashboard-cards/main/docs/account-preview.png)

### Octoplus Rewards

![Octoplus Rewards card showing points, tokens, energy events, two electricity spins, one gas spin and an available Scratchcard using example data](https://raw.githubusercontent.com/peterbuch4/octopus-energy-dashboard-cards/main/docs/rewards-preview.png)

## Requirements

- Home Assistant and a working [Octopus Energy integration](https://github.com/BottlecapDave/HomeAssistant-OctopusEnergy).
- For Octopus Account, an enabled account balance entity.
- For Octoplus Rewards, an enrolled Octoplus account with the relevant supported sensors and event entities enabled.

The cards are read-only. They do not connect to Octopus directly, modify a direct debit, redeem points, book sessions, or control any energy devices.

## Install via Home Assistant Marketplace (HACS)

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=peterbuch4&repository=octopus-energy-dashboard-cards&category=plugin)

This repository is included in the default HACS catalogue. No custom repository needs to be added.

1. Open Home Assistant Marketplace (HACS) and search for **Octopus Energy Dashboard Cards**, or use the button above.
2. Download the repository and refresh your browser/dashboard.
3. Edit a dashboard and choose **Add card**.
4. Add **Octopus Account** and/or **Octoplus Rewards**. Install the repository only once; both cards are provided by the same JavaScript resource.

The author has installed it in Home Assistant and confirmed that both cards display live account/rewards data. The account balance, direct debit, annual payment, manual statement history and live rewards have been checked. The author also verified live transaction-history display. During mobile and desktop scroll testing, a fixed-height Account card layout eliminated the observed scroll jumps in the tested dashboard.

## Manual installation

Download [octopus-energy-dashboard-cards.js](octopus-energy-dashboard-cards.js), copy it into `/config/www/`, and register `/local/octopus-energy-dashboard-cards.js` as a JavaScript module under Settings → Dashboards → Resources. Refresh your browser. Avoid registering both the manually installed and Marketplace-installed resource.

## Octopus Account

### Find your account balance

The integration's account balance sensor is disabled by default. Go to **Settings → Devices & services → Octopus Energy → Entities**. Find the Account Balance sensor (including disabled entities), enable it and allow the integration to retrieve data.

Select the sensor with a name similar to `sensor.octopus_energy_a_example_account_balance`. The account identifier varies between households. Positive balances represent credit and negative balances represent debit. The card displays the absolute amount with an explicit credit/debit label.

### Direct debit

Enter your actual monthly payment in the field **Add direct debit amount here (£ per month)**. The card multiplies it by 12 to show the annual amount at the same payment level. This input is only a display setting and does not change your actual payment with Octopus.

### Balance history

There are two optional ways to populate the chart:

1. Open previous Octopus bills or account statements. Note the date and closing account balance on each statement (not the amount charged, paid, or the direct debit). In the card editor, enter each statement date and signed GBP balance under **Statement balance history (optional)**, one per line:
   
   ```
   2026-01-15, -50.00
   2026-02-15, 25.00
   2026-03-15, 90.00
   ```

   Positive amounts are credit; negative amounts are debit. A `£` sign and thousands separators are accepted (`-£1,234.50`); a comma as the decimal point (`25,00`) is not. If a row can't be read, the card names its line number. The example values are fictional. Your private statement history is stored in your own dashboard configuration, not in this repository. To retain a permanent monthly statement history, append the closing balance and date when each new bill arrives. The current live balance always updates automatically and moves into the next month, but the card does not automatically save it as a new permanent monthly statement entry.

2. To add recent transactions, open **Settings → Devices & services → Octopus Energy → Entities** and include disabled entities. Search for **Account Balance Events** and enable it (disabled by default in Octopus Energy integration v19.4.0). Once available, select it under **Account Balance Events (optional)** in the card editor. Its entity ID resembles `event.octopus_energy_a_example_account_balance_events`. The event exposes up to ten recent transactions, including the posted date and reported `balance_after` for each. The card displays reported balances. If multiple transactions share a date, it tries to identify the closing balance using a unique balance chain; if ambiguous, it falls back to the integration’s order. It does not calculate a new balance. Allow the integration to refresh; leave this field blank if the entity is unavailable. It is not a replacement for a complete statement archive.

The chart combines these sources, gives manually entered statement data priority on matching dates, and adds the latest reported account balance on the current date. The graph is a visual connection of recorded snapshots, not a continuous measurement. It does not invent historic balances or extrapolate future savings. Data may lag behind transactions because the integration refreshes the balance periodically.

### Recorder and automatic history

No Recorder configuration changes are required for the current version of either card. The account chart currently reads statement snapshots and the optional balance events entity described above, plus the latest balance. It does not yet query Home Assistant Recorder history.

If you also want Home Assistant to retain account balance changes in its own History panel:

1. Enable the Octopus account balance sensor as described above.
2. In **Developer Tools → States**, find and copy your actual account balance sensor's entity ID.
3. If you use the default Recorder configuration and the sensor is not excluded, no YAML change is needed. If you use an include-only Recorder configuration, add the sensor under the existing `include: entities:` list.

   Example for a Recorder section in `configuration.yaml` (replace the example ID):

   ```yaml
   recorder:
     include:
       entities:
         - sensor.octopus_energy_a_example_account_balance
   ```

   **Do not replace your existing Recorder configuration or create a second `recorder:` section.** Preserve all existing included entities, database settings and retention preferences. If Recorder is configured in a separate included YAML file, add only the entity entry to that file's existing list.

4. Check the configuration in **Developer Tools → YAML**, then restart Home Assistant if you changed Recorder settings.
5. Open **History** and select the balance sensor to confirm that its state changes are being retained.

Recorder cannot recover past changes that it never recorded, and history is limited by your configured retention. Recording the balance is optional for this card and will not automatically backfill its current graph. For older balances, enter statement snapshots; for recent transactions, select the balance events entity if available. Automatic Recorder history retrieval is not yet implemented.

### Example YAML

```yaml
type: custom:octopus-account-card
title: Octopus Account
balance_entity: sensor.octopus_energy_a_example_account_balance
transactions_entity: event.octopus_energy_a_example_account_balance_events
monthly_direct_debit: 100
statement_history: |
  2026-01-15, -50.00
  2026-02-15, 25.00
  2026-03-15, 90.00
```

Replace the example entity IDs, debit amount and statement dates/values. Leave unused optional fields blank. A current balance alone works without a transaction entity or statement archive.

## Octoplus Rewards

| Visual editor field | Example entity suffix |
| --- | --- |
| Octopoints Balance | `_octoplus_points` |
| Happy Hour Tokens | `_octoplus_weekend_happy_hour_tokens` |
| Legacy Happy Hours estimate (optional) | `_octoplus_weekend_happy_hours` |
| Power Down / Saving Session events | `_octoplus_power_down_events` or legacy `_octoplus_saving_session_events` |
| Power Up / Happy Hour events | `_octoplus_power_up_events` |
| Wheel of Fortune electricity spins (optional) | `_wheel_of_fortune_spins_electricity` |
| Wheel of Fortune gas spins (optional) | `_wheel_of_fortune_spins_gas` |
| Scratchcard availability (optional) | `_octoplus_scratchcard_available` |

Choose entities from your own account. The card uses the joined events (not invitations) to count sessions by the month of their start and sum reported awarded points. Figures reflect events retained by the integration, not a separate permanent rewards ledger. Pending or unreconciled rewards can cause totals to change.

The card chooses an ongoing event before the next future event. The integration's Power Up events list combines sessions joined through Octoplus, which always have no event code, with regional sessions from its free electricity feed, which have a code. As a heuristic, the card treats a session without a code as a booked Weekend Happy Hour only when it falls on a Saturday or Sunday and doesn't overlap a coded regional session; everything else is shown as a regional Power Up. Events with invalid timestamps or no code field are not guessed. Free electricity availability is subject to your actual event terms.

Select the newer Power Down events entity when available. The Saving Session event entity is supported for older installations. The token sensor is preferred; the old Happy Hours sensor can provide an optional two-token-per-session estimate or a token-balance attribute. Actual booking token costs can vary, so the card does not present a fixed number of available bookings.

Saving Session reward rates are displayed using the reported points per kWh and Octopus's current standard conversion of 800 points to £1 (points divided by eight gives pence). Missing reward rates are not displayed as zero.

### Wheel of Fortune

The Rewards card displays the remaining electricity and gas spins when the Octopus Energy integration exposes the corresponding sensors. Existing configurations automatically detect the sensors from the selected account, or from the only discovered account. If detection is ambiguous, select the two sensors manually in the visual editor. Numeric zero means no spins remain; a dash means the sensor has no usable state. A combined total is shown only if both counts are known. The compact Spin the Wheel and Scratchcard tiles appear when their respective sensors are present or configured. An available reward links to the Octopus account dashboard; the card never consumes a spin or claims a scratchcard. Scratchcard states distinguish available, none available and unavailable. The card remains read-only.

### Example YAML

```yaml
type: custom:octoplus-rewards-card
title: Octoplus Rewards
points_entity: sensor.octopus_energy_a_example_octoplus_points
tokens_entity: sensor.octopus_energy_a_example_octoplus_weekend_happy_hour_tokens
saving_events_entity: event.octopus_energy_a_example_octoplus_power_down_events
power_events_entity: event.octopus_energy_a_example_octoplus_power_up_events
legacy_hours_entity: ""
electricity_spins_entity: sensor.octopus_energy_a_example_wheel_of_fortune_spins_electricity
gas_spins_entity: sensor.octopus_energy_a_example_wheel_of_fortune_spins_gas
scratchcard_entity: binary_sensor.octopus_energy_a_example_octoplus_scratchcard_available
```

If you have an older integration, select the existing legacy Saving Session events entity. Disable or leave unused fields blank.

## Visual configuration editor

Search using any portion of an entity ID or friendly name, then select the actual entity from the dropdown. If exactly one Octopus account is discovered, the card preselects its corresponding known entities. If multiple accounts are detected, select your desired entities manually to avoid mixing accounts.

## Troubleshooting

- Dashboard jumps back while scrolling, especially with the Account and Rewards cards stacked: edit the **Octopus Account** card, open **Layout**, turn off **Use recommended size** and **Fit height to content**, and leave **Full width** enabled. Choose enough grid rows for the whole card and chart. The author verified this workaround in a Sections dashboard after reproducing the issue on both iPhone and Mac. This is a per-dashboard setting; the update does not override existing card layouts.

- Card not found: check the resource path, clear the browser cache and confirm only one resource is registered.
- Account balance missing: enable the account balance sensor in the integration; check its actual state in Developer Tools → States.
- Account history graph empty: configure a statement archive or choose an enabled balance events entity with transaction history.
- No Data vs No Session: No Data means the selected event entity or its expected attributes are unavailable. No Session means the integration supplied data, but there is no qualifying active or upcoming booked event.
- Unexpected points or tokens: ensure you selected the correct account's entities. Pending awards may not be reflected yet.
- Do not post account identifiers, complete diagnostics, transactions or historical financial data in public issues.

## Upstream documentation

- [Account entities](https://bottlecapdave.github.io/HomeAssistant-OctopusEnergy/entities/account/)
- [Octoplus entities](https://bottlecapdave.github.io/HomeAssistant-OctopusEnergy/entities/octoplus/)
- [Octopus Energy Octoplus and points conversion](https://octopus.energy/octoplus/)

## Testing and status

Version 1.0.3 — adds automatic Wheel of Fortune spin counts and Scratchcard availability to the Rewards card, retaining the v1.0.2 mobile scroll stability and account history improvements. Local calculation, data-format, migration and rendering tests pass. The standalone preview uses simulated Home Assistant data. Initial live Home Assistant installation and desktop display checks have passed. The author verified live account and rewards display, direct debit calculation, and manual statement history on desktop. The author verified live statement and transaction balances, and stable scrolling after disabling Fit height to content on the Account card in the tested dashboard. The refresh guard is regression-tested; the layout workaround is documented separately.

Run the dependency-free tests:

```sh
node tests/calculations.test.cjs
node tests/render.test.cjs
```

## ☕ Support this project

If you find these cards useful and would like to support future development, you are welcome to buy me a coffee. Contributions are completely optional and the cards will always remain free.

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/peterbuch4)

MIT licence. See [LICENSE](LICENSE).
