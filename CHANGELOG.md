# Changelog

## Unreleased

- Fix joined regional Power Ups being shown as Weekend Happy Hours. The integration reports every session joined through Octoplus with no event code, so a code-less session now counts as a Weekend Happy Hour only on a Saturday or Sunday when it doesn't overlap a coded regional session.
- Only re-render a card when one of its selected entities, the time zone or (for the account card) the date changes, instead of on every Home Assistant state change. Chart tooltips and keyboard focus are no longer lost.
- Choose each day's closing balance from same-day transactions by following the balance chain, since the integration doesn't guarantee their order within a day.
- Show "pending" points only for sessions that have finished without a reported reward.
- Accept `£` signs and thousands separators in statement history, and name the rows that can't be read.
- Stop the configuration editor rebuilding itself, and losing focus, after each change.
- Fix a stack overflow in `dateKey` for invalid dates.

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
