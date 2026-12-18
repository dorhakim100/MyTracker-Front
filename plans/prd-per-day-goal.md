## Problem Statement

The calorie, macro, and distribution editors always change the standing goal. A user who wants a different target for one day, or who wants to set up the coming days one by one, has no way to do that. Changing the standing goal still needs to work from these editors, and it should keep applying on the day of the change, as it does now.

## Solution

Each of those three dashboard editors gains a label, a toggle, and an info hint. The toggle starts on. On, the label is the selected date and a date picker sits beside it. Save writes that day's calories and macros, creating the day if it does not exist yet. Off, the label reads Change goal, the picker hides, and save confirms that this updates the goal, not just the selected day. That update applies from today, the same way a goal edit works now.

A day with saved values shows those values. A day without them shows the standing goal. If the day before differs from the standing goal, the editor starts from that day. Those starting numbers are not saved until the user saves. Days with no saved day goal keep following the standing goal.

## User Stories

**Must-have**

1. As a user, I want the calorie, macro, and distribution editors to set a single date, so that I can plan a day without changing my goal. The toggle starts on. The label is that date, with the date picker beside it. I can pick today or a future date. Save stores that day's calories and macros and creates the day when it is missing.
2. As a user, I want a day that already has saved values to show them, so that I can see and edit that day. A day with none shows the standing goal. If the previous day differs from the standing goal, the editor starts from that previous day. Leaving without saving keeps the day on the standing goal.
3. As a user, I want to turn the toggle off and update my goal, so that I can still change the goal from these editors. The label becomes Change goal and the picker hides. Save asks me to confirm that this updates the goal, not just the selected day. The change applies from today, the same way a goal edit works now. The hint explains both modes.
4. As a user, I want a saved day to be the target everywhere that day is compared to a calorie or macro goal, so that the rings, bars, split, item details, home widget, intake streak, and intake chart agree. A day with no saved day goal stays on the current behavior.
5. As a Hebrew or English user, in light or dark mode, I want the label, hint, and confirm to follow the app's language and color mode.

**Nice-to-have**

None.

## Implementation Decisions

### Libraries

- Existing toggle, date picker, alert dialog, and info hint. The date picker already accepts a flag that blocks past dates. No new UI kit.

### Modules

- One mode row shared by the three dashboard editors. It owns the label, the toggle, the hint, the date, and the confirm.
- A day target. For a date, the saved calories and macros win. With none saved, the standing goal is the target. The editor may start from the previous day when that day differs from the standing goal, without writing that start.
- Saving a selected date writes that day's calories and macros and creates the day only at save time.
- Saving with the toggle off keeps the existing goal update, after the confirm. The Edit Goal screen is unchanged.

### Direction

- The automatic calorie stamp on a day is not a saved day goal. Days that only have that stamp keep today's streak and chart behavior.
- No backfill. A day goal exists only after a save from these editors.
- Past dates cannot be selected. The dashboard itself stays on today.

## Testing Decisions

No automated tests.

## Out of Scope

- The Edit Goal screen, and the same editors where they appear inside it.
- Edit Menu and meal editing, where these cards are not editable.
- Steps, target weight, and lose / maintain / gain.
- Rewriting days that have no saved day goal, including older days.
- A migration.

## Further Notes

Setting up a week is one save per date. The user changes the date, saves, and moves on. Each save is one day.
