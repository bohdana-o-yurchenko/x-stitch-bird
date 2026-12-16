# Navigation: the map, what's broken, the new model

> 2026-12-03. Decided with the user the same day (3.9). Built so far: steps 0–6, and the Pro rule. Part 1 is how it was before. Part 1: how it is. Part 2: what's wrong. Part 3: how it should be.
>
> **How it was checked.** "Seen" = opened in a browser, signed out, on the local dev server. "Code" = read in the
> code, not clicked: everything signed-in (designer, stitcher, admin) is "code".

---

## Part 1. The map today

### 1.1 Pages and who can open them

✓ opens · → sent somewhere else · ✕ a "not for you" screen

| Page | Address | Signed out | Designer only | Stitcher only | Both roles |
|---|---|---|---|---|---|
| Landing | `/` | ✓ | → editor | → editor, which is ✕ | → editor |
| Editor | `/editor` | ✓ | ✓ | ✕ | ✓ |
| Designs | `/patterns` | → editor | ✓ | → projects | ✓ |
| Projects | `/projects` | → editor | → designs | ✓ | ✓ |
| One project | `/projects/<id>` | → editor | → designs | ✓ | ✓ |
| My stats | `/projects/stats` | → editor | → designs | ✓ | ✓ |
| Shopping | `/shopping` | → editor | → designs | ✓ | ✓ |
| Floss, Beads, Fabrics | `/threads` `/beads` `/fabrics` | → editor | ✓ | ✓ | ✓ |
| Stitches | `/stitches` | ✓ | ✓ | → projects | ✓ |
| App check | `/check` | ✓ | ✓ | → projects | ✓ |
| Account | `/account` | → editor | ✓ | ✓ | ✓ |
| Usage stats, Access (admins; others → designs) | `/stats` `/access` | → editor | → designs | → designs → projects | → designs |
| Help | `/help`, `/help/<page>` | ✓ | ✓ | ✓ | ✓ |
| Support, Privacy | `/support` `/privacy` | ✓ | ✓ | ✓ | ✓ |
| Wrong address | any | plain 404 | same | same | same |

`/projects/buy` only forwards to `/shopping`. A new account with no roles given counts as a designer.

### 1.2 Ways out of each page

| On this page | Logo leads to | Tabs | ☰ | 👤 | Other links |
|---|---|---|---|---|---|
| Landing | – | – | – | – | Editor, App check, Support, Privacy, source |
| Editor | my main page; signed out: landing | – | editor's own | ✓ | Pattern ▾: Open…, Start a project |
| Main pages, signed in | my main page | ✓ | pages' own | ✓ | footer: source, Privacy |
| Stitches, App check, signed out | landing | – | pages' own | Sign in | To the editor |
| Help | **always landing** | – | pages' own | – | **Back to the editor**; footer |
| Support | no logo | – | – | – | **Back to the editor**, Privacy |
| Privacy | no logo | – | – | – | **Back to the editor** |
| "Editing is for designers" | my main page | – | – | – | To my projects, Support |
| 404 | no logo | – | – | – | none |

### 1.3 What each menu holds

| Item | Tabs | ☰ on pages | ☰ in editor | 👤 (everywhere) |
|---|---|---|---|---|
| Designs | design mode | | | always, even for a stitcher |
| Projects, Shopping | stitch mode | | | **missing** |
| Floss, Beads, Fabrics | ✓ | | | ✓ |
| Stitches | design mode | always, even for a stitcher | **missing** | **missing** |
| App check | design mode | **missing** | always | **missing** |
| Usage stats, Access | admin | | | **missing** |
| Account | | | | ✓ |
| Help | | ✓ same tab | ✓ new tab | |
| Support, Privacy | | ✓ same tab | ✓ new tab | |
| What's new, Guide, Tip | | | ✓ | |
| Language, Theme, Install | | ✓ | ✓ | |

