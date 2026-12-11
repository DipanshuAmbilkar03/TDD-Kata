# Prompt notes

These are the prompts that shaped the build. I kept them short and used them as
checklists rather than instructions to paste code in wholesale. The app was
still reviewed, tested, and adjusted by hand.

## 01 — Slice the brief into TDD work

> Read the assessment brief and turn it into thin vertical slices I can drive
> test-first. Call out the rules that need a database constraint or transaction,
> not just a controller check: unique event codes, seat counts, past events,
> double cancellation, and price snapshots. Suggest the order of the first
> failing tests.

## 02 — Security pass on sessions and bookings

> Review this Express + PostgreSQL design for auth and booking races. I'm using
> a short-lived JWT access token in memory and an opaque refresh token in an
> httpOnly cookie. Walk through rotation, reuse, logout, and CSRF. Then check
> the booking SQL for oversell and double-cancel paths under concurrent
> requests. Point out anything I should test before calling it done.

## 03 — Design direction, not a template

> I want an editorial ticket-stub feel: cream paper, ink, one vermilion accent,
> a serif display face, and mono details. Avoid generic SaaS cards and the usual
> purple gradient. Give me three layout directions for the events dashboard and
> the booking dialog, including what to leave out so it feels calm rather than
> busy. Mobile should keep the same voice.
