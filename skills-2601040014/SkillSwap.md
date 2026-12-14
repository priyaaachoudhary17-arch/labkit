## SkillSwap

Peer Skill Exchange & Time-Credit Platform

Build and deploy a web app where students teach what they know, learn what they need, and pay each other in time credits instead of money.

Submit the live deployed link for this problem statement, and clearly display your roll number on the landing page of your app.

## The challenge at a glance

- 3 hours to build, deploy and submit (individual, medium level).

- 5 required modules: Skill Marketplace, Credit Wallet, Session Booking, My Sessions, Mentor Desk.

- 10 credits given to every new member.

- 3 active bookings maximum per learner at any time.

- 2-hour rule for cancellation refunds: full refund before it, 50% after it.

- 100 total marks.

Working features and correct handling of invalid actions matter more than appearance. Data must remain after the page is refreshed.

## 1. The Problem

Every student is good at something: a language, a programming tool, a musical instrument, a design app, a tricky subject. Every student also wants to learn something new. Yet paid tutoring is expensive, and informal help depends on who you happen to know.

A peer exchange could solve this if it were fair. Someone who teaches for an hour should earn the right to learn for an hour. That only works when credits are tracked correctly, bookings never clash, and cancellations are handled honestly for both sides.

Imagine a platform where members list skills they can teach, book sessions with each other, and spend and earn time credits, with every credit accounted for.

## 2. Your Mission

Build a responsive web application called SkillSwap that can:

- Show a marketplace of skill offers with search, filters and sorting.

- Give each member a credit wallet with a complete transaction history.


- Let members book sessions in available time slots, with strict validation.

- Let members track, cancel and review their sessions.

- Let mentors create offers and mark sessions as completed so credits move.

- Keep all data after a page refresh.

- Be deployed on a public link that opens without any sign-in.

You may use any AI tool and any technology stack. A backend is optional, and browser local storage is enough.

## 3. Build Challenge

This section is part of the assessment itself. All participants must build these five modules. No login is required: let the user switch between a few pre-made demo members (for example from a dropdown) so that both sides of a session can be tested.

## A. Skill Marketplace

- Show at least 12 skill offers with title, mentor name, category, level (Beginner, Intermediate or Advanced), duration (30 or 60 minutes), credit cost, average rating and number of open slots.

- Provide search by title or mentor, filters for category and level, and sorting by credit cost or rating.

- Offers with no open slots must show Fully Booked and cannot be booked.

- A member must not be able to book their own offer.

## B. Credit Wallet

- Every new member starts with 10 credits.

- Show the current balance and a ledger of every transaction: booking, refund, earning, with date, amount and the session it relates to.

- The balance must always equal the starting credits plus the sum of the ledger entries.

- Credit cost per session is between 1 and 5 credits.

## C. Session booking

- Each offer has several time slots over the next 7 days. Each slot takes one learner only.

- Booking deducts the credits immediately and records a ledger entry.

- Block a booking if:

- the learner does not have enough credits,


- the slot is already taken or is in the past,

- the learner already has 3 active bookings,

- the learner already has another session that overlaps the same time,

- the learner is trying to book their own offer.

- Show a confirmation with a unique booking ID.

## D. My sessions

- List the learner's sessions with booking ID, skill, mentor, time, credits and status.

- Status moves from Booked to Completed, or from Booked to Cancelled.

- Cancelling is allowed only while the status is Booked:

- at least 2 hours before the session start: full refund,

- less than 2 hours before: 50% refund, rounded down.

- Cancelling frees the slot and records a refund in the ledger.

- After a session is Completed, the learner can leave one rating from 1 to 5. The offer's average rating updates.

## E. Mentor desk

- A mentor can create an offer with title, category, level, duration, credit cost and at least one time slot. Reject empty or invalid entries.

- A mentor sees the bookings made on their offers, sorted by start time.

- A mentor can mark a Booked session as Completed only after its start time. On completion, the credits are added to the mentor's wallet with a ledger entry.

- A mentor cannot mark a Cancelled session as Completed.

## Evaluation checkpoints

A complete solution should demonstrate that:

- Search, both filters and sorting work together, and fully booked offers cannot be booked.

- Every wallet balance matches its ledger, after every booking, cancellation and completion.

- Each of the five booking blocks is enforced with a clear message.

- The cancellation refund follows the 2-hour rule, including rounding down.

- A cancelled slot becomes available again.

- Credits reach the mentor only when a session is completed, not when it is booked.

- A learner can rate a completed session only once, and the average rating updates.


- Everything survives a page refresh.

## Suggested self-test scenarios

| Scenario | Expected behaviour |
| --- | --- |
| Book a 3-credit session with 10 credits | Balance becomes 7; ledger shows a booking |
|   | entry. |
| Book a 5-credit session with 4 credits | Blocked: not enough credits. |
| Book your own offer | Blocked with a clear message. |
| Book a slot already taken by someone else | Blocked: slot unavailable. |
| Hold 3 active bookings and try a fourth | Blocked: booking limit reached. |
| Book two sessions at overlapping times | Second booking is blocked. |
| Cancel 5 hours before start (cost 3) | Full refund of 3 credits; slot reopens. |
| Cancel 1 hour before start (cost 3) | Refund of 1 credit (50% rounded down). |
| Try to cancel a Completed session | Not allowed. |
| Mentor marks a session Completed before it | Not allowed. |
| starts |   |
| Mentor marks a session Completed after it | Mentor wallet increases; ledger entry |
| starts | added. |
| Rate a completed session twice | Second rating is blocked. |
| Create an offer with no time slot | Rejected with an error. |
| Refresh the page | Balances, bookings, ratings and offers |
|   | remain. |

