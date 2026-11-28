# Plan: Onboarding flow

> Source PRD: [prd-onboarding-flow.md](./prd-onboarding-flow.md)

## Flow

A new user lands on the loader, then a short onboarding that ends in one saved goal. An installed user never sees the install page flash by. Existing users are unchanged, except goal editing gets the clearer steps and RPE/RIR stays on for them.

1. The app opens on the loader, in the user's theme, and picks the install page, sign-in, or the app only after it knows. A reload keeps a user signed in for the session, even without "remember me".
2. The goal wizard explains the weight goal and the calories, and macros are edited by tapping them.
3. Settings can turn RPE/RIR off and keep workouts private, and RPE/RIR disappears from the app when it is off.
4. A new user sets preferences and body details, can leave and come back, and everything is saved once at the end.
5. A user who connected health picks a steps goal before that save.

- A late Android install prompt becomes a small banner, never a screen swap.
- Onboarding order: preferences, about you, weight goal, calories and macros, then steps goal when health is connected.
- Title and dates are not part of onboarding. They stay when editing a goal later.
- Trainees added by a trainer start with RPE/RIR on, because their programs may already use it.

---

## Architectural decisions

- **Routes**: unchanged. The app still picks the screen from state, not the URL.
- **Boot**: the installed check is synchronous and runs before the first paint. Loading starts as true, so the loader is the first screen. The install page is chosen only when loading ends.
- **Wizard**: one goal wizard, two modes. A first-time mode adds Preferences, About you, and Steps goal, and drops title and dates. Regular editing keeps title and dates, and shares the weight-goal step and the macros editing.
- **Stepper**: height stays fixed for a flow. Onboarding opts into a full-screen layout and a compact progress indicator. The meal editor and the default stepper do not change.
- **User fields**: `isRpeRir` and `isWorkoutsPublic`, top-level booleans on the user. Declare both in the schema without a schema `default`. Mongoose applies schema defaults when it hydrates an old document, so a `default: false` would read an existing user as off before the script runs. Each create site writes the value explicitly instead. On read, the user normalization fills a missing `isRpeRir` with true and a missing `isWorkoutsPublic` with true, so the client always gets booleans.
- **Create sites**: three. Email signup, Google create, and trainer-added trainee. New self-signup users get `isRpeRir: false, isWorkoutsPublic: true`. Trainer-added trainees get `isRpeRir: true`, because their trainer's programs may already carry RPE/RIR targets.
- **Session restore**: boot restores the remembered user, or else the logged-in user of this browser session. Web onboarding depends on this, because the Google Health connect is a full-page redirect.
- **Draft**: one IndexedDB record per user, owned by one service. Only the onboarding wizard calls it. Device settings (theme, language, font, color, health provider) are not in the draft. They already save on this device immediately.
- **Save**: the server is called on Finish only, except Google Health connect, which stays a live redirect. Finish writes the user, the first weight, then the goal, refetches the user, and clears the draft.
- **Calculation**: the existing Mifflin–St Jeor formula, activity multiplier, and ±500 for lose and gain. Onboarding feeds it the About you answers, not the signup defaults.
- **RPE/RIR off**: hide every control and display. Keep writing the current default values. Do not change workout, set, or instruction shapes.
- **Public workouts**: stored and explained only. Nothing reads it.
- **RPE/RIR flag access**: one selector or small hook reads the signed-in user's `isRpeRir`. Every hidden spot uses it. No component reads the field directly.
- **Copy**: new and changed strings go in the component's own `locals/eng.json` and `locals/heb.json`. Do not add to the central locale files. Existing central `goal.*` keys may stay where they are; do not migrate them as a drive-by. The default goal title is a localized string, not the hardcoded `'My Goal'`.
- **Conventions**: new exported feature components use `withSuspense`. Dark mode in new SCSS uses `html.dark-mode &`, not the `dark-mode` class pattern some existing goal-wizard markup still uses. Colors come only from theme tokens.
- **Motion**: keep the existing step slide. The progress bar animates its width. The install banner slides up once. Reset fades in and out. Nothing loops.
- **Libraries**: MUI and existing components only. No new package. No automated tests.

---

## Phase 1: First screen decision

**User stories**: 1, 2

### What to build

The first painted screen is the loader. After the boot request finishes, the app shows one of: the install page, sign-in, onboarding, or the app.

Installed detection uses the same two checks as today (`display-mode: standalone`, and `navigator.standalone` on iOS). Compute that result as the initial state, not inside an effect, so an installed phone never renders the install page. Keep the effect only for later `display-mode` changes, `beforeinstallprompt`, and `appinstalled`.

Loading starts as true. The loader wins over the install page. Today the install page is checked first, which is the flash. Flip that order.

