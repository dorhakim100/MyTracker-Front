# Plan: Trainer experience on mobile Workouts

> Source PRD: `plans/prd-trainer-experience.md`

## Flow

For the developer. Read this section. Everything below is for the agent.

On mobile Workouts, a trainee sees their trainer card and a trainer sees their own card. My Trainees opens a full searchable list. Tapping a person opens a blank sheet for the later trainee page. Request badges handle cancel, re-request, and remove.

1. Workouts shows the role cards instead of the accordion. Pending Accept and Reject still work. Accept keeps the card. Reject hides it.
2. Tapping Accepted asks to remove the trainer, unlinks them, and hides the card. A later request can be sent again.
3. My Trainees opens a full list: this trainer’s requests when search is empty, plus users with no trainer while searching. Rows are slim, 15 at a time. Tapping a row opens the blank named sheet.
4. The Requests filter limits the list to All, Accepted, Pending, or Rejected. Pending cancels, Rejected can be asked again, Accepted can be removed.
5. Search screens use the shared empty state, with a workout image on workout and trainee search.

- Desktop trainer dashboard stays as it is.
- Blocking, the filled trainee page, and the later locked-profile page are out of this plan.
- The Requests filter is not saved. It starts at All each time the sheet opens.

---

## Architectural decisions

- **Routes**: no new app routes. Mobile Workouts stays the entry. Desktop `/trainer` trainees page is unchanged.
- **Cards**: reuse the existing trainer request card. It can render a trainee’s trainer request or the logged-in trainer. No header on either. Trainee card badge is **My Trainer**, outlined. Trainer card badge is **Trainer**, favorite accent fill. Trainer card action is **My Trainees**, `CustomButton` `black`, with the total unread count. If both cards show, My Trainer is above Trainer.
- **Key models**:
  - Trainer request stays one document per `trainerId` + `traineeId`. Stored status is `pending` | `approved` | `rejected`.
  - Slim list row: user `_id`, `details.fullname`, `details.imgUrl`, `email`, optional `requestId`, optional `status`. No goals, meals, weights, tokens, or other account fields.
  - A user with no trainer means `trainersIds` is missing or empty. Search may also return this trainer’s own request people, even if they already have this trainer.
- **Trainee request list**: the trainee Workouts card uses the trainee’s requests. Hide `rejected`. After Accept, keep the approved request on screen. After Reject or remove, hide the card.
- **List API**: trainer-only. Query fields: `txt`, `status` (`all` | `approved` | `pending` | `rejected`), `skip`, `limit` (default 15). Empty `txt` returns only that trainer’s requests. Non-empty `txt` also returns users with no trainer, excluding the trainer. Request rows sort first. `status` other than `all` returns only that request state and never unrelated users. Response is slim rows plus whether more pages exist.
- **Request updates**:
  - Keep trainee approve and reject.
  - Add one versatile update either party can call.
  - `pending` + trainer cancel: delete the request.
  - `rejected` + trainer re-request: set the same document back to `pending`.
  - `approved` + either party end: pull the trainer id from the trainee’s `trainersIds`, then delete the request.
  - Create still fails if a pending or approved row exists. After end-link delete, create can insert a new row. After reject, re-request reuses the rejected row and does not call create.
- **Access**: list and trainer actions require the logged-in trainer. End-link requires either party on that request. Approve and reject stay trainee-only.
- **Services / store**: extend the existing user / trainer-request HTTP services. No new Redux module. Unread still comes from the existing trainer unread summary.
- **UI**: `SlideDialog` `full` for My Trainees and the blank trainee sheet. `CustomSelect` for Requests. `CustomList` + `onLoadMore` or `BottomReachIndicator` for pages of 15. `CustomAlertDialog` for confirms. `ChatUnreadBadge` on the button and avatars. `CustomList` right-side click already `preventDefault`s when `onRightClick` is set; badge and Add must not open the row sheet.
- **Empty state**: existing empty display gains `type: 'food' | 'workout'`. Food keeps the current image. Workout uses a new image in the same illustrated tone. Search screens use the matching type.
- **Copy**: English and Hebrew live with the card, the My Trainees sheet, and the empty state. Confirm copy:
  - Remove trainer: `Are you sure you want to remove ${trainerName} as your trainer?` / `This will prevent ${trainerName} from planning your workouts`
  - Remove trainee: same confirm pattern with the trainee’s name, and that the trainer will no longer plan that trainee’s workouts
  - Re-request: `Are you sure you want to send another request? ${userName} already rejected your request`
  - Empty trainees, no search: `No trainees, search to add trainee`
- **Libraries**: MUI, `CustomButton`, `CustomSelect`, `CustomList`, `CustomAlertDialog`, `SlideDialog`, `ChatUnreadBadge`, `CustomInput`. No new package.
- **Dashboard**: leave `MyTraineeCard` on the desktop trainees page as it is.

---

## Phase 1: Role cards on Workouts

**User stories**: 1, 2, 3, 4, 5, 15

### What to build

On mobile Workouts, remove the My Trainees accordion. Keep the desktop dashboard untouched.

The trainee request card loses the Trainer / Trainer Request header. Under the trainer’s name, show the outlined **My Trainer** badge instead of the email. Pending still shows Accept and Reject. After Accept, keep the card and show Accepted. After Reject, hide the card. Do not drop an accepted request from local state the way the current success path does.

If the logged-in user is a trainer, show their own card under any My Trainer card. It uses their avatar and name, the accent **Trainer** badge, and a black **My Trainees** button. The button can be present in this phase; the sheet lands in phase 3. Unread on the button can wait until phase 3.

