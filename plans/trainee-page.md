# Plan: Mobile trainee page, workout search, and user chat

> Source PRD: `plans/prd-trainee-page.md`

## Flow

For the developer. Read this section. Everything below is for the agent.

On mobile, a trainer opens a person from My Trainees and lands on a real sheet: limited before accept, full coaching view after. Any user can chat from that sheet, from a public workout profile, or from the user-page inbox. Mobile Workouts opens workout search instead of an inline past list.

1. Tapping a My Trainees row opens a limited profile with request actions and an animated empty state.
2. User-to-user chat works from the sheet, trainer card, and user-page inbox. Plus searches people. The room exists only after the first send.
3. An accepted sheet shows compact stats, Chat, Display, and Remove. Display toggles save on the request.
4. The accepted sheet gets that trainee’s workout tools. Play on the selected date works. Today play keeps trainee mode. The floating trainee card is restyled.
5. The accepted sheet can show a view-only day of macros and meals, with its own day picker.
6. Mobile Workouts opens workout search. Public search, copy, and a public workout owner’s profile work for any user.

- Desktop Workouts, desktop trainees, and the desktop user page stay as they are.
- Blocking is later. Chat is not limited to an approved request.
- Workout-search filters are not saved.

---

## Architectural decisions

- **Routes**: no new app routes. Mobile Workouts, My Trainees, the trainee sheet, workout search, public profile, chat, and the user-page inbox are sheets or dialogs. Desktop `/trainer` stays unchanged.
- **Key models**:
  - Trainer request stays one document per `trainerId` + `traineeId`. Add Display prefs: `showWorkouts`, `showDailyMacros`, `showDiary`. Missing prefs mean all three on.
  - Limited person: `_id`, `details.fullname`, `details.imgUrl`, `email`, optional `requestId`, optional `status`.
  - Accepted trainee profile also needs `details.birthdate`, `details.height`, `lastWeight.kg`, `lastWeight.createdAt`.
  - Direct chat room: one room per unordered user pair. Created only on first send. Messages reuse text / image / video, edit, delete, live socket, same as workout chat.
  - Direct chat list row: other user `_id`, name, imgUrl, last message time, unread count.
  - People search row: `_id`, `details.fullname`, `details.imgUrl`, `email`. Exclude the searching user.
  - Workout search row: existing workout fields plus owner `_id`, owner name, owner imgUrl, `isMine`. Other users’ `isActive` is not shown.
- **Access**:
  - Limited sheet uses the slim list row. Do not call full `GET /user/:id` before accept.
  - Accepted trainer may load the trainee with existing own-or-trainee user access.
  - Public profile and public workouts require the owner’s `isWorkoutsPublic`. Missing counts as public.
  - People search for chat is any logged-in user. Current `GET /user` search stays trainer-only; add a chat people-search that any user can call.
  - Direct chat: either party in the pair. No trainer-request requirement.
  - Trainee day, workouts, and sessions: accepted trainer or the owner. View-only for meals and macros.
  - Workout copy writes a new active workout for the target user: self, or the trainee when the trainer is in trainee scope.
- **Services / store**:
  - Extend trainer-request HTTP for Display prefs.
  - Add direct-chat HTTP and socket events beside the existing message service. Do not overload `workoutId` rooms.
  - Unread: unrelated direct-chat unread goes to the User tab and profile chat icon. Trainer–trainee direct-chat unread stays on Workouts, My Trainees, trainee avatars, sheet Chat, and trainer card Chat. Session and exercise unread stay on Workouts. Pending request notices stay on Workouts.
  - Today trainee play calls existing `setTraineeUser`. Past or future trainee play passes the trainee id into play and does not set `traineeUser`.
  - Accepted sheet loads trainee workouts and days by trainee id. Do not write those into the trainer’s own Diary `selectedDay` or the trainer Workouts list under the sheet.
  - No new Redux module unless unread needs a User-tab count beside `workoutsUnreadCount`.
- **UI**:
  - `SlideDialog` `full` for trainee sheet, workout search, public profile, chat, inbox, and people search.
  - Reuse `TraineeStatusChip` actions, `CustomAlertDialog`, `EmptyState`, `CustomAnimatedText`, `StatsCarousel`, `MealCard` with `noEdit`, `DayController`, `WorkoutCard` / lists, `InfoHint`, `ChatUnreadBadge`, existing chat conversation UI.
  - `MealCard` and diary load must take the trainee day as input. Do not point them at the logged-in user.
  - Profile card Chat and more-options sit on the sheet card. User-page `ProfileCard` gets a chat icon next to Edit.
  - Workout search filters: search, Past only checkbox default off, Public search checkbox default off, range select when Past only is on, `InfoHint` on Public search.
- **Play / date**:
  - Card Play and Start empty use the selected day’s session.
  - Empty play API accepts `userId` and `date`. Today remains the default when date is omitted.
  - If the selected date already has a session, hide start buttons and show the session.
  - After today play, open Session as today. After past or future play, stay and show that day’s session.