Boot ends loading only after both prefs and the user are resolved. Today prefs load from IndexedDB in a separate effect, so the loader can paint in the default dark theme and then flip to the user's light theme. Until prefs resolve (a few milliseconds), render nothing on a page background that follows `prefers-color-scheme`, then render the loader in the user's theme.

When there is no user at all, boot must still end loading. The existing `finally` already does this; keep it. Every route into the app must pass through boot. That includes the Google callback page, which navigates into the app.

**Session restore.** Today boot only restores a remembered user. A user who unticked "remember me" is still logged in for the tab, but loses the store after a full-page reload, such as the web Google Health redirect. When no remembered id exists, boot falls back to this tab's logged-in user and refetches them with the existing session cookie. If that fails, show sign-in. "Not remembered" still means signed out after the tab closes, because that user lives only for this session.

Install page rules once loading has ended:

- Desktop: never.
- Native app: never, as today.
- iOS, not installed: the existing install guide. iOS has no install event, so this is decided immediately.
- Android, not installed: the install page only when `beforeinstallprompt` was captured before loading ended. If it fires later, do not swap the screen. Show a small banner inside the app instead, with the existing install action. Dismissing the banner lasts for the session. The next cold start may show it again if the prompt is available.

The banner is one row: short label, install action, dismiss. It sits above the bottom navigation and does not cover it. It uses the existing button and the app's theme, in both color modes.

### Acceptance criteria

- [ ] An installed phone never paints the install page or sign-in before the loader.
- [ ] The loader paints in the user's saved theme, without a dark-to-light flip.
- [ ] A signed-out user reaches sign-in after the loader, not a stuck loader.
- [ ] A not-remembered user who reloads the tab is still signed in.
- [ ] Android does not switch to the install page after the app is already showing.
- [ ] A late Android prompt shows a dismissible banner that can still install.
- [ ] iOS not installed still gets the install guide after the loader.
- [ ] Desktop and the native app never show the install page.

---

## Phase 2: Goal step and macros editing

**User stories**: 7, 8, 13, 14

### What to build

This phase changes the shared goal wizard. Both first-time and later editing get it. Do not add the new onboarding steps yet.

**Weight goal step.** Replace the separate target step and weight step with one step titled as a weight goal. Three cards: lose, maintain, gain. Each card has the existing info icon. The explanation is the general approach, not a formula: lose is a steady deficit, maintain holds weight, gain is a steady surplus. The existing ±500 calorie adjustment stays, applied the same way it is today (carbs absorb the difference).

Target weight sits on this step. Maintain fills it with the current weight and hides the input. Current weight is the user's latest weight entry. If there is no weight entry yet (later editing, or this phase before About you exists), show the input for maintain too and do not block. Lose requires a target below the current weight. Gain requires a target above it. Next stays disabled until the choice and the target are valid.

**Calories and macros step.** Title says this is the daily calories and macros goal. Remove the three action buttons.

- The calorie number is the main figure. Tapping it opens the existing calories editor in the existing slide dialog.
- Protein, carbs, and fat are rows. A Grams / % switch decides which editor a row tap opens: the existing grams editor, or the existing percent editor.
- After the user changes anything, show a "Reset to suggested" text button. It restores the suggestion from the current formula. Hide it when the values match the suggestion.
- The donut can stay, but it must not be a third competing action. Tapping the number or a row is the only way in.

**Stepper, opt-in for this wizard only.** Add a fill layout the goal wizard turns on. The meal editor must not be affected, including its own stepper overrides.

- The wizard's height is fixed for the whole flow. Title stays on top, footer stays at the bottom, and the step area is the space between. Nothing moves when the step changes.
- In the full-screen first-goal screen, that height is the usable screen (`100dvh` minus safe areas), not a hardcoded offset.
- In the goal-edit dialog, the wizard fills the dialog, as the dialog already constrains it.
- Each step lays out into the step area it is given. Spacing and decorative pieces (the title-step animation, the donut) shrink when the area is short and spread when it is tall. Width is fluid.
- The labelled step dots stay in this phase. Compact progress is onboarding-only and lands in phase 4.
- If a step does not fit, only the step area scrolls. A soft fade on its bottom edge shows that it scrolls. The title and the buttons stay put. Nothing is clipped.

The goal still starts with today's defaults in this phase (title, start today, optional end date on the dates step). Calculation still reads the stored user until phase 4 passes the About you answers in.

### Acceptance criteria

