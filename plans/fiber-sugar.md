# Plan: Fiber and sugar

> Source PRD: `plans/prd-fiber-sugar.md`

## Flow

For the developer. Read this section. Everything below is for the agent.

All users see fiber and sugar on each food. Users who turn on tracking also get a daily target and progress. The current catalog, logs, meals and menus are filled by a migration that you approve first.

1. **Fiber and sugar on a food** — item details shows both values or a "no data" caption, and new scanned or searched products are saved with them.
2. **Custom items** — a user can set both values with a toggle and the clock picker.
3. **Logs, meals, menus and AI** — the values stay correct everywhere food is added.
4. **Migration dry run** — you get a report, and the database does not change. Work stops here until you approve it.
5. **Migration update** — after a backup, the approved values are written, and phones refresh their old cache.
6. **Tracking** — the settings toggles, the first target, and progress on the dashboard, in the diary and in item details.
7. **Edit the targets** — both targets are in the macro editor, for one date or from today onwards.
8. **Goal page and onboarding** — both targets are suggested with the other macros.
9. **Sorting and trainer view** — search sorts by both values, and trainers see what the trainee tracks.
10. **iOS widget** — the medium widget shows the tracked values.

- Release phases 1 to 3 before phase 5. If not, the live app saves new logs and meals without the new values.
- A corrected item keeps its current ID, because old logs and favorites point to it. Only its data changes.
- A daily total counts the known values, and a caption gives the number of foods with no data.
- Phase 10 needs a new App Store release.

---

## Architectural decisions

- **Repos**: MyTracker-Back and MyTracker-Front both change. MyTracker-Site does not.
- **Key model**: `Macros` gains `fiber?: number` and `sugar?: number`, in grams. Items store them per 100g. Logs and meal items store them for the logged amount, the same as the other macros. The UI color, class and icon names stay `fibers` and `sugars`, which exist already.
- **Missing is not 0**: a missing value is `undefined`. Do not write `null` or `NaN`. Never use `|| 0` on these two fields, except inside a sum that also counts the missing values.
- **Estimates**: the item gains `estimatedNutrients?: ('fiber' | 'sugar')[]`. It is on the item only, not on logs. Remove the entry when an exact value replaces the estimate.
- **Precision**: save and show fiber and sugar with at most one decimal. The other macros keep their current rounding.
- **Shared helpers**: one place scales, sums and normalizes macros with optional fields. Replace the hand-written four-field objects with it only on the paths that this plan changes. A sum returns the known total and the number of entries with no value. The sum is `undefined` when no entry has a value.
- **Calories**: `calculateCaloriesFromMacros` and every calorie path ignore fiber and sugar.
- **Settings**: `isTrackFiber?: boolean` and `isTrackSugar?: boolean` on the user. Missing means off.
- **Goal**: `goal.macros` and `day.dayGoal` gain optional `fiber` and `sugar`. A day goal without them falls back to the standing goal for those two fields. `isDayGoal` must not require them, or old day goals stop working.
- **Suggested targets**: fiber = 14g and sugar = 45g for each 1,000 kcal, rounded. The calories are the suggested calories: `bmrService` TDEE, then the goal-type adjustment that Edit Goal uses. Share that adjustment, do not copy it.
- **Display component**: one `ExtraMacros` component. Prop `mode: 'grams' | 'tracking'`. The consumer selects the mode. In tracking mode the consumer passes the values, the targets and the missing counts. It reuses `FillProgress`, `GoalBanner`, `displayFood` and the existing colors.
- **Sugar indicator**: above the limit, the fill uses the `danger` color. No pulse and no vibration. `CircularProgress` calls `useCrossedGoal` for every ring, so do not use it for sugar without a way to turn that off.
- **Libraries**: no new dependency.
- **Rules**: read the always-on skills before any code. Text goes in component `locals` in English and Hebrew. Follow `.claude/rules/react-standards.md`. No automated tests.
- **Diffs**: `ItemDetails.tsx` is about 2,000 lines. Make focused edits there and put new UI in child components.

---

## Phase 1: Fiber and sugar on a food

**User stories**: 1, 10

### What to build

