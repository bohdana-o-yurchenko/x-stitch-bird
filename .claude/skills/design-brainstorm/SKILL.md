---
name: design-brainstorm
description: Brainstorm a design before polishing it — five rough concepts with different compositions, side by side on the canvas page the user linked, then stop and wait for their choice; only the chosen one is refined. Use when the user asks for ideas, options, concepts, variants or a brainstorm for a screen, part, illustration, logo or animation, or types /design-brainstorm. Not for building an approved design or a small fix to one.
argument-hint: "<what to design> <link to the canvas page>"
---

# Design brainstorm

Request: $ARGUMENTS

Two turns at least: **draw five and stop**, then **refine the one chosen**. Never both in one turn.

## 0. What is needed

- **What** to design and **the link** to the canvas page. One is missing and the conversation doesn't have it: ask, and wait.
  Never pick a page yourself, never publish to a new artifact or to "Open choices" instead.
- Read only what bears on this design: its boards today (`docs/redesign-boards.md` says where each picture is), the matching
  part of `docs/redesign-style.md`, and what the user already rejected (memory, the notes on that page, its comments).
- For a screen or a part, also its `*View.tsx` and texts: the concepts show only what the app really has. A new element or
  feature is not a concept; if an idea needs one, say so in its label.

## 1. Five concepts that differ in composition

First write one sentence for each, before drawing. The five must differ in **what leads, how the space is divided, what
the shape or the story is, how one moves through it**. Colour, corners, spacing, a different icon or a mirrored layout
are details: two concepts that differ only in those are one concept, replace one.

- One is the plain one: the least that works, no decoration.
- One is a real risk: not a stronger version of another.
- None repeats a direction already rejected; when it comes close, its label says what is different now.

## 2. Draw them rough

- Equal effort and the same size, content and theme for all five, so only the idea is compared. Real words and data, no lorem ipsum.
- Rough = the composition reads at once, and nothing more: no hover or empty states, no second theme, no phone version, no motion polish.
  Rough is not broken: no overlaps, no cut-off text.
- For an animation, each concept is a simple live loop that opens **and** closes.
- For a picture or a logo, also show each one small, at the size it is used: it must be understood by its silhouette.

## 3. Put them on the canvas

- One new board, `Idea-<name>.dc.html`, titled `To choose · <what>`, on the linked page: the five in a row, numbered **1–5**, each with its one
  sentence under it. (One file for all five: the canvas is near its limit of 512 files.) Today's version, if there is one, stands first, marked "Today".
- It takes a free place on the page, beside what it is about. It never covers, moves or changes another board.
- Work in a copy in the scratchpad. Look at a render of the board yourself before publishing and fix what is broken.
- Read the live `canvas.json` right before sending and add only this board to it; publish as a patch with the live version as the base.
  Then copy the board and `canvas.json` back to `docs/redesign-canvas/`.

## 4. Stop

Reply with the link to the board and the five sentences, numbered. If one is clearly the best, say which and why in one line. Then end the turn:
no refining, no app code, no change to `DESIGN.md` or the approved boards until the user chooses.

## 5. After the answer

- **One is chosen**: refine only that one, on the same page, with the user's remarks. Now come the states, light and dark, the phone, the longest
  Ukrainian texts, the motion. The other four stay as they are.
- **A mix** ("2 with the header of 4"): draw that one mix, not new variants of it.
- **None**: ask what is wrong with them if the user didn't say. Then five new ones in other directions, on the same page as `Idea-<name>-2`; not the
  old ones adjusted.
- Record the choice, and why the others were refused, in memory: the next round must not repeat them.
- Building it in the app, or moving it to the approved boards, is a separate request.