Four lists are typed by hand: `HomeHeader` (tabs), `PagesMenu`, `AppMenu` in `Header`, `AccountMenu`. Nothing keeps
them the same.

---

## Part 2. What's wrong

### Broken

| # | What happens | Why | Checked |
|---|---|---|---|
| 1 | **✓ on top of "Help"** in ☰. | The ✓ made on 2 Dec for a project's status menu (`common.module.css:260`) catches every chosen button in any menu. Here it catches Language and Theme; their ✓s jump to the menu's corner, over Help. Both ☰ menus. | Seen (pages' ☰) |
| 2 | **Help, Support, Privacy lead only to the editor.** A stitcher lands on "Editing is for designers". | `/editor` is written into all three. | Seen (links), code (stitcher) |
| 3 | **Help's logo takes a stitcher to the same wall**: logo → landing → editor → ✕. | Help says `link={false}` for everyone; `proxy.ts` sends every signed-in person to the editor. | Code |
| 4 | **A stitcher who types the site's address, or opens the installed app, sees the wall first.** | `proxy.ts` and the app manifest's `start_url` are both `/editor`. | Code |
| 5 | **A second editor opens on the same pattern.** Help opens from the editor in a new tab; its "Back to the editor" loads another editor there instead of going back. | It's a link, not a "back". | Code |
| 6 | **The wall has no ☰ and no 👤**: you can't sign out or change language there. | `DesignersOnly` draws only a logo. | Code |
| 7 | **A stitcher can be thrown out of Projects** on a slow connection, or offline. | "Roles not known yet" is treated as "no role"; after 1.5 s → designs (`useProjectsPage.ts:34`). A failed request also replaces the remembered roles with nothing. | Code |
| 8 | **Losing the stitching role hides your projects**, though SPEC §15.68 promised you could still read them. Decided: hiding is right, the promise is dropped (3.9 E). | `HomeHeader` sends you away. | Code |

### Inconsistent

| # | What happens |
|---|---|
| 9 | The 👤 menu is a half-list of pages: no Projects, Shopping, Stitches or App check. A stitcher gets Designs, which bounces them, and no Projects. |
| 10 | App check is in the editor's ☰; Stitches is in the pages' ☰. Each is missing from the other. |
| 11 | The pages' ☰ offers Stitches to a stitcher; the click bounces to Projects. |
| 12 | Opening a page that isn't yours: the editor explains, other pages silently move you. Signed out, all of them drop you into the editor — with no "sign in" and the address you wanted is lost. |
| 13 | A non-admin stitcher opening `/access` is moved twice. |
| 14 | In the editor, the logo's tooltip says "My designs" even when it leads to Projects. |
| 15 | Landing: no Sign in, no Help. Signed-out Stitches and App check don't link to each other. |
| 16 | Support is in the landing's footer but not in the pages' footer. Support and Privacy have no bar at all. |
| 17 | Two pages called stats: `/stats` (admins' usage) and `/projects/stats` (my stats). |
| 18 | Deleting a project does `history.back()`: if you came by a link, you leave the app. |
| 19 | Changing language drops what's after `?` in the address. |
| 20 | 404 is the plain Next.js page: no logo, no way out. |

### The cause

**Every menu, redirect and "back" link decides by itself who the user is and where they may go.** "Stitcher" is
handled separately in `HomeHeader`, `EditorEntry`, `useProjectsPage`, `AppBrand`, `parts.tsx`, and not at all in Help,
`proxy.ts` and the manifest. A third role would mean finding all of these again.

---

## Part 3. The new model

### 3.1 Six rules

1. **One list of pages.** Menus, tabs, guards and redirects all read it. No page list is typed anywhere else.
2. **Never show a link that won't open.** What's hidden and what's refused come from the same function.
3. **Every page has the same bar**: logo, tabs, ☰, 👤. Help, Support, Privacy, 404 and "not for you" too. (The landing
   keeps its own look, plus Sign in and Help; the editor keeps its tools.)
4. **"Home" is worked out, never written down.** No link says `/editor` as a way back.
5. **Refused means explained, not moved.** The address stays; the page says why and offers home. Signed out: it offers
   Sign in, and after it you are where you wanted to be.
6. **Not known yet ≠ no.** While roles load, wait. If the request fails, use the remembered roles. Never redirect.

### 3.2 Each menu has one job

| Place | Its job | Holds |
|---|---|---|
| **Logo** | home | my role's main page; signed out: landing |
| **Tabs** | where I work | current role's pages + shared ones |
| **☰** | the app | Help, What's new, Language, Theme, Install, Support, Privacy, source |
| **👤** | me, and where I work | every page of mine, email, space used, Account, admin pages, Sign out |
| **☰ in the editor** | same, plus its own | the same list, then Guide, Tip, Toolbar |
| **Footer** | small print | source, Support, Privacy |

So App check and Stitches stop being menu strays: they're **pages**, found wherever pages are listed. Admin pages leave the tabs.

With both roles, 👤 lists both roles' pages.
Help, Support and Privacy open in a new tab from the editor (the work stays), in the same tab elsewhere.

### 3.3 Home

| Who | Logo leads to | Opening the app or `/` |
|---|---|---|
| Signed out | landing | landing (installed app: editor) |
| Designer | Designs | Designs |
| Stitcher | Projects | Projects |
| Both | current role's page | current role's start |
| Only roles without a main page | first page they may open, else Account | same |

`proxy.ts` knows only that someone is signed in, not their roles. So `/` and the installed app go to a tiny new page,
`/start`: it knows the roles and sends you on. The old `?open=` and `?new=` links still go straight to the editor.

### 3.4 Who sees what

● in the menus, opens · 🔑 asks to sign in · ✕ explains why not

| Page | Signed out | Designer | Stitcher | Both | + admin |
|---|---|---|---|---|---|
| Editor | ● | ● | ✕ | ● | |
| Designs | 🔑 | ● | ✕ | ● | |
| Projects, My stats, Shopping | 🔑 | ✕ | ● (no Pro: look only) | ● (no Pro: look only) | |
| Floss, Beads, Fabrics | 🔑 | ● | ● | ● | |
| Stitches | ● | ● | ✕ | ● | |
| App check | ● | ● | ● | ● | |
| Account | 🔑 | ● | ● | ● | |
| Usage stats, Access | 🔑 | ✕ | ✕ | ✕ | ● |
| Help, Support, Privacy | ● | ● | ● | ● | |

Admin isn't a role: it adds its two pages to whatever the person has.

### 3.5 The code

**Roles** gain what navigation needs:

```ts
// core/access/access.ts
export const ROLES = {
  design: { free: "use",  home: "patterns" },
  stitch: { free: "read", home: "projects" },
} as const;

// new: switches that aren't roles
export const FEATURES = { /* market: {} */ } as const;
```

**Pages**, one entry each:

```ts
// core/nav/pages.ts
export const PAGES = definePages({
  patterns: { path: "/patterns", label: "nav.patterns", needs: { roles: ["design"] }, in: "tabs", order: 10 },
  projects: { path: "/projects", label: "nav.projects", needs: { roles: ["stitch"] }, in: "tabs", order: 10 },
  myStats:  { path: "/projects/stats", label: "nav.myStats", needs: { roles: ["stitch"] }, parent: "projects" },
  threads:  { path: "/threads",  label: "nav.threads",  needs: { signedIn: true }, in: "tabs", order: 20 },
  stitches: { path: "/stitches", label: "nav.stitches", needs: { roles: ["design"], orSignedOut: true }, in: "tabs", order: 50 },
  access:   { path: "/access",   label: "nav.access",   needs: { admin: true }, in: "account" },
  help:     { path: "/help",     label: "nav.help",     needs: {}, in: "app" },
  // later: market: { path: "/market", label: "nav.market", needs: { roles: ["sell"], feature: "market" }, in: "tabs", order: 60 },
});
```

`needs`: every condition must hold; in `roles`, any one is enough.

**Four functions** (plain TypeScript, tested without a browser):

| Function | Answers |
|---|---|
| `canOpen(page, who)` | `yes` · `read` · `signIn` · `no` (with the reason) · `wait` |
| `menu(place, who, role)` | the items for `tabs`, `app`, `account` |
| `homeOf(who, role)` / `startOf(who, role)` | where the logo / opening the app leads |
| `parentOf(page)` | where "← back" leads (a project → Projects) |

**Parts of the screen**

| New | Replaces |
|---|---|
| `<AppBar>` with the menus above | `HomeHeader`, `PagesMenu`, half of `AppMenu`, page links in `AccountMenu`, Help's own bar |
| `<PageGuard page="…">` | `useSignedInOnly`, `useProjectsPage`'s redirect, the redirects in `HomeHeader`, `AccessApp`, `StatsApp`, the gate in `EditorEntry` |
| `<NotForYou>` | `DesignersOnly` |
| `<NavLink to="editor">` — shows nothing if it won't open | hand checks such as `stitchOnly &&` around links |

The server goes on checking every request itself (`gate`); `/api/account/access` also returns the features that are on.

**Role switch:** two roles — the word rolls over, as now. Three or more — the same word opens a list.

### 3.6 What adding things will take

| To add | Do |
|---|---|
| A page | 1 entry in `PAGES`, its `page.tsx`, a label in both languages |
| A role | 1 line in `ROLES`, its pages' `needs`, its names in both languages |
| A feature flag | 1 line in `FEATURES`, `needs: { feature }` on its pages, `gate` on its API |

### 3.7 Tests that keep it whole

Run for **every mix** of signed in or out, roles, admin and features — a new role joins by itself:

- every `page.tsx` is in `PAGES`, and the other way round;
- every menu item opens for the person who sees it;
- home always opens, and is never a page that sends you on;
- every label exists in both languages;
- lint: no `"/editor"`, `"/patterns"` … typed outside `core/nav`.

Plus one e2e walk per kind of person: Help → home and back, for signed out, designer, stitcher, both.

### 3.8 Order of work

Each step can be released alone.

| Step | What | Fixes |
|---|---|---|
| 0 | The ✓: limit the rule to `[role="menuitemradio"]` (one line) | 1 |
| 1 | `core/nav`: pages, functions, tests. Nothing visible changes | – |
| 2 | One bar everywhere, Help / Support / Privacy / 404 included | 2, 5, 6, 16, 20; Help's logo (3) |
| 3 | `/start` and worked-out home | 3, 4, 14 |
| 4 | Menus from the list; pages out of 👤 | 9, 10, 11, 15, 17 |
| 5 | `PageGuard` and `NotForYou` | 7, 8, 12, 13 |
| 6 | Small ones: after deleting → Projects; language keeps `?` | 18, 19 |
| 7 | `FEATURES` and the 3+ role switch — when first needed | – |

No `.xbird` files, stored data or database tables change.

### 3.9 Decided

| # | Question | Answer |
|---|---|---|
| A | The list of pages | In 👤 when signed in; in ☰ when signed out (there's no 👤 then). Both from the same list, so a page is never in one and missing from the other. |
| B | Signed out on a members' page | A sign-in screen, not the editor. Replaces SPEC §15.39. |
| C | App check for stitchers | Yes: open to everyone. |
| D | Admin pages | In 👤; "Stats" becomes "Usage". |
| E | The stitching role lost | Everything of it is hidden. Nothing is deleted: with the role back, it's all there. |
| F | Pro | Stitching with Pro: everything. Without: projects, stash and shopping can only be looked at; one's own projects and stash can still be deleted. Designing needs no plan. Admins are no exception. |
