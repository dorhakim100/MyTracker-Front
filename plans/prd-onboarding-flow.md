## Problem Statement

A new user's first minutes are shaky. An installed user can briefly see the "install to home screen" page, and anyone can briefly see sign-in before the loader. After sign-up, the first goal wizard asks for a title and dates but never asks who the user is, so the suggested calories are built from fake signup defaults (born 2000, 170 cm, male, sedentary, 70 kg). The goal titles do not say this is a weight goal or a calories and macros goal, and the macros step has three buttons that sit there without explaining themselves. Settings like RPE/RIR are pushed on beginners who do not know them, and there is no way to say whether your workouts may become public later.

## Solution

The app starts on the loading screen and decides the first screen only once it knows the truth: installed or not, signed in or not, has a goal or not. A new user then goes through a short onboarding built on the existing goal wizard:

1. **Preferences** — the existing Settings page (health, theme, language, font, color, fixed menu) plus two new rows: RPE/RIR and Public workouts, each with an info icon.
2. **About you** — gender, birth date, height, current weight, activity level.
3. **Your weight goal** — lose / maintain / gain, each with an info icon explaining the approach, and the target weight on the same step.
4. **Daily calories & macros** — calculated from steps 2–3, edited by tapping the numbers.
5. **Steps goal** — only when health is connected.

Answers are kept on the device as a draft while the user goes, and sent to the server once on Finish. Leaving the app, or leaving for the Google Health connect redirect, brings the user back to the same step with their answers.

## User Stories

**Must-have**

1. As an installed user, I want the app to open on the loader, so that I never see the install page or sign-in flash by.
2. As an Android user who has not installed the app, I want the install page only if the browser is ready to install by the time loading ends, so that the screen never swaps under me; if it becomes ready later, I see a small install banner instead.
3. As a new user, I want to set my preferences first, so that language and theme are right for the rest of onboarding and I can connect health early.
4. As a new user, I want to turn RPE/RIR on or off with a short explanation, so that I only see effort tracking if I want it.
5. As a new user, I want a Public workouts switch with a short explanation, so that I can keep my workouts private when sharing arrives.
6. As a new user, I want to enter gender, birth date, height, weight, and activity, so that my calories are calculated for me and not from defaults.
7. As a new user, I want a clear "weight goal" step with an explanation for each target, so that I know what lose, maintain, and gain mean for me.
8. As a new user, I want my calories and macros shown up front and editable by tapping them, in grams or percent, so that I can accept or adjust without hunting for buttons.
9. As a new user with health connected, I want to pick a daily steps goal, so that my steps progress and streak start right.
10. As a new user, I want my answers kept if I leave mid-onboarding, so that I do not start over.
11. As a user with RPE/RIR off, I want the feature hidden everywhere, so that workouts stay simple; default values are still written behind the scenes.
12. As an existing user, I want nothing to change, so that RPE/RIR stays on for me and I never see onboarding.
13. As a user editing a goal later, I want the same clear titles and macros editing, so that both places feel the same.

**Nice-to-have**

14. As a user who leaves "maintain" selected, I want the target weight filled with my current weight and hidden, so that I skip a pointless input.

## Implementation Decisions

