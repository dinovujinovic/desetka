# Product

<!-- impeccable:product-schema 1 -->

Confirmed by the owner: primary users, positioning, brand commitments, guest play. Everything else was read from the code on 2026-12-28 and describes current behaviour, not a commitment.

## Platform

web

## Users

Two primary audiences, equally weighted:

- **Friend groups:** play the same daily challenge and compare results through private groups, the live race and shared scores.
- **Solo daily players:** come back each day for knowledge, their own streak and personal progress.

The interface and content are in Croatian (`hr_HR`).

## Product Purpose

DESETKA is a daily quiz of knowledge and logic: ten questions, one attempt, the same set for everyone. A finished quiz feeds long-term progress, so each day's answers add to something the player keeps.

Success metrics: undecided.

## Positioning

Knowledge builds a ship. Daily answers grow a persistent space base: titles, ship parts and a galaxy of knowledge categories.

## Operating Context

- A new challenge appears at 00:00 Europe/Zagreb; an open home screen refreshes itself.
- **Daily loop:** home, ten timed questions, result with answer review, share.
- **Signed in:** profile as a ship with seven rooms (Kontrolni most, Hangar, Arhiva titula, Statistički centar, Kabina igrača, Komunikacijski centar, Navigacijski centar), Galaksija znanja, groups joined by invite code, optional live group race.
- **Misterij dana:** a separate daily mystery with five clues; requires an account.
- A shared result link shows the friend's score on the home screen.

## Capabilities and Constraints

- **Guest play must stay:** the daily quiz is playable without an account (confirmed).
- **Quiz rules (confirmed 2026-12-28):** 10 questions, 35 seconds each, at most 10 points per question, 100 maximum. A correct answer is worth 10 for the first 10 seconds, then 0.25 less per second, never below 5; wrong or late is 0. "ČISTA DESETKA" is exactly 100 points and is separate from 10/10 correct. One attempt per day. The database function `quiz()` serves questions, times, grades and scores; the browser only displays.
- **Accepted answers:** table `answer_variants` (per question, or per official answer) with kinds odgovor, kratica, naziv, prijevod, odbij; `generated_questions.strict` turns off typo tolerance.
- **Question formats:** the server grades choice, text, clues and reveal (the approved bank holds only choice). The offline fallback also has map, flags, shape, slider, order, match, sort, multi.
- **Current stack:** static HTML, CSS and plain JavaScript with no build step; Supabase for accounts, data and daily questions; D3 and TopoJSON for maps. Whether it must stay build-free is undecided.
- If the remote daily set is unavailable, a local fallback question bank is used.
- **Legal pages:** `pravila-koristenja/`, `privatnost/`, `uvjeti-koristenja/`; update them when data handling or rules change.
- **Terminology:** čista desetka, dnevni izazov, niz, titula, Hangar, Galaksija znanja, Misterij dana, utrka, grupa, dosje, trag.

## Brand Commitments

Binding (confirmed):

- The name DESETKA.
- The existing logo, including the "10" mark.
- The arcade and space theme.

The current copy addresses the player informally as "ti".

## Evidence on Hand

- `questions.js`: fallback question bank.
- `avatars/`: 20 pixel avatars.
- `ship3d.js`: pixel 3D ship model shared by the Hangar, part cards and the race. `bay3d.js`: the 3D hangar room drawn around that model on the profile deck and in the Hangar. `ship.js`: base interior. `hangar.js`, `galaxy.js`, `icons.js`: parts, planets and category icons.
- `og-image.png`: social sharing image. `index.html`: logo mark and wordmark.
- No player numbers, testimonials, press or benchmarks are in the repository. Do not invent any.

## Product Principles

1. **Every answer builds something.** Connect the daily quiz to the lasting ship, titles and galaxy.
2. **Good alone, better together.** Solo play is complete by itself; groups and races add to it.
3. **Play first, account later.** Never put sign-in in front of the daily quiz.
4. **The theme is the product's identity.** Extend the arcade and space world instead of replacing it.

## Accessibility & Inclusion

No required standard has been set. The current code respects `prefers-reduced-motion` in many places and offers settings for sound and effects.