- Types: add the optional fields to `Macros` in both repos, `estimatedNutrients` to `Item` and the item schema, and `fiber_100g` and `sugars_100g` to `OFFProduct`. `FDCNutrient` needs the nutrient number.
- Backend: `item.macros` is a Mixed object, so it accepts the fields. Add `estimatedNutrients` to the schema, because Mongoose drops unknown top-level fields.
- Mappers in the search service: the Open Food Facts search, by-ID and batch paths, and the USDA mapper. Set a field only when the source has a finite value. Do not default to 0. USDA: fiber is nutrient 291 or 293, total sugar is 269 or 269.3. Match by number where the response has it, and by name in the search response.
- The scanner uses the by-ID path, so it saves the fields through the mapper. Do not add a second Open Food Facts call for a product that is in our database.
- Catalog import script: it deletes all foods and inserts them from a file. Before the delete, read the current `fiber`, `sugar` and `estimatedNutrients` by `searchId`, and carry them over when the file does not have them.
- Item details: show `ExtraMacros` in `grams` mode below the macros, in `.macros-container`. The amounts follow the serving size like the other macros. The container click opens the macro editor today. Keep that behavior.
- Captions: "no data" for each missing value. Show "~" and "Estimated" when the item marks the value as an estimate.

### Acceptance criteria

- [ ] An item with both values shows them, scaled to the serving.
- [ ] An item with no value shows the caption, with no `NaN`, "undefined" or false 0.
- [ ] An item with a real 0 shows "0g" and no caption.
- [ ] A scan of a new product saves the fields when Open Food Facts has them, and saves the product when it does not.
- [ ] The catalog import keeps the current values.
- [ ] English, Hebrew, light mode, dark mode, grams and ounces are correct.

---

## Phase 2: Custom items

**User stories**: 8

### What to build

- In the per-100g custom editor, add fiber and sugar below the three main columns. Each has a toggle. Off = 0, and 0 is the default. On shows a select that opens the clock picker. Off again sets 0.
- The toggle state at open comes from the value: above 0 is on. While the editor is open, a toggle that the user turned on stays on even at 0.
- Saving a custom item writes both values. A custom item that nobody edits stays unchanged and shows "no data".
- This editor uses the full dialog for all users.
- The new values pass through `editCustomLog`, the custom item save, the custom log, and "add to collection".
- When a user edits only the three main macros, keep the current fiber and sugar.
- Do not add a rule that compares sugar with carbs. If it seems useful, suggest it in chat.

### Acceptance criteria

- [ ] A new custom item saves the selected values, and 0 for a toggle that is off.
- [ ] Reopening the item shows the same toggles and values.
- [ ] Calories do not change when fiber or sugar changes.
- [ ] Custom items that existed before are not written.

---

## Phase 3: Logs, meals, menus and AI

**User stories**: 9

### What to build

- Carry both fields through every four-field macro object on these paths: `scaleMacros`, `toPer100gMacros`, `sumMacros`, `replaceItemKeepingPortion` and `aiLineForPickedItem`; the meal log and the nested-item sums in item details; `calcNewMealMacros` and `_calcOriginalMacros` in meal editing; log editing; and the menu stats.
- `EditMeal` compares normalized macros with `JSON.stringify` to find the same item. Keep that comparison on the current four fields.
- A meal total is the sum of the known values. In item details for a meal, the caption counts the nested foods with no value.
- Fixed menus: menu entries are documents in the logs collection, so they follow the log shape.
- AI: add `fiberPer100g` and `sugarPer100g` to the Gemini schema, prompt and parser. They are optional in the parser: a bad value drops only that field, not the whole item. Sugar is total sugar. A catalog match uses the catalog values, and a missing catalog value stays missing. The default oil line is 0 for both.
- The hard-coded fallback AI item gets no fiber or sugar.

### Acceptance criteria

- [ ] Logging, editing the amount, and re-logging a food keep correct values.
- [ ] A meal with one unknown food shows the known total and the caption.
- [ ] A saved meal that has no new fields opens, edits and logs without an error.
- [ ] An AI reply without the new fields still works.
- [ ] Release both repos before phase 5.

---

## Phase 4: Migration dry run

**User stories**: none (data)

### What to build

