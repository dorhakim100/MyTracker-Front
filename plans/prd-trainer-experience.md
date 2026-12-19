# Trainer experience on mobile Workouts

## Problem Statement

On mobile, trainer work lives in a My Trainees accordion on the Workouts page: search people, send requests, and open a trainee from that cramped list. The trainee already sees a clearer trainer card. Trainers need the same kind of dedicated entry, without turning the desktop dashboard into this slice.

## Solution

Replace the accordion with the existing trainer card, adapted by role. A trainee sees their trainer. A trainer sees their own card and a My Trainees button. That button opens a full sheet with search, a Requests filter, and a paginated list. Tapping a row opens a blank full sheet for the later trainee page. Request badges handle add, pending cancel, re-request after reject, and remove after accept.

## User Stories

**Must-have**

1. As a trainee, I want my trainer card without the old header, with a My Trainer badge, so that the trainer relationship is clear on Workouts.
2. As a trainer, I want my own card with a Trainer badge and a My Trainees button, so that trainer tools start from a dedicated card instead of an accordion.
3. As a person who is both, I want both cards stacked, My Trainer above Trainer, so that both roles stay visible.
4. As a trainee with a pending request, I want Accept and Reject on the card, so that I can answer the request as today.
5. As a trainee, I want Accept to keep the card with an Accepted badge, and Reject or remove to hide the card, so that the card matches the real relationship.
6. As a trainee, I want tapping Accepted to confirm removal, so that the trainer can no longer plan my workouts, and we can connect again later.
7. As a trainer, I want My Trainees to open a full searchable list, so that I can find requests and people to add.
8. As a trainer, I want empty search to show only my requests, and search to add users with no trainer, so that the list is not a random user dump.
9. As a trainer, I want to filter All, Accepted, Pending, or Rejected, so that I can see only that request state.
10. As a trainer, I want 15 slim rows at a time with infinite scroll, so that the list stays light.
11. As a trainer, I want tapping any row to open a blank full sheet with that person’s name, so that the later trainee page has a place to land.
12. As a trainer, I want badge actions on the row: cancel pending, re-request after reject, remove after accept, so that request state can change without opening the blank page.
13. As a trainer, I want unread chat counts on My Trainees and on trainee avatars, so that new messages stay visible.
14. As a user, I want a workout empty state on this list and on other search screens, so that no-results looks the same across search.
15. As a Hebrew or English user, I want the new copy in both languages, so that the cards and sheets match the app.

**Nice-to-have**

16. As a trainer, I want search to wait until I pause typing, so that the list does not jump on every key.

## Implementation Decisions

- Reuse the existing trainer card. It can show the user’s trainer or the logged-in trainer. Drop the header on both. Trainee card uses the outlined My Trainer badge. Trainer card uses the accent Trainer badge and a black My Trainees button.
- Replace the mobile Workouts accordion with those cards. Leave the desktop trainer dashboard trainees page unchanged.
- My Trainees is a full slide sheet: search, Requests select defaulting to All and not saved, one list, workout empty state. Empty search shows only this trainer’s pending, accepted, and rejected requests. Search also returns users with no trainer. Request rows stay first. Status filters hide unrelated users.
- List API returns slim rows, 15 per page, and respects search, status, skip, and limit. Search waits 300ms after typing stops. Changing search or filter resets to the first page.
- Any row tap opens a blank full sheet titled with that person’s name. Closing it returns to the list. Add stays on no-request rows for this slice.
- One request object per trainer–trainee pair. Pending badge deletes the request with no confirm. Rejected badge confirms, then sets that same request back to pending. Accepted badge uses the same remove confirm as the trainee card. Ending an accepted link unlinks the trainer and deletes the request so a later request can be created. Either party can use that end-link update later.
- Unread badges stay on the My Trainees button and on trainee avatars. The black button keeps the favorite-color count visible.
- Empty state gains a food or workout type, a new workout image in the same tone as the food image, and reuse on search screens.
- No new UI library. Reuse existing buttons, select, list, alert dialog, slide sheet, and unread badge. New copy lives with the components that show it.

## Testing Decisions

No automated tests unless explicitly requested. Manual: trainee pending Accept and Reject, Accepted remove, trainer card and stacked dual-role cards, My Trainees search and filters, pagination, badge actions, unread badges, empty states, and Hebrew copy. Confirm the desktop dashboard trainees page is unchanged.

## Out of Scope

- Desktop trainer dashboard trainees page
- Filling the blank trainee sheet
- The later limited profile for a user with no request
- Blocking and reporting users
- Saving the Requests filter
- Showing random users when search is empty

## Further Notes

The useful moment is opening Workouts, seeing a clear trainer or trainee card, and managing requests from My Trainees without the accordion. The blank sheet is the placeholder for the later trainee workspace.

Libraries: MUI and existing CustomMui wrappers only. No new package.