- **Copy**: English and Hebrew live with the sheet, search, inbox, public profile, and chat. Limited empty states:
  - No request: `Send a request to see the full profile`
  - Pending: `Waiting for them to accept to see the full profile`
  - Rejected: `They rejected your request. Send another request to see the full profile`
- **Libraries**: MUI, existing CustomMui, current `@mui/x-chat` UI, existing `react-simple-typewriter` via `CustomAnimatedText`. No new package.
- **Dashboard**: leave desktop trainees, desktop Workouts past list, and desktop user page as they are.

---

## Phase 1: Limited trainee sheet

**User stories**: 1, 2, 3, 4, 27, 28

### What to build

Replace the blank trainee sheet with a limited profile for every non-accepted row: no request, pending, and rejected.

Show photo, name, and email. Chat can be a disabled or hidden control until phase 2. Request actions match the list:

- No request: Train, then the sheet becomes Pending
- Pending: cancel with no confirm, then the sheet becomes no-request
- Rejected: same re-request confirm, then Pending

List chips stay. Optimistic list updates stay. Closing the sheet returns to the list.

`EmptyState` gains optional `animatedText`. When true, the workout empty image stays and the text uses `CustomAnimatedText` with animation on. Opening the sheet types the line. When request state changes, clear and retype the new line. Reduced motion shows the full text. Other empty states stay unchanged unless they pass `animatedText`.

English and Hebrew copy lives with the sheet.

### Acceptance criteria

- [ ] Tapping a no-request, pending, or rejected row opens the limited profile
- [ ] Limited profile shows photo, name, and email only
- [ ] Train, cancel, and re-request work from the sheet and update the list chip
- [ ] Empty-state text types in on open and retypes after a state change
- [ ] Reduced motion shows the full empty-state text
- [ ] Accepted rows are not required to show the full coaching view yet
- [ ] Hebrew and English show the new copy

---

## Phase 2: User-to-user chat and inbox

**User stories**: 17, 18, 19, 20, 21, 22, 23, 24, 26, 27

### What to build

Add a direct chat room between two users, separate from workout and exercise rooms. Reuse the existing chat conversation UI, media, edit, delete, and live sockets.

Chat opens from:

- Limited and later accepted trainee sheet profile card
- Trainee Workouts trainer card, including pending and accepted
- Public profile in phase 6
- User-page inbox

Opening a chat with no room shows a draft. The room and first message are created only when the first message is sent. Closing without sending leaves no room.

User page, mobile only: chat icon next to Edit on the profile card. It opens the inbox: user-to-user chats only, newest first, photo, name, last message time, unread badge. Plus at the top opens people search. Search matches name or email, similar to trainer user search, 300ms debounce, any logged-in user. Sort: if the searcher is a trainer, accepted trainees first; if the searcher has a trainer, that trainer first; then the rest. Tapping a person opens the chat draft.

Unread:

- Unrelated direct chat: User tab + profile chat icon
- Trainer–trainee direct chat: Workouts tab, My Trainees, trainee avatars, sheet Chat, trainer card Chat
- Session and exercise: Workouts, as today
- Pending requests: Workouts, as today

Fix `ChatUnreadBadge` seen / has-messages dot so the ring uses favorite color. The color class is on the badge root; the seen border must follow that.

History stays if a trainer link ends. Either user can still open the room from the inbox.

### Acceptance criteria

- [ ] Two users with no request can open a draft chat and send the first message
- [ ] No room exists if the draft is closed without sending
- [ ] Inbox lists only user-to-user chats with photo, name, time, and unread
- [ ] Plus opens people search; trainer sees trainees first; trainee sees trainer first
- [ ] Trainer card and trainee sheet can open the same trainer–trainee room
- [ ] Unrelated unread badges the User tab; trainer–trainee unread badges Workouts
- [ ] Seen chat dot uses favorite color
- [ ] Workout and exercise chat still work
- [ ] Hebrew and English show the new copy

---

## Phase 3: Accepted profile and Display

**User stories**: 5, 6, 27

### What to build

When the row is accepted, the sheet loads the trainee profile. Compact card: photo, name, age with caption `DD/MM` from birthdate, height with caption `cm`, last weight kg with caption `DD/MM/YY` from `lastWeight.createdAt`. Missing value shows a dash. Captions use caption styling.

Chat stays on the card. More options: Display and Remove trainee. Remove uses the same confirm as the list, then closes the sheet.

Display opens a modal with Workout, Daily macros, and Diary toggles. Defaults on, including old requests with no saved prefs. Saving writes the request. Until phases 4 and 5, toggles can hide placeholder sections.

Accepted more-options and Display are trainer-only. Limited sheets do not show Display.

### Acceptance criteria

- [ ] Accepted row opens the compact profile with age, height, and last weight
- [ ] Missing stats show a dash
- [ ] Display toggles default on and persist on the request
- [ ] Remove from the sheet uses the existing confirm and closes the sheet
- [ ] Hebrew and English show the new copy

---

## Phase 4: Accepted workouts, date play, and trainee mode