- A backend script with two separate commands: `report` and `apply`. `report` only reads the database. It writes a JSON file of proposed changes and a readable summary. `apply` reads that same JSON, so it writes exactly what the developer approved.
- Print the database name and host (no credentials) at the start of each command.
- Skip `custom` items always. Skip a value that exists already.
- **Products**: query Open Food Facts in batches by barcode. The limit is 10 search requests a minute, and it returns 503 often. Retry with a delay, save progress to disk, and allow a resume. Use a generic User-Agent with no personal details. If it has a value, take it as it is.
- **Products with a gap**: try retailer and manufacturer pages for the exact barcode. Then a clear single food. Then a very similar product with close macros, marked as an estimate. Never set 0 for milk products by assumption. Record the source URL for each value.
- **Foods**: 164 have a USDA ID and 20 have a slug. Compare the description with our name before use. Known mismatches: Bagel 173323 (fast-food sandwich), Milk whole 171284 (yogurt), French fries 170726 (Wendy's), Cheddar 173440 (low-sodium), Sour cream 173442 (reduced fat). For these, take fiber and sugar from the correct USDA food. In the first check, 19 foods had no fiber and 34 had no sugar at their ID. Use another USDA entry of the same food.
- **Item corrections**: the bagel gets correct calories and macros. Correct another item only when its entry is clearly a different food. Keep `searchId` and `_id`, because logs, favorites and meals point to them. Put the USDA ID that was used in the report.
- **Logs and saved meals**: match by item ID. Compare protein, carbs and fat with the item's macros at the logged amount. For a corrected item, use its old macros. On a match, set the scaled values. Old logs without a serving size stay empty, unless the same ratio explains all macros clearly. For meals, fill the nested items, then the meal total.
- The summary shows, for each type: total, filled by source level, estimated, and empty. It lists unusual values (for example, sugar above carbs), all estimates, and all corrections with old and new values. An unusual Open Food Facts value is listed, not changed.
- Do not commit the report or any backup. They can contain user data.

### Acceptance criteria

- [ ] The database is unchanged after `report`.
- [ ] Every proposed value has a source and a level.
- [ ] No `custom` item is in the file.
- [ ] The developer has the summary. **Stop. Do not start phase 5 before the developer approves the report.**

---

## Phase 5: Migration update

**User stories**: none (data)

### What to build

- Before `apply`: the developer confirms the target database, and confirms that phases 1 to 3 are live.
- Back up `items`, `logs` and `meals` outside the repo. Check that the document counts match. Fixed menus need no separate step, because their entries are logs.
- `apply` sets only `macros.fiber`, `macros.sugar`, `estimatedNutrients`, and the approved item corrections. For logs, it never sets another macro. Use the native collection, so `updatedAt` does not change.
- Each write has a filter that the field does not exist yet and that the other macros are the same as in the report. Skip and list a document that changed after the report.
- Write a change record with each `_id` and its previous values. Add an `undo` command that uses it.
- Run on a small group first (for example, 20 items and their logs). Check it, then run the rest.
- Refresh the phone cache once: remove the old item cache in the app, so items load again from the backend. First check that this cache holds no data that exists only on the phone.

### Acceptance criteria

- [ ] The counts match the approved report, or each difference is explained.
- [ ] A check of all logs shows no change in calories, protein, carbs or fat.
- [ ] `custom` items are unchanged.
- [ ] A second `apply` writes nothing.
- [ ] `undo` works on the small group.
- [ ] A phone that cached a product before the update shows the new values.

---

## Phase 6: Tracking

**User stories**: 2, 3, 4, 5

### What to build

- Settings, Preferences: two rows that copy the RPE row: `InfoHint`, label and `CustomIOSSwitch`. The sugar text says that this is total sugar and a limit. The fiber text says that this is a goal.
- User fields in all the lists that name them: the front `User` type, `UserSettings`, `SettingsDraft`, `saveLoggedinUser`, and the onboarding drafts and finish step. In the backend: the user model, the settings response, the boolean checks, `boolFields`, and the error check in the controller.
- First target: when a toggle turns on and `currGoal.macros` has no value for it, calculate and save the suggestion on the current goal. Never replace a value, including one set before the toggle was turned off. If there is no current goal, only save the toggle. If the goal save fails, show the existing error message.
- If a tracked target is missing for any other reason, show grams with no progress. Do not divide by a missing target.
- Dashboard: `ExtraMacros` in `tracking` mode in the macros card, below the three rings. Show only the values that are on.
- Diary: enable the commented `fibers` and `sugars` rows, only for the toggles that are on. They read `'fat'` now, so point them at the correct amount and target. The diary uses the user's current goal for all dates. Keep that behavior.
- Item details: `tracking` mode for the values that are on, `grams` mode for the others. Show the day progress after this food, the same as the preview does for the other macros. Extend the preview for sugar and fiber, but keep `isBeyondMacros` on the three main macros.
- Item details warning: calories first, then macros, then the new "Beyond daily sugar". Fiber never shows a warning.
- Caption below a tracked value: the number of foods that day with no data for it. No caption at 0. Include correct Hebrew and English plurals.

### Acceptance criteria

- [ ] A user with both toggles off sees no change on the dashboard or in the diary.
- [ ] Each toggle works alone.
- [ ] The first target follows the two rules, and an existing target is not replaced.
- [ ] Sugar above the limit shows the warning color, with no pulse or vibration.
- [ ] Reload, logout and login keep the toggles.
- [ ] The onboarding preferences show the toggles and save them.

---

## Phase 7: Edit the targets

**User stories**: 6

### What to build

- In `EditMacros`, add the tracked values below the three main columns. Show only what the user tracks. The user can change them with the clock picker. They do not change `dailyCalories`.
- The calories and distribution tabs do not edit fiber or sugar. They keep the values in the draft when the user changes tabs.
- Day goals: extend the day-goal type, `standingDayGoal`, `startingDayGoal`, `dayGoalDiffers`, `effectiveTodayTargets`, `numbersFromDraft`, `goalFromNumbers` and the standing save. In the backend: the `dayGoal` sub-schema and `readDayGoal`. Both drop unknown fields today.
- `readDayGoal` accepts a body without the new fields, so old app versions continue to work.
- Dialog size: the calories, macros and distribution cards open `DayGoalEdit` with `type='full'` when the user tracks one of the values, and `'half'` if not. Share this check. Make sure that all three tabs look correct at full height.
- Date switch: add a small visible label for all users: "Only for this date" or "From today onwards". Keep the info button.

### Acceptance criteria

- [ ] A target saved for one date changes only that date.
- [ ] A target saved with the switch off applies from today.
- [ ] An old day goal without the fields uses the standing fiber and sugar.
- [ ] Calories stay the same after a fiber or sugar change.
- [ ] Users who track neither value keep the half dialog and see only the new label.

---

## Phase 8: Goal page and onboarding

**User stories**: 7

### What to build

- The macros stage of Edit Goal shows suggested fiber and sugar when they are tracked. In onboarding, use the toggles in the onboarding draft.
- The suggestion changes with the goal type and body data, together with the other macros. "Reset to suggested" resets them too. A change by the user counts as `macrosTouched`.
- Update the "Suggested calories and macros are based on..." text to mention fiber and sugar, and the body measurements and activity.
- A new goal for a user who tracks a value always has a target for it. When the user tracks neither, do not add the fields.
- `GoalMacrosEdit` uses the same full or half rule as phase 7.

### Acceptance criteria

- [ ] A new user who turns on a toggle finishes onboarding with a target.
- [ ] A change of goal type updates the suggestion, unless the user edited the macros.
- [ ] Old goals open and save without an error.

---

## Phase 9: Sorting and trainer view

**User stories**: 11, 13

### What to build

- Four sort options: fiber and sugar, high to low and low to high. Add them to the filter list, the labels, the client sort and the backend category sort.
- Foods with no value come last in both directions. In MongoDB, an ascending sort puts missing fields first, so handle this in the query and keep the pagination stable.
- Trainer view of a trainee's day: show the tracked values from the trainee's toggles, not the trainer's. Check that the trainee data that the trainer receives includes both toggles. Follow the current "show daily macros" permission.

### Acceptance criteria

- [ ] Both directions are correct, with missing values last, also across pages.
- [ ] A trainer with the toggles off sees the values of a trainee who has them on.
- [ ] If the trainee does not track the values, the trainer does not see them.

---

## Phase 10: iOS widget

**User stories**: 12

### What to build

- Add current, target and on/off fields for both values to the widget payload, the plugin and the shared Swift model. Decode them as optional, so saved data from the old version still loads.
- The medium widget shows the values that are on. With both on, it shows five macros. Check that they fit in both languages and color modes. The small widget does not change.
- Sugar above the limit uses the warning color.
- A change of a toggle or a target updates the widget.

### Acceptance criteria

- [ ] With both toggles off, the widget looks the same as now.
- [ ] One and two extra values fit in the medium widget, in English and Hebrew.
- [ ] An update from the old app version does not empty the widget.
- [ ] The change is ready for a new App Store release.