- [ ] First-time and later editing both show one weight-goal step with three explained cards and the target weight.
- [ ] Maintain hides the target and uses the current weight when a weight entry exists.
- [ ] Lose and gain cannot continue with a target on the wrong side of the current weight.
- [ ] Macros have no action buttons. Tapping calories, or a macro row, opens the existing editor. Grams / % switches which editor the row opens.
- [ ] Reset appears only after a change and restores the suggestion.
- [ ] The footer does not move between steps. A short screen scrolls only the step area, with a fade.
- [ ] The meal editor stepper looks and behaves as before.

---

## Phase 3: RPE/RIR and public workouts

**User stories**: 4, 5, 11, 12

### What to build

**Backend.** Add `isRpeRir` and `isWorkoutsPublic` to the user interface and schema as booleans with no schema default (see Architectural decisions). Write them explicitly at all three create sites:

- Email signup: `isRpeRir: false`, `isWorkoutsPublic: true`.
- Google create: `isRpeRir: false`, `isWorkoutsPublic: true`.
- Trainer-added trainee: `isRpeRir: true`, `isWorkoutsPublic: true`.

When signup claims an existing trainer-created account, keep that account's values.

On read, fill a missing `isRpeRir` with true and a missing `isWorkoutsPublic` with true, in the same user normalization that already fills `dailyStepsGoal`. Email signup returns the raw document, so its response already has the explicit values.

`PUT user` already allows unknown fields through the denylist. Add a boolean check next to the steps-goal check: a non-boolean value is a 400. Accept only real booleans.

**Migration.** A one-off script in the backend `scripts` folder, with a package script next to the existing item-catalog one. It sets `isRpeRir: true` only where the field is missing, and logs how many users it matched and changed. It does not touch `isWorkoutsPublic`. It is safe to run twice. Run it right after the backend deploy. The read fill covers the gap until then.

**Settings rows.** On the existing Settings page, under the current rows, add:

- RPE/RIR switch, default off for a new user. Info icon explains that it shows effort per set (RPE or reps in reserve), and turning it off hides that everywhere.
- Public workouts switch, default on. Info icon explains that workout templates may be shared with other users later, and turning it off keeps yours private.

Both save through the existing user update, on the person the page was opened for, the same way fixed menu does. They appear in profile Settings immediately, before onboarding reuses the page.

**Hide, don't delete.** When `isRpeRir` is false, remove the RPE/RIR choice and every place those values are shown. Today that is: the workout-details toggle, the edit-workout and name-exercises steps, the exercise editor pickers, the exercise details, the exercise card, the sets table column, reorder, routine cards, the live workout session, and session stats. Start from a search for `rpe` and `rir` in the UI, and cover every hit that renders something.

Keep writing today's default RPE/RIR values in the set and instruction builders. Do not change stored documents. Any layout that loses a column or picker must close the gap, with no empty cell or blank slot.

Whose flag: the signed-in user's. A trainer working on a trainee's workout sees RPE/RIR according to the trainer's own flag. A trainee with the flag off does not see the trainer's RPE/RIR targets. That is the trainee's choice, and the data stays.

### Acceptance criteria

- [ ] A new email user and a new Google user are stored with `isRpeRir: false` and `isWorkoutsPublic: true`. A trainer-added trainee is stored with `isRpeRir: true`.
- [ ] An existing user reads as `isRpeRir: true` before and after the script.
- [ ] The script sets `isRpeRir: true` on users missing the field and does nothing the second time.
- [ ] Settings shows both rows with an info icon, and each saves on the user.
- [ ] With RPE/RIR off, no workout screen shows the control or the values, and a saved set still has the default value.
- [ ] With RPE/RIR on, those screens match today.
- [ ] Nothing in the app reads `isWorkoutsPublic`.

---

## Phase 4: Onboarding with About you

**User stories**: 3, 6, 10

### What to build

First-time mode on the goal wizard. The app already opens it when the user has no goal. Existing users with a goal never see it.

**Steps, in order:** Preferences, About you, weight goal, calories and macros. Title and dates are not shown. The goal is saved with a default title, start today, and no end date.

**Progress.** In this mode the labelled dots are replaced by a step counter and a thin bar ("2 of 4"). The footer height stays the same on every step.

**Preferences.** Reuse Settings. Pass a draft mode. In that mode the three server-backed rows (fixed menu, RPE/RIR, public workouts) write to the draft instead of calling the user update. Theme, language, font, color, and health provider keep saving on the device immediately, because they already do. Google Health connect stays the live redirect. The rows use a denser layout so this step shares the step area: less vertical padding, same controls, no second design.

Defaults when the draft has no prefs yet: fixed menu off, RPE/RIR off, public workouts on.

**About you.** Fields start empty. All are required. Next stays disabled until they are valid.