## 4. Design Expectations

- Clean and consistent interface that works on mobile and desktop.

- Simple navigation between Marketplace, Wallet, My Sessions and Mentor Desk.

- A clear way to switch between demo members.

- Clear success and error messages, and helpful empty states.


## 5. Required Application Flow

## Step 1: Pick a member

The user selects one of the demo members. The wallet, sessions and mentor desk all belong to that member.

## Step 2: Browse the marketplace

The member searches, filters and sorts offers, and chooses one with open slots.

## Step 3: Book a slot

The member picks a slot. If every check passes, credits are deducted, a booking ID is shown and a ledger entry is recorded. If any check fails, a clear message explains why.

## Step 4: Manage the session

The member views the session in My Sessions. They may cancel while it is Booked, and the refund follows the 2-hour rule.

## Step 5: Teach and complete

The mentor, using the Mentor Desk, sees the booking and marks it Completed after its start time. Credits move to the mentor's wallet.

## Step 6: Review

The learner rates the completed session once, and the offer's average rating updates.

## Rules applicable throughout

- Credit integrity: credits are never created or lost. Every change appears in the ledger.

- Persistence: data must remain after the page is refreshed.

- Validation: invalid actions must be rejected with clear error messages.

- Time: use the real current time for past, future and 2-hour checks.

## 6. Core Requirements

## MUST-HAVE: Required

- 1. Marketplace: at least 12 offers with all details, search, two filters, sorting, Fully Booked handling and no self-booking.


- 2. Credit wallet: 10 starting credits, live balance and a complete ledger that always reconciles.

- 3. Session booking: all five booking blocks, immediate credit deduction, unique booking ID and one learner per slot.

- 4. My sessions: status handling, cancellation with the 2-hour refund rule, slot release and one rating per completed session.

- 5. Mentor desk: create valid offers, view bookings, complete sessions only after start time, and credit the mentor on completion.

- 6. Data persistence: data survives a page refresh.

- 7. Responsive design: clean, consistent interface on mobile and desktop with simple navigation.

- 8. Clear messages: success, error and empty-state messages.

- 9. Public deployment: a working public link that opens without sign-in.

## SHOULD-HAVE: Strong Differentiators

- Correct handling of every invalid action, not just the happy path.

- Consistent state across all views when switching between members.

- A reset-demo control that restores the starting data.

- Readable text, good contrast and labelled form fields.

## OPTIONAL ENHANCEMENTS

Attempt these only after the required features work. They are used to separate students with equal scores.

- A recommendation feature that suggests offers based on categories a member has booked before.

- A calendar view of upcoming sessions.

- An exportable ledger as CSV.

- A leaderboard of top mentors by completed sessions.

- Dark mode.

## 7. Constraints and Rules

- Individual work: do not copy another student's project.

- Time limit: submit a working public link within the 3 hours.

- AI tools allowed: ChatGPT, Claude, Gemini, Lovable, Bolt.new, Cursor, GitHub Copilot or any other AI tool.


- Stack: any technology stack is allowed. A backend is optional, and browser local storage is enough.

- Sample data only: use fictional members and offers. Do not use real personal data.

- Understanding: be ready to demonstrate the app and explain your logic and design choices.

## 8. Technology Guidance

You are free to choose your technology stack. No particular framework or AI tool is mandatory.

- Frontend: plain HTML, CSS and JavaScript, React or similar.

- Data: browser local storage is enough; a backend is optional.

- Hosting: Vercel, Netlify, GitHub Pages or any similar platform.

Tip: keep the booking, cancellation and completion rules in one place in your code, so the wallet and ledger can never disagree.

## 9. Evaluation Areas

Your submission will be marked out of 100:

| Area | Marks |
| --- | --- |
| Marketplace, search, filters and sorting 15 |   |
| Credit wallet and ledger accuracy | 15 |
| Session booking and validation | 20 |
| My sessions, cancellation and ratings | 15 |
| Mentor desk | 10 |
| Design and responsiveness | 10 |
| Deployment and submission | 5 |
| Demo and explanation | 10 |
| Total | 100 |

Working features and correct handling of invalid actions matter more than appearance.


## Demonstration scenarios

## Expect to show:

- A successful booking with the balance and ledger updating.

- Each type of blocked booking.

- A full-refund cancellation and a 50% refund cancellation.

- A mentor completing a session and earning credits.

- A rating being added once.

- A page refresh with all data intact.

## 10. Deliverables and Submission

Submit the following within the 3 hours:

- 1. Live link: a public link that opens without any sign-in. Check it in a private or incognito window.

- 2. Source code: a GitHub repository or ZIP file.

- 3. Short note: completed features, AI tools used and known issues.

- 4. Final self-check: verify the live link, then run through the self-test scenarios before time ends.

Deploy on Vercel, Netlify, GitHub Pages or any similar platform.

Teach one hour. Learn one hour. Keep every credit honest.