A rejected trainee request does not show a card. English and Hebrew copy for the new badges and button lives with the card.

### Acceptance criteria

- [ ] Mobile Workouts no longer shows the My Trainees accordion
- [ ] A trainee with a pending request sees the trainer card, My Trainer badge, Accept, and Reject, with no header
- [ ] Accept keeps the card and shows Accepted
- [ ] Reject hides the card, including after reload
- [ ] A trainer sees their own card with Trainer badge and My Trainees
- [ ] A user who is both sees My Trainer above Trainer
- [ ] Desktop trainees page still uses the old search card
- [ ] Hebrew and English show the new card copy

---

## Phase 2: Remove an accepted trainer

**User stories**: 6, 15

### What to build

Tapping the Accepted badge on the trainee card opens a confirm dialog with the remove-trainer copy. Cancel closes it. Confirm calls the versatile end-link update. On success, pull the trainer link, delete the request, hide the card, and leave the trainee unable to be planned by that trainer. The same pair can create a new request later.

The update is allowed for either party on an approved request. This phase wires the trainee card. Trainer-side remove from the list lands in phase 4, using the same update.

Approve and reject stay as they are. End-link is not reject: reject does not unlink `trainersIds`.

### Acceptance criteria

- [ ] Tapping Accepted opens the confirm with the trainer’s name
- [ ] Cancel leaves the card and the trainer link
- [ ] Confirm hides the card and removes the trainer from `trainersIds`
- [ ] After remove, that trainer can send a new request
- [ ] The trainer can no longer access that trainee as a trainer
- [ ] Hebrew and English show the confirm copy

---

## Phase 3: My Trainees list

**User stories**: 7, 8, 10, 11, 13, 15, 16

### What to build

My Trainees opens a full slide sheet titled My Trainees. Top: search, then the list. Requests select can wait until phase 4; this phase behaves as All.

Empty search loads only this trainer’s pending, approved, and rejected requests, request rows first, 15 at a time. Search waits 300ms, then loads matching request people plus users with no trainer, still request rows first. Changing search resets to the first page. Infinite scroll loads the next 15. Rows are slim: avatar, name, email.

Each request row shows today’s state on the right: Pending, Accepted, or Rejected. A no-request row shows Add, which still sends a request and then shows Pending. Add does not open the row sheet. Until phase 4, badge taps do nothing beyond the row tap.

Tapping any row opens a second full sheet titled with that person’s name. The body is blank. Closing it returns to the list.

Unread: total count on the My Trainees button, per-person count on the avatar. Empty search with no requests shows the no-trainees copy. Search with no matches shows no-results copy. Illustrated empty state can wait until phase 5.

The list API is trainer-only, slim, and paginated as in Architectural decisions. Search matches name or email.

### Acceptance criteria

- [ ] My Trainees opens a full sheet with search and the request list
- [ ] Empty search shows only this trainer’s requests, including pending and rejected
- [ ] Search returns matching request people first, then users with no trainer
- [ ] Users who already have a different trainer do not appear
- [ ] The first page is 15 slim rows, and scrolling loads the next 15
- [ ] Typing waits 300ms; clearing search returns to the request list
- [ ] Add on a no-request row sends a request and does not open the blank sheet
- [ ] Tapping a row opens a blank full sheet with that person’s name
- [ ] Closing the blank sheet returns to the list
- [ ] Unread counts show on the button and on avatars
- [ ] A non-trainer cannot call the list API

---

## Phase 4: Requests filter and badge actions

**User stories**: 9, 12, 15

### What to build

Add the Requests `CustomSelect` beside search. Label **Requests**. Options All, Accepted, Pending, Rejected. Default All. Do not save it. Changing it resets to the first page and sends `status` to the list API. Accepted / Pending / Rejected never include users with no request.

Badge taps use `onRightClick` so the row sheet does not open:

- Pending: delete the request immediately, no confirm. The row leaves the list.
- Rejected: confirm with the re-request copy. Confirm sets the same request back to pending.
- Accepted: confirm remove, using the same end-link update as phase 2, with the trainee’s name. Success removes the row.

Create is not used for re-request after reject.

### Acceptance criteria

- [ ] Requests defaults to All and is not restored from storage
- [ ] Pending filter shows only pending requests, including during search
- [ ] Accepted and Rejected filters likewise hide unrelated users
- [ ] Tapping Pending deletes the request with no dialog
- [ ] Tapping Rejected asks to send another request, then the row becomes Pending
- [ ] Tapping Accepted asks to remove the trainee, then the row leaves and the trainer link is gone
- [ ] Badge taps do not open the blank sheet
- [ ] Hebrew and English show the filter and confirm copy

---

## Phase 5: Workout empty state on search

**User stories**: 14, 15

### What to build

Extend the existing empty display with `type: 'food' | 'workout'`. Default food keeps current item-search screens. Workout uses a new image in the same illustrated tone as the food image: simple shapes, muted green ground, no text in the image.

Use workout empty on My Trainees, exercise search, change-exercise search, LiftMate progress exercise search, and similar exercise no-results. Food search stays food. My Trainees empty search with no requests uses the workout image and **No trainees, search to add trainee**. Search with no matches uses the workout image and the generic no-results copy.

Do not change dashboard trainees search in this phase.

### Acceptance criteria

- [ ] Item search empty states still use the food image
- [ ] Exercise and trainee search empty states use the workout image
- [ ] No trainees and no search shows the add-trainee copy
- [ ] Search with no matches shows generic no-results copy
- [ ] Light and dark mode both keep the empty state readable
- [ ] Hebrew and English show the empty copy
