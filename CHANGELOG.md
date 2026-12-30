# Changelog

## 1.0.6 — community fixes and rendering improvements

- Fix joined regional Power Ups being shown as Weekend Happy Hours. The integration reports every session joined through Octoplus with no event code, so a code-less session now counts as a Weekend Happy Hour only on a Saturday or Sunday when it doesn't overlap a coded regional session.
- Skip unnecessary renders on unrelated Home Assistant state changes while retaining automatic reward sensor discovery, date changes, timed reward refreshes and the existing unchanged-markup guard.
- Try to identify each day's closing balance from same-day transactions using a unique balance chain; retain integration order if ambiguous.
- Show "pending" points only for sessions that have finished without a reported reward.
- Accept `£` signs and thousands separators in statement history, and name the rows that can't be read.
- Stop the configuration editor rebuilding itself, and losing focus, after each change.
- Fix a stack overflow in `dateKey` for invalid dates.
- Thanks to Dom (@mimikm) for the original fixes in PR #1. Existing Wheel of Fortune, Scratchcard and mobile scroll fixes retained.

## 1.0.5 — HACS README compatibility

- Convert screenshots to standard Markdown image links (documentation only).

## 1.0.2 — mobile scroll stability and setup guidance

- Avoid replacing identical card markup during unrelated Home Assistant updates and unchanged Rewards refreshes, avoiding unnecessary DOM updates.
- Clarify the optional Account Balance Events entity, its disabled-by-default status and limited transaction history.
- Add regression tests for unchanged and changed card data.
- Document the fixed-height Account card workaround (disable recommended sizing and Fit height to content; keep full width). The author observed stable scrolling after applying it in the test dashboard.
- Live statement and transaction balance display confirmed in the author's installation. No layout defaults or calculation changes.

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