**User stories**: 7, 9, 10, 11, 25, 27

### What to build

If Display Workout is on, the accepted sheet shows the trainee’s workout tools, fitted to the slide dialog: New routine, active workout cards with today’s card logic, Statistics, Past routines button, Exercises explorer buttons, workout-by-date, Start empty workout, day controller, and play.

Past routines on the sheet opens workout search in trainee scope. Phase 6 builds that page; until then the button can open a temporary past list only if needed. Prefer landing the real search page in phase 6 and keeping a Past routines button that opens it.

All edits write to the trainee. Pass the trainee as a prop. Do not set `traineeUser` just to open the sheet. The trainer’s own Workouts tab stays the trainer’s.

Play:

- Selected date with no session: Play and Start empty write that date
- Today trainee play: `setTraineeUser`, then existing Session path. Keep `traineeUser` after Session. Dashboard, food, profile, and Workouts follow today’s trainee mode
- Past or future trainee play: write the trainee session for that date, do not set `traineeUser`, stay and show that day’s session
- Existing session that day: hide start buttons, show the session

Restyle the floating trainee card to share the sheet profile look: photo, name, viewing line, Stop. No age, height, or weight. Stop still clears `traineeUser`.

Empty play backend accepts `date`. Mobile Workouts date play for the logged-in user also uses the selected date.

### Acceptance criteria

- [ ] Accepted sheet can add, edit, and play the trainee’s workouts
- [ ] Display Workout off hides the workouts block
- [ ] Play and Start empty work on a past or future date
- [ ] Today trainee play sets trainee mode and keeps it
- [ ] Past or future trainee play does not set trainee mode
- [ ] Floating trainee card matches the sheet card and Stop leaves trainee mode
- [ ] Trainer Workouts under the sheet still shows the trainer’s workouts
- [ ] Hebrew and English show the new copy

---

## Phase 5: View-only trainee day

**User stories**: 8, 27

### What to build

On the accepted sheet, after workouts:

- If Daily macros is on: `StatsCarousel` with the same calories, macros progress, and macros distribution cards as Dashboard, for the trainee’s selected diary day
- If Diary is on: meal cards with titles, view-only, `noEdit`, no add or clear

A `DayController` above macros and meals defaults to today and is separate from workout-by-date. Load the trainee’s day by trainee id. Do not change the trainer’s Diary `selectedDay` or meal writes. `MealCard` must not clear or add with the logged-in user id.

Calories history on the carousel stays off, or shows the trainee’s history only. It must not open the trainer’s history.

### Acceptance criteria

- [ ] Macros carousel shows the trainee’s selected day
- [ ] Meal cards show titles and logs, with no add, edit, or clear
- [ ] Diary day picker does not change workout-by-date
- [ ] Trainer Diary and Dashboard stay the trainer’s data
- [ ] Display toggles hide macros or meals
- [ ] Hebrew and English show the new copy

---

## Phase 6: Workout search, public copy, and public profile

**User stories**: 12, 13, 14, 15, 16, 27

### What to build

Mobile Workouts removes the inline past list. A Past routines button opens the generic workout search page. Desktop Workouts keeps the inline past list.

Search page:

- Search by name and muscle groups, 300ms debounce
- Past only checkbox, default off. On: inactive only, range select visible
- Public search checkbox, default off, with `InfoHint`: search workouts other users chose to share and copy to your routines
- Empty search with Past only still uses the range, including last 6
- Typing search looks through the full scoped collection, not only last 6
- Scope: logged-in user on Workouts; trainee on the trainee sheet
- Public on: include other users with public workouts. Sort trainee scope: trainee’s, then trainer’s, then everyone else. Own Workouts: mine, then everyone else
- Logged-in user’s cards get My Workout. Own past cards also get Inactive. Other users’ active or inactive is hidden
- Other users’ inactive workouts are not returned
- Public search honors `isWorkoutsPublic`

Copy:

- Own search: Copy to my routines, becomes active
- Trainee scope: trainer’s cards and public cards use Copy to trainee, becomes active for the trainee
- Trainee’s own cards keep edit / activate / delete

Tapping a public workout owner opens that person’s profile: photo, name, email, Chat, and their workouts with the same timeframe select. Active vs inactive is irrelevant. Viewer can open details and copy. No edit, play, diary, or macros. If the viewer is the accepted trainer, the trainee sheet can still be the My Trainees path; public profile is the search path.

Workout query access must allow public search without granting private workout reads.

### Acceptance criteria

- [ ] Mobile Workouts opens search from Past routines and no longer shows the inline past list
- [ ] Desktop Workouts still shows the inline past list
- [ ] Past only and Public search filter as specified
- [ ] Public copy to my routines creates an active workout
- [ ] Trainee-scope copy to trainee creates an active trainee workout
- [ ] Public workout owner profile shows workouts, timeframe, copy, and Chat
- [ ] Other users’ Inactive badges do not appear
- [ ] Private workouts stay hidden when public workouts are off
- [ ] Hebrew and English show the new copy

