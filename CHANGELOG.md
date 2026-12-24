# Changelog

## 1.0.2 — mobile scroll stability and setup guidance

- Avoid replacing identical card markup during unrelated Home Assistant updates and unchanged Rewards refreshes, reducing mobile scroll jumps.
- Clarify the optional Account Balance Events entity, its disabled-by-default status and limited transaction history.
- Add regression tests for unchanged and changed card data.
- Author tested scrolling on iPhone with four Account card instances. No layout or calculation changes.

## 1.0.1 — HACS catalogue preparation

- Declare UK availability (`GB`) in HACS repository metadata.
- No changes to card functionality.

## 1.0.0 — first release

- Two standalone Home Assistant cards in one package: Octopus Account and Octoplus Rewards.
- Pink and dark navy styling based on the author's original dashboards.
- Signed account balance, manual monthly direct debit and annual payment calculation.
- Optional manually entered statement history and recent transaction history.
- Octopoints, Happy Hour tokens, joined monthly sessions and awarded points.
- Upcoming or active joined Saving Sessions, booked Weekend Happy Hours and regional Power Up events.
- New Power Down entity support with legacy Saving Session fallback; token sensor preferred.
- Visual entity selectors and single-account discovery without personal entity IDs.
- Unit and rendering tests; desktop live installation, account balance, payment calculations, manual statement history and rewards display tested.