- Gender: male or female, as a two-option toggle. The formula has no other value.
- Birth date: the existing date field. Age must be between 13 and 100.
- Height (cm) and weight (kg): side by side. Height 120–230. Weight 30–250.
- Activity: five choices, one line each, matching the factors already in the formula. Sedentary (little or no exercise), light (1–3 times a week), moderate (4–5 times a week), daily (every day), very intense (hard training or a physical job). Do not offer the internal `bmr` level.

The layout shares the step area. On a short area the list tightens. On a tall area it spreads. It does not lock to a phone width.

**Calories follow About you.** Once About you is valid, the suggestion uses those answers: the existing formula, that activity, and ±500 from the weight-goal choice. Do not read the signup defaults for this. If the user goes back and changes body or goal, recompute the suggestion. If they already edited macros, keep their edits and let Reset pull the new suggestion. A dirty flag on the draft tracks that.

Maintain uses the About you weight as the current weight, so the target is hidden and filled.

**Draft service.** One service, the only code that touches this store. Register the store the same way the other IndexedDB stores are registered. Record id is the user id.

Shape:

- `stage`: the step to reopen
- `prefs`: `isFixedMenu`, `isRpeRir`, `isWorkoutsPublic`
- `body`: gender, birthdate (ms), height (cm), weightKg, activity
- `goal`: the wizard goal, including whether macros were hand-edited
- `dailyStepsGoal`: optional, used in phase 5
- `savedGoalId`: set after the goal is created, so a retry does not create a second goal

Write on step change and debounce while a field changes. Read when the wizard opens. Clear only after Finish succeeds.

Leaving mid-flow, killing the app, or returning from the Google Health redirect reopens the same step with the same answers. After the redirect, phase 1's session restore brings the user back. They still have no goal, so the wizard mounts again and reads the draft. A different user id has its own record. If the draft cannot be read (for example, private mode without IndexedDB), the wizard starts fresh and still works; only resume is lost.

**Finish.** One action on the last step.

1. Update the user: `details` (birthdate, height, gender, activity), `isFixedMenu`, `isRpeRir`, `isWorkoutsPublic`. Do not send the signup defaults back for fields the user filled.
2. Save the first weight entry with the About you weight. One entry for today is enough. The weight API already keeps one entry per day.
3. Save the goal. If `savedGoalId` is already set, update that goal instead of creating another.
4. Refetch the aggregated user and store it. The wizard closes because the user now has a goal. Do not rely on the raw signup document. The current first-goal action sends `goals` in the user update; the backend ignores that field, so drop it.
5. Clear the draft.

If a step fails, keep the draft, show the existing error toast, and stay on the last step. A retry continues from the failed step and reuses `savedGoalId`.

Device settings are already saved and are not part of this request.

### Acceptance criteria

- [ ] A user with no goal sees Preferences, About you, weight goal, calories and macros, and never title or dates.
- [ ] A user with a goal never sees this flow.
- [ ] About you starts empty, and Next waits for all five valid fields.
- [ ] The suggestion changes with the body answers and the lose / maintain / gain choice, using the existing formula.
- [ ] Leaving and returning restores the step and the answers, including after the Google Health redirect.
- [ ] Finish writes the user, one weight, and one goal, then the wizard closes.
- [ ] A failed Finish can be retried without a second goal.
- [ ] In draft mode, Settings does not call the user update for fixed menu, RPE/RIR, or public workouts.
- [ ] The footer stays put across steps on a short screen and a tall one. Only the step area scrolls, and only when it must.

---

## Phase 5: Steps goal

**User stories**: 9

### What to build

Add a steps step after calories and macros, only in first-time mode, and only when health is connected: Google Health is connected, or phone health permission is granted.

Fix the permission flag first. The action sends `permitted` and the reducer reads `permited`, so phone permission never sticks. Make both the spelling the action already uses. After that, the phone check is trustworthy.

The step reuses the existing steps picker (the same control as the steps goal card): default 10,000, step 500, the same min and max. The value lives on the draft as `dailyStepsGoal` and is sent inside `details` on Finish.

If the user connects health on the Preferences step, the steps step appears and the counter updates. If they disconnect before Finish, the step drops out. If they were standing on it, move them back to calories and macros. A draft value is kept either way, and Finish sends it only when the step was shown.

The progress counter includes this step, so the total is 5 when it is visible and 4 when it is not.

### Acceptance criteria

- [ ] With Google Health connected, or phone health allowed, the steps step appears and its value is saved on the user at Finish.
- [ ] With neither connected, the step is absent and Finish does not change the steps goal.
- [ ] Connecting or disconnecting on the Preferences step adds or removes the step without leaving the wizard.
- [ ] Phone health permission is actually stored, so the step shows after the user allows it.
- [ ] The default is 10,000, and the picker rejects values outside the existing min and max.