- **Boot decision.** The installed check runs before the first render, and the app starts in the loading state. The first screen is chosen once loading ends. On Android, the install page shows only if the install prompt is ready by then. Later it becomes a small in-app install banner, never a screen swap.
- **One wizard, two modes.** Onboarding reuses the existing goal wizard and stepper. A first-time prop adds the Preferences, About you, and Steps goal steps and removes title and dates. The goal starts today with no end date and a default title. Regular goal editing keeps its steps and gets the new titles, goal step, and macros editing.
- **Stepper keeps a fixed height, sized to the screen.** The stepper's height stays fixed for the whole flow, so nothing moves between steps. In onboarding, which is full screen with no bottom navigation, the stepper takes the full usable screen height (dynamic viewport minus safe areas) instead of today's fixed offset. When editing a goal, it fills the dialog as today. The meal editor and other uses do not change.
- **Steps adapt to the space they get.** No step targets a fixed screen size. Each step lays out its content to share the step area's height, with spacing and decorative elements (such as animations) that shrink or drop on shorter screens and breathe on taller ones. Width is fluid, so wider screens are not locked to a phone column. Content stays compact: About you uses a gender toggle, height and weight side by side, and one-line activity choices. Preferences uses a dense variant of the Settings rows. In onboarding, a step counter with a thin progress bar replaces the labelled MUI steps.
- **Fallback for very small screens.** If a step still does not fit, only the step area scrolls, with a soft fade at its bottom edge. The title and buttons stay fixed, and nothing is clipped.
- **Onboarding draft service.** One dedicated service owns the draft in IndexedDB: read, write, clear. It follows the existing IndexedDB prefs pattern. Nothing else in the app touches the draft. It is cleared after a successful Finish.
- **Save once on Finish.** The server is called only on Finish: user details, the new settings, steps goal, first weight entry, then the goal. Device settings (theme, language, font, color, health provider) still apply immediately, because they live on the device today. In onboarding, the Settings page writes server-backed rows (fixed menu, RPE/RIR, public workouts) to the draft instead of saving the user. Google Health connect is the one live call, because it is an OAuth redirect.
- **Trigger unchanged.** Onboarding shows when the user has no goal, as today. Existing users with a goal never see it.
- **About you.** Fields start empty and are required: gender (male or female, which the formula needs), birth date, height in cm, weight in kg, and activity (five choices, each with one line). The backend keeps writing its signup defaults, so other screens do not break. The weight becomes the user's first weight entry.
- **Calculation stays as today.** The same calorie formula, activity multiplier, ±500 for lose and gain, and macro adjustment. Only the inputs become real. No pace, ETA, or calorie floor.
- **Weight goal step.** Titled as a weight goal. Lose, maintain, and gain are cards, each with an info icon describing the general approach. Target weight sits on the same step. Maintain fills it with the current weight and hides the input.
- **Calories & macros step.** Clear title. No action buttons: daily calories is the main number, and tapping it opens the calories editor. Protein, carbs, and fat are tappable rows. A Grams / % switch decides whether a tap opens the grams editor or the percent editor. A "Reset to suggested" link appears after a change. The existing editors and slide dialog are reused.
- **Steps goal step.** Shown when Google Health is connected or phone health is permitted. Reuses the existing steps goal picker. Default 10,000.
- **New user settings (backend).** Two top-level user fields: `isRpeRir` (default false) and `isWorkoutsPublic` (default true). They are added to the user schema and to the three places that write new-user defaults. A one-off backend script sets `isRpeRir: true` for all existing users.
- **RPE/RIR off = hidden, not removed.** Workout, set, and instruction structures do not change. Every RPE/RIR control and display is hidden: the workout edit choice, the set pickers, the sets table column, routine cards, session stats, and reorder. Default values are still written.
- **Public workouts is stored only.** Nothing reads it in this work. Its info icon explains that future workout templates may be shared, and turning it off keeps yours private.
- **Settings rows.** The two new rows are added to the existing Settings page, using the existing switch and info icon. They appear both in onboarding and in Settings from the profile.
- **Copy.** All new copy lives in each component's own `locals/eng.json` and `locals/heb.json`.
- **Libraries.** MUI and existing app components only. No new package.

## Testing Decisions

No automated tests unless explicitly requested. Manual check:

- Installed iPhone open
- Android before and after the install prompt
- New email sign-up, and new Google sign-up through all steps
- Leaving and returning mid-onboarding, including the Google Health redirect on web
- RPE/RIR off and on across workout screens
- An existing user's RPE/RIR after the script
- Regular goal editing
- Every onboarding step at several screen sizes, from a short phone to a tall one: footer fixed, nothing clipped, fallback scroll only when space truly runs out
- The meal editor stepper unchanged

## Out of Scope

- Workout templates, sharing, or an explore page; any use of `isWorkoutsPublic`
- Changing workout, set, or instruction data structures
- Pace-based calories, ETA, calorie floors, or a new macro split
- Re-onboarding or prompting existing users for body details
- Units other than kg and cm
- Moving device-only settings (theme, language, and so on) to the server

## Further Notes

- `handleFirstGoal` today does not set `currGoal` on the client; it relies on the server response. Finish should keep relying on the full user returned by the server.
- Email signup returns the raw user document, not the aggregated user. This is fine, because the client refetches on Finish.
- Plan review added three things: trainer-added trainees start with RPE/RIR on; boot restores a not-remembered user for the session, which the web Google Health redirect needs; and the loader waits for prefs so it does not flip theme.
- A known small bug: the health `setPermitted` action and its reducer use different spellings (`permitted` vs `permited`). The steps goal step depends on phone permission, so the plan should fix this one line.
