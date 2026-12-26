## Problem Statement

The app knows only calories, protein, carbs and fat. A user who wants to eat more fiber or less sugar cannot see either value on a food, and cannot track them during the day. The catalog, the saved meals and the logs have no fiber or sugar data.

## Solution

Each food gets two new optional values, fiber and sugar, in grams per 100g. A migration fills the current catalog, logs, saved meals and fixed menus. All users see the values in item details. When a value is missing, a caption says so, and nothing breaks.

In Settings, under Preferences, a user can turn on fiber tracking and sugar tracking separately. A tracked value gets a daily target and progress next to the other macros. Fiber is a goal to reach. Sugar is a limit to stay below. Neither one changes the calorie calculation.

## User Stories

**Must-have**

1. As a user, I want to see fiber and sugar in item details below the main macros, so that I know more about the food. This does not depend on my settings. A missing value shows a caption such as "This food has no fiber data". An estimated value shows "~" and an "Estimated" caption.
2. As a user, I want one toggle for fiber and one for sugar in Preferences, each with an info button, so that I track only what I care about. Both start off. Turning one off hides the tracking and keeps my target.
3. As a user who turns on a toggle and has no target, I want the app to set one from my weight, height, age, gender, activity and goal type, so that I can start immediately. The app never replaces a target that I set.
4. As a user who tracks fiber or sugar, I want progress on the dashboard, in the diary and in item details, so that I can follow my day. If some foods have no value, a caption gives the number of those foods.
5. As a user who tracks sugar, I want a warning color above my limit, and a "Beyond daily sugar" message in item details. Sugar does not get the pulse at 100%. Fiber behaves the same as protein does today, but it never shows a warning.
6. As a user who tracks fiber or sugar, I want to edit both targets below the three main macros, for one date or from today onwards. The three tabs open in a full dialog. Users who track neither keep the half dialog. A small visible label explains the date switch to all users.
7. As a user on the goal page, I want suggested fiber and sugar targets with the other macros, and text that says what they are based on.
8. As a user who creates or edits a custom item, I want a toggle for each value. Off means 0, and 0 is the default. On shows a select that opens the clock picker. Turning it off returns the value to 0.
9. As a user, I want meals, fixed menus and AI logging to include fiber and sugar. The AI estimates both. A food that matches the catalog uses the catalog values.
10. As a user who scans or searches for a product that we do not have, I want it saved with the fiber and sugar from Open Food Facts. If Open Food Facts has no value, the product is still saved.

**Nice-to-have**

11. As a user, I want to sort search results by fiber or sugar, in both directions. Foods with no value always come last.
12. As an iPhone user, I want the medium calories widget to show the values that I track. The small widget has no macros, so it does not change.
13. As a trainer, I want to see a trainee's fiber and sugar when that trainee turned them on.

## Implementation Decisions

### Data

- Fiber and sugar are optional. "No value" and 0 are different, and every sum must accept a missing value.
- Sugar means total sugar, as on the food label.
- The current custom items are not changed.

### Targets

- Fiber: 14g for each 1,000 kcal. Sugar: 45g for each 1,000 kcal. At 2,400 kcal this gives 34g and 108g.
- The calories come from the same estimate that the goal page uses now.
- The targets are part of the goal and of the per-day goal.

### Display

- One new component shows fiber and sugar on all screens. A prop from the consumer selects grams only, or grams with tracking.
- The small macro rows in lists do not change.
- The app already has the colors and icons. No new library is necessary.

### Migration sources

1. The exact product label. Open Food Facts is the source of truth, and its value is saved as it is. If it has no value, use the retailer or the manufacturer.
2. The food itself. For catalog foods, use USDA data after a check that the USDA entry is the same food. For products, use this only for a clear single food, such as pure oil. Never assume 0 for milk products.
3. A very similar product with close macros. This value is marked as an estimate.
4. If there is no reliable source, the value stays empty.

### Item corrections

- The bagel gets the correct food entry, calories and macros.
- Other items get the same correction only when the entry is clearly a different food. The report lists each one with its old and new values.
- Existing logs keep their calories, protein, carbs and fat. They get only fiber and sugar.

### Migration safety

- Back up the affected collections before the update.
- A dry run writes nothing. It produces a report with the source and level of every value, and it lists unusual values.
- The update runs only after the developer approves the report.
- A log is filled only when its macros match its item at the logged amount. For a corrected item, compare with the item's old macros.
- The update can run again safely, and a record of all changes makes an undo possible.
- The catalog import script deletes and inserts all foods. It must keep fiber and sugar.
- Phones refresh their old item cache once.

### Release order

- First, the backend and the app accept the optional values. Then the migration runs. The tracking toggles come after the data is ready.

## Testing Decisions

No automated tests. The dry-run report and a manual check of each screen replace them.

## Out of Scope

- Any change to how calories are calculated.
- A success color for fiber or protein.
- Fiber or sugar in the macro distribution chart and its percentages.
- Added sugar as a separate value.
- Looking up fiber and sugar again when a user scans a product that we already have.
- The Android widget.

## Further Notes

- Coverage will not be complete. In a sample of 200 products, Open Food Facts had sugar for 73% and fiber for 44%. A web search for 5 products with gaps found no exact match. Retailer and manufacturer sites are not tested yet. The dry-run report gives the real number.
- Of 4,886 logs, 3,812 match their item now. The other logs can stay empty.
- The database in the backend settings must be confirmed as the correct target before the update runs.
- The widget change needs a new iOS app release.
