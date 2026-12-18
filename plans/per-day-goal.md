# Plan: Per-day goal

> Source PRD: `plans/prd-per-day-goal.md`

## Flow

For the developer. Read this section. Everything below is for the agent.

The calorie, macro, and distribution editors can save one day's calories and macros, or update the standing goal. A saved day is the target for that day. A day with no save keeps the standing goal and the behavior it has now.

1. Set a date — the three editors save today or a future day, and the dashboard uses it.
2. Change the goal — the switch updates the standing goal from today, after a confirm.
3. The rest of the app — item details, the home widget, the intake streak, and the intake chart use a saved day.

- The switch starts on. On shows the date and the picker. Off says Change goal and hides the picker.
- A day is created when that date is saved, not when it is opened.
- If the previous day differs from the standing goal, the editor starts there. That start is saved only when the user saves.
- A day that only has the existing calorie stamp is unchanged.

---

## Architectural decisions

- **Routes**: no new screen. The row lives in the three dashboard editor dialogs only. Edit Goal, Edit Menu, and meal editing do not get it.
- **Repos**: the day document gains the saved target in MyTracker-Back. The editors, the dashboard, and the other readers live in MyTracker-Front. Both change.
- **Key model**: a saved day goal is `dayGoal` on the day: `{ calories, protein, carbs, fat }`. All four are numbers. The field is optional. It is present only after a save from these editors. `goalCalories` stays the existing calorie stamp. A stamp is not a `dayGoal`. No backfill.
- **Which target a day uses**: if that day has `dayGoal`, use it for calories and the three macros. Otherwise use the standing goal, and keep the current `goalCalories` rules for the streak and the intake chart.
- **Dates**: Israel dates, `YYYY-MM-DD`, through the existing Israel date helpers. Today is that key for now. The previous day is one Israel day earlier. The picker blocks past dates and allows today.
- **Read**: looking up a day for the editor returns the existing day or nothing. It does not insert a day and does not write `goalCalories`. The existing by-date read that creates a day stays as it is and is not used to fill the editor.
- **Save a date**: upsert that user and Israel date. Create the day only here, with empty logs and zero eaten calories when it is new. Set `dayGoal` from the editor draft. Leave logs, eaten calories, and `goalCalories` alone when the day already exists. Do not save the standing goal.
- **Save the standing goal**: the existing goal save, including today's calorie stamp and the freeze of earlier days. It does not add, change, or remove `dayGoal`.
- **Editor draft**: the three editors keep writing calories and macros the way they do now, including the calorie editor moving the difference into carbs. Those draft numbers are what a date save stores. Seeding the draft must not be written to the standing goal unless the switch is off and the user confirms.
- **Starting numbers**, in order: the selected date's `dayGoal` when it has one; otherwise the previous day's `dayGoal` when that exists and any of its four numbers differ from the standing goal; otherwise the standing goal. Changing the date loads this again. Opening the dialog starts on today with the switch on.
- **Today on the client**: when the saved date is today, the user's logged day includes `dayGoal`. A future date does not change the logged day.
- **Libraries**: the existing iOS switch, date picker, info hint, and alert dialog. No new package. The segmented toggle is not this control.
- **Copy**: English and Hebrew, next to the row. The date label uses the app's existing date formatting in the active language. Off, the label is Change goal. The hint says on sets the selected date, and off updates the goal from today the same way a goal change works now. The confirm says this updates the goal, not just the selected day, and that it applies from today.
- **Out of scope in every phase**: Edit Goal, Edit Menu, meal editing, steps, target weight, lose / maintain / gain, past dates, migration, tests, and treating `goalCalories` as a saved day goal.

---

## Phase 1: Set a date

**User stories**: 1, 2, 5, and the dashboard part of 4

### What to build

The calorie, macro, and distribution dialogs on the dashboard show one row: the date label, the switch, the info hint, and the date picker. The switch starts on. The date starts at today. The picker blocks past dates.

The row is shared by those three dialogs and is not inside the editors that Edit Goal reuses. Edit Menu and meal editing stay non-editable.

Opening the dialog, and changing the date, loads the starting numbers from the read that does not create a day. The selected date is loaded, and the previous day is loaded. The draft is seeded from the starting-number rules. Cancel and picking a date write nothing.

Save with the switch on writes `dayGoal` for that one date and creates the day when it is missing. The standing goal is unchanged. The dialog closes. If the date is today, the dashboard calorie ring, macro bars, and macro split use `dayGoal`. If the date is not today, the dashboard stays on today.

A day with no `dayGoal` still shows the standing goal on the dashboard.

### Acceptance criteria

- [ ] All three dashboard editors show the date, the switch on, the picker, and the hint, in both languages and both color modes.
- [ ] Today and future dates can be picked. Past dates cannot.
- [ ] Save stores that date's calories and macros and creates a missing day. The standing goal is unchanged.
- [ ] Opening a date does not create a day. Cancel does not create a day.
- [ ] A date with `dayGoal` opens on those numbers. A date without it opens on the standing goal. If the previous day has a `dayGoal` that differs from the standing goal, the editor starts there and stays unsaved until Save.
- [ ] After saving today, the dashboard ring, bars, and split use that day. Saving another date does not change today's dashboard.
- [ ] Edit Goal still saves the standing goal and has no date switch.

---

## Phase 2: Change the goal

**User stories**: 3

### What to build

Turning the switch off hides the picker and changes the label to Change goal. The draft stays on the numbers already in the editor. Save opens the confirm. Confirming runs the existing goal save, so the new calories and macros apply from today the same way a goal edit already does. The confirm is not shown when the switch is on.

This save does not write `dayGoal` and does not remove a `dayGoal` already stored. A date that has `dayGoal` still uses it. Today with no `dayGoal` uses the updated standing goal.

### Acceptance criteria

- [ ] Switch off shows Change goal, hides the picker, and asks for confirmation before saving.
- [ ] Confirming updates the standing goal from today through the existing goal save.
- [ ] A day that already has `dayGoal` still shows it after the goal change.
- [ ] Today with no `dayGoal` shows the new standing goal.
- [ ] Switch on still saves one date and does not open the confirm.

---

## Phase 3: The rest of the app

**User stories**: the rest of 4

### What to build

Item details, the home widget, the intake streak, and the intake chart use `dayGoal` when the day they are showing has one.

Item details uses the selected day's `dayGoal` for the calorie and macro targets. With none, it keeps using the standing goal.

The home widget uses today's `dayGoal` for its calorie and macro targets. With none, it keeps using the standing goal. Steps are unchanged.

The intake streak uses today's `dayGoal.calories` as the calorie target when today has `dayGoal`. Otherwise it keeps using the calorie stamp, then the standing goal.

The intake chart uses `dayGoal.calories` for a day's goal and range when that day has `dayGoal`. The range stays that calorie target ± 200, low clamped at 0. The day's lose, maintain, or gain target still comes from the goal that covers the day. A day with no `dayGoal` keeps the current stamp and goal-span rules.

### Acceptance criteria

- [ ] Item details for a day with `dayGoal` uses those calories and macros. A day without it is unchanged.
- [ ] The home widget uses today's `dayGoal` when it exists, and the standing goal when it does not.
- [ ] The intake streak uses today's saved calorie target when today has `dayGoal`, and the current stamp otherwise.
- [ ] The intake chart uses a day's saved calorie target when that day has `dayGoal`, and the current stamp otherwise.
- [ ] A day that only has `goalCalories` does not change on any of these surfaces.
