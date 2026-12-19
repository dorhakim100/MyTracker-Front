# Mobile trainee page, workout search, and user chat

## Problem Statement

On mobile, tapping a My Trainees row opens a blank sheet. The trainer still has no place to see a person, send or manage a request, plan that trainee’s workouts, or review their day. Past routines sit inline on Workouts. Chat is tied to a workout or exercise, so two users cannot message each other as people. Playing a workout on another date is awkward, and an empty day’s session is still written as today.

## Solution

Fill the trainee sheet. Before accept, the trainer sees a limited profile, request actions, chat, and an animated empty state. After accept, the sheet shows a compact profile, chat, Display options, the trainee’s workouts, and a view-only day of macros and meals. Mobile Workouts opens a reusable workout search page, including public workouts and copy. Any user can open a public workout owner’s profile, browse that person’s workouts, copy a routine, and chat. User-to-user chat also lives in a message center on the user page, with a plus button to search people and start a chat. Today play can put the app into trainee mode; past or future play logs the session without doing that.

## User Stories

**Must-have**

1. As a trainer, I want tapping a My Trainees row to open that person’s sheet, so that every list state has a place to land.
2. As a trainer, I want a limited profile before accept, with photo, name, email, Chat, and request actions, so that I can connect without seeing private day data.
3. As a trainer, I want Train, Pending cancel, Rejected re-request, and Accepted remove on the sheet, with the same confirms as the list, so that request state can change without going back.
4. As a trainer, I want an animated empty state on the limited sheet that retypes when the request state changes, so that the next step is clear.
5. As a trainer, I want an accepted sheet with a compact profile, Chat, and more options for Display and Remove, so that I can see who I am coaching and control the view.
6. As a trainer, I want Display toggles for workouts, daily macros, and diary, saved on the request and defaulting on, so that I can hide what I do not need.
7. As a trainer, I want the accepted sheet to show workout cards, New routine, Past routines, Statistics, play, and workout-by-date for that trainee, so that I can plan and log their training.
8. As a trainer, I want macros as the cards carousel and meals as view-only meal cards, with their own day picker, so that I can review the trainee’s day without changing it.
9. As a trainer, I want today play to set trainee mode and keep it, so that the dashboard is the trainee’s while I train them, and I leave that mode from the floating trainee card.
10. As a trainer, I want past or future play to log that trainee’s session without setting trainee mode, so that the dashboard stays about today.
11. As a user, I want to play or start an empty workout on the selected past or future date, so that I can log a session that is not today.
12. As a mobile user, I want a Workouts button that opens workout search, so that past routines are no longer an inline list.
13. As a user, I want workout search with Past only and Public search, so that I can find my routines and shared routines from others.
14. As a user, I want to copy a public workout to my routines, so that I can reuse someone else’s plan.
15. As a trainer, I want trainee-scope search to update that trainee, copy my workouts or a public workout to them, and mark my cards as My Workout, so that I can reuse plans safely.
16. As a user, I want to open a public workout owner’s profile, see their workouts with a timeframe select, copy a routine, and chat, so that search leads to the person.
17. As a user, I want to chat with another user even with no trainer request, so that messaging is not blocked on accept.
18. As a user, I want a chat icon on my user profile that opens a message center of user-to-user chats, so that I can find conversations by time, photo, name, and unread.
19. As a user, I want a plus button in that message center that searches people, so that I can start a chat with someone new.
20. As a trainer, I want my trainees at the top of that people search, so that I can message them first.
21. As a trainee, I want my trainer at the top of that people search, so that I can message them first.
22. As a user, I want tapping a searched person to open a chat draft, and the room to exist only after I send the first message, so that empty rooms are not created.
23. As a trainer or trainee, I want the trainer–trainee chat also on the trainee sheet and trainer card, so that coaching chat stays next to training.
24. As a user, I want unrelated chat unread on the User tab, and trainer–trainee, session, and exercise unread on Workouts, so that badges match where I act.
25. As a trainer, I want the floating trainee card to match the sheet profile card, without the extra stats, so that trainee mode is obvious and I can stop it.
26. As a user, I want the chat “has messages” dot to use my favorite color, so that it matches the rest of the app.
27. As a Hebrew or English user, I want the new copy in both languages, so that the sheets and search match the app.

**Nice-to-have**

28. As a user, I want reduced motion to skip the empty-state typewriter, so that the limited sheet stays readable.

## Implementation Decisions

- Mobile only. Desktop Workouts, desktop trainees, and the desktop user page stay as they are.
- Reuse the existing trainee sheet, request actions, workout cards, edit flow, statistics, session play, macros carousel cards, meal cards, chat UI, empty state, info hint, and list patterns.
- The trainee sheet has limited and accepted layouts. Accepted Display prefs live on the trainer request. The trainer is the only person who edits workouts on that sheet. Meals and macros are view-only.
- Today play sets the existing trainee-in-store mode. Past or future play writes the trainee’s session for that date and does not set that mode. Empty play must accept the selected date.
- Workout search is one reusable page. Consumers pass whose workouts to load. Past only and Public search are filters. Public search honors the owner’s public-workouts setting. Other users’ active or inactive state is hidden. Copies become active routines.
- A public workout can open the owner’s profile: limited identity, chat, and that person’s workouts with a timeframe select.
- User-to-user chat is a new room, separate from workout and exercise rooms. History stays if a trainer link ends. Blocking is later. A room is created only when the first message is sent.
- The user page is the message center for user-to-user chats. A plus button searches people by name or email, similar to trainer user search, and is available to any logged-in user. Trainers see trainees first. A user with a trainer sees that trainer first. Trainer–trainee chat is also reachable from the trainee sheet and trainer card. Unread splits as in the stories.
- Restyle the floating trainee card to share the sheet profile look. Fix the seen chat dot to follow favorite color.
- Empty state gains an optional animated text mode for the limited sheet.
- No new UI library. Reuse MUI, existing CustomMui, the current chat kit, and the typewriter already used for animated text.

## Testing Decisions

No automated tests unless explicitly requested. Manual: limited and accepted sheets, request actions, Display toggles, trainee workouts and view-only day, today vs past play, date play, workout search and copy, public profile, user-to-user chat, inbox, people search, lazy first send, unread split, floating trainee card, chat dot color, and Hebrew copy. Confirm desktop Workouts and desktop trainees are unchanged.

## Out of Scope

- Desktop trainee sheet, desktop workout search, and desktop message center
- Blocking and reporting users
- Trainer editing a trainee’s meals, macros, diary, or profile
- Saving workout-search filters
- Changing the desktop trainer dashboard trainees flow

## Further Notes

The useful moment is opening a person from My Trainees or from a public workout, seeing only what that relationship allows, and acting: request, chat, plan, copy, or review the day.

Libraries: MUI, existing CustomMui, current chat UI, existing typewriter. No new package.
