# AutiSense: Project Context

> **Read this file first, every session.**
> It is the single source of truth for the project. Any AI assistant (Copilot, Claude, etc.) or any teammate should be able to pick up the work from here.

## How to continue

1. Read this whole file before touching any code.
2. Follow the **Project Rules** in section 2 for every change.
3. Open the **Prompt checklist** in section 5 and find the first ⬜. That is where work resumes.
4. Right now the next step is: **verify what Prompt D actually changed** (section 6), finish whatever is missing, then run **Prompt E**.
5. Before editing, always show a short plan. Never edit `app_backup.html`.
6. When a prompt is finished, change its ⬜ to ✅ in section 5.

---

## 1. Project summary

**AutiSense** is a sensory-friendly web app (student prototype) that gives autistic children and teens, about ages 3 to 17, tools to communicate, calm down and follow routines, and gives their caregivers support too.

It is a **front-end demo**. It is not a medical device, does not diagnose anything, and has no real backend. All data stays in the browser (`localStorage`). A Flask backend may replace this later.

**Two views**

- **Child view** (`app.html`): simple, calm, picture-based. Home, Break (calming tools), AAC communication board, Routine.
- **Caregiver view** (`caregiver.html`): protected by a 4-digit PIN. Overview, Activity, Routine editor, Contacts, Journal and appointments, Settings.

**Main features**

- Calm space: breathing guide, bubble popping, quiet tones.
- Communication board (AAC): tap pictures to build a sentence, spoken aloud with browser text-to-speech.
- Visual routines: first-then schedule and a daily checklist.
- Caregiver hub: contacts, notes, activity history, caregiver wellbeing space.
- Simulated heart-rate, noise and GPS cards, always labelled **DEMO DATA**.
- "In development" (not built): Feelings practice, a camera-based emotion tool.

**History:** the project started as a single-file prototype (`index.html`, original brief). It was later split into a landing page (`index.html`) and the child app (`app.html`), so the original single-file brief no longer applies to file layout.

---

## 2. Project rules

> These rules were compiled from the constraints repeated across all prompts. If you have the original "Prompt 0" text, paste it below this line so nothing is lost:
>
> `<!-- PASTE ORIGINAL PROMPT 0 HERE -->`

**Tech**

- Use plain HTML5, CSS3 and vanilla JavaScript only. No frameworks, no build tools, no databases, no backend.
- Appointment and routine calendar files are generated locally; only a Google Calendar link opened by the user navigates to an external service.
- Every page must work when opened directly in a browser.
- Use relative links everywhere.
- Centralize localStorage writes through `shared.js` helpers and handle every failed write with the calm storage warning. Wrap localStorage reads/removals in `try/catch`.
- Request persistent browser storage with `navigator.storage.persist()` where available. Clear every `autisense_` localStorage key and the `autisense_demo` session flag on logout/reset.
- Use emoji or simple inline SVG for icons. No external image assets, no images of real people.
- Work at 360px wide and up (mobile first, also good on desktop).

**Visual style (do not change unless asked)**

- Soft pastel palette: sage green, light blue, lavender, cream. Reuse the CSS colour variables from `app.html` / `shared.css`.
- Fonts: **Lexend** for headings, **Nunito** for body text.
- Rounded cards, large buttons, generous white space, gentle transitions.
- Provide a theme/dark option and respect `prefers-reduced-motion`.

**Sensory safety**

- No flashing, no autoplay, no sudden pop-ups, no loud sounds.
- Sound must be controllable (on/off, volume). Keep the setting in `shared.js`.

**Accessibility**

- WCAG AA contrast, visible focus outlines, skip-to-content link, correct heading order.
- Everything usable by keyboard. Use `aria-live` for form messages and errors.
- Error messages must be calm and friendly.

**Content and honesty**

- Do not invent claims, statistics or testimonials.
- Always state clearly: student prototype, not a medical device, not a diagnosis, not a replacement for professional care.

**Privacy and data**

- Ask for as little as possible.
- **Never ask for** surname, date of birth, school, photos or diagnosis documents.
- Diagnosis and support level are always optional and skippable.
- Support needs may only change suggested defaults. They must **never** be shown in the child view, and every default must be changeable in caregiver Settings.
- Hash passwords and the PIN with salted SHA-256 (Web Crypto). Add a comment that a Flask backend will replace this.
- Show the banner "Demo: no real account is created." on sign-up.
- Camera features (future) must always ask permission first.

**Simulated hardware**

- Heart rate, noise level, GPS and caregiver alerts are simulated and clearly labelled **DEMO DATA**.
- Never request real camera, GPS or health-sensor permissions.

**Working rules for the AI assistant**

- Show a short plan before building or editing.
- Never edit or rename `app_backup.html`. `app.html` stays the child view and keeps its name.
- Do not change the visual style when restructuring.
- Do not add features that were not asked for.

---

## 3. File structure

> This is the **intended** structure from the prompts. After opening the project in VS Code, run `tree -I node_modules` (or check the Explorer) and correct this section to match reality. In particular, confirm which files from Prompt D exist.

```
project-root/
├── PROJECT_CONTEXT.md     this file
├── index.html             landing page (hero, features, FAQ, privacy)
├── signup.html            caregiver sign-up (Step 1 of 2)
├── profile.html           child profile (Step 2 of 2)
├── login.html             caregiver log in
├── select.html            "Who is using AutiSense?" (Child view / Caregiver view)
├── app.html               CHILD VIEW (Home, Break, AAC, Routine)
├── caregiver.html         CAREGIVER VIEW (PIN protected)
├── shared.css             colour variables, fonts, shared styles
├── shared.js              localStorage helpers, account/child loading, settings
└── app_backup.html        untouched backup of the original app.html (never edit)
```

**Page flow**
`index.html` → `signup.html` → `profile.html` → `select.html` → `app.html` or `caregiver.html`
`index.html` → "Try the demo" → `select.html?demo=1` (loads sample data, shows a "Demo mode" ribbon on every page)
No account and no `demo=1` → redirect to `index.html`.

---

## 4. Storage keys (all `localStorage`)

| Key                     | Contents                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| `autisense_account`     | `{ name, relationship, email, language, phone, passwordHash, salt }`                                           |
| `autisense_children`    | `[ { id, name, ageRange, avatar, communication, sensory[], interests, calmers, overwhelmers, supportNeeds } ]` |
| `autisense_activeChild` | id of the currently selected child                                                                             |
| `autisense_pinHash`     | salted hash of the caregiver PIN (the PIN itself is never stored)                                              |
| `autisense_activity`    | `[ { type: "mood" \| "routine" \| "aac" \| "attention", value, childId, timestamp, priority: "normal" \| "attention", ackAt: timestamp \| null, reply: null \| "coming" } ]`; older entries without the new fields remain valid |
| `autisense_messages`    | `[{ id, childId, text, emoji, createdAt, seenAt }]`; caregiver notes for the child, with `seenAt` set when dismissed |
| `autisense_settings`    | app settings, including sound settings, child-view overrides (`childAgeLayout`, `communicationBoardFirst`, `childSoundVolume`, `childMotionLevel`, `childSpeechLanguage`) and `showAttentionAlerts` (default on) |
| `autisense_contacts`    | caregiver emergency contacts                                                                                   |
| `autisense_wellbeing`   | caregiver wellbeing notes and check-ins                                                                        |
| `autisense_routines`    | `{ [childId]: [ { id, title, icon, time?, order } ] }`; each child starts with editable routine tasks          |
| `autisense_appointments` | Array of `{ id, title, date: "YYYY-MM-DD", time: "HH:MM", duration: hours, location, notes, reminder: "none" \| "10" \| "60" \| "1440", repeat: "none" \| "weekly" \| "monthly", firedReminderDates: [ISO occurrence timestamps] }`; dates/times are local, and legacy `autisense_wellbeing.appointments` data is migrated once |
| `autisense_theme`       | current visual theme preference (daylight or twilight)                                                         |

**Field values**

- `ageRange`: `3-5`, `6-9`, `10-13`, `14-17`
- `communication`: speaks in sentences / a few words / mostly non-speaking / uses pictures or a device
- `sensory[]`: sound, bright light, touch, crowds, smells
- `supportNeeds`: prefer not to say / not sure or no formal assessment yet / level 1 / level 2 / level 3
- `language`: English, Hindi, Other (speech uses `en-IN` or `hi-IN`)
- Activity history retains entries from today and the previous 89 local calendar dates; older entries are pruned.
- Needs-attention activity includes configured AAC requests, the child break button, and low-end mood check-ins. Caregiver replies and child notes sync only while both views are open in the same browser on the same device, using localStorage and the `storage` event. Two separate devices need the Flask backend later.
- Sound on/off, effects volume and speech volume are stored only in `autisense_settings`. Legacy `autisense_sound_*` keys are migrated once and removed.

---

## 5. Prompt checklist

| #        | Prompt                                                                                                                                        | Status |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Original | Single-file prototype: home screen, calming toolkit, AAC board, caregiver dashboard, simulated hardware                                       | ✅     |
| A        | Read-only check of `app.html` (screens, sound toggle, localStorage use, hard-coded data, bugs) and confirm `app_backup.html` matches          | ✅     |
| B        | Landing page `index.html`                                                                                                                     | ✅     |
| C        | `signup.html`, `profile.html`, `login.html`                                                                                                   | ✅     |
| D        | Two separate dashboards: `shared.css/js`, `select.html`, child view cleanup, `caregiver.html` with PIN, activity connection, redirect/log out | ✅     |
| E        | Adapt the child view to the saved profile (age, communication, sensory, language)                                                             | ✅     |
| R1b      | Foundation fixes: storage safety, shared sound settings, editable persisted routines, activity retention, signup replacement, PIN recovery and rate limit, live cross-tab updates, login validation | ✅     |
| R2       | Real appointments, Google Calendar and .ics export, weekly routine export, upcoming appointments and in-app reminders | ✅     |
| R3       | Real contacts and primary-contact actions, demo-alert messaging, printable emergency card, data backup/import/deletion, and Hindi voice availability note | ✅     |
| S1       | Clear child/caregiver navigation, PIN-screen return, switch-person links, and preserved active-child/demo navigation | ✅     |
| S2       | Same-device child/caregiver communication, needs-attention acknowledgements, caregiver notes, privacy and notification controls | ✅     |

> Assumption: Original, A, B and C were completed, and tokens ran out partway through D. Correct the table if that is wrong.

---

## 6. Verify Prompt D before continuing

Because D was interrupted, check each item in the code and mark what exists. Finish only what is missing. Do not redo finished work.

- [x] `shared.css` exists and is linked from every page
- [x] `shared.js` exists with try/catch localStorage helpers, account/active-child loading, and all storage keys including routines
- [x] Sound on/off setting lives in `shared.js`
- [x] `select.html` exists, with a child picker (if more than one profile) and `demo=1` support with a "Demo mode" ribbon
- [x] `app.html`: Caregiver tab and screen removed, "Grown-up area" lock icon links to `caregiver.html`, hard-coded "Leo" and lion emoji replaced by the active child's name and avatar, keeps Home, Break, AAC, Routine
- [x] `caregiver.html` exists with nav (Overview, Activity, Routine editor, Contacts, Journal and appointments, Settings)
- [x] 4-digit PIN: set on first entry, salted hash only, required afterwards, 2-minute inactivity auto-lock, Lock button
- [x] "Switch to child view" button in `caregiver.html`
- [x] `app.html` writes mood check-ins, completed routine tasks and spoken AAC sentences to `autisense_activity` with timestamps
- [x] `caregiver.html` Overview and Activity read from `autisense_activity` (no fake timeline)
- [x] Simulated heart-rate, noise and GPS cards kept and labelled DEMO
- [x] No account and no `demo=1` redirects to `index.html`
- [x] Log out button clears saved data and returns to `index.html`
- [x] `app_backup.html` is untouched

---

## Appendix: Prompts still to run

### Prompt D (finish only the missing parts)

Restructure the project into two dashboards. `app.html` STAYS the child view (do not rename it). Show a plan first and keep `app_backup.html` untouched.

1. Create `shared.css` and `shared.js` with the colour variables, fonts, localStorage helpers (all wrapped in try/catch), loading of the account and active child, and these storage keys: `autisense_account`, `autisense_children`, `autisense_activeChild`, `autisense_pinHash`, `autisense_activity` (array of `{type: mood|routine|aac, value, childId, timestamp}`), `autisense_settings`, `autisense_contacts`, `autisense_wellbeing`. If `app.html` already has a sound on/off setting, move it into `shared.js`. Use `shared.css`/`shared.js` in every page.
2. Create `select.html` titled "Who is using AutiSense?" with two large buttons, "Child view" (`app.html`) and "Caregiver view" (`caregiver.html`), plus a child picker if there is more than one profile. If the URL has `demo=1`, load sample data and show a "Demo mode" ribbon on every page.
3. In `app.html` (child view): remove the Caregiver tab and screen. Add a small "Grown-up area" lock icon that goes to `caregiver.html`. Replace the hard-coded "Leo" and the lion emoji with the active child's name and avatar (defaults if none). Keep Home, Break, AAC and Routine.
4. Create `caregiver.html` with its own navigation: Overview, Activity, Routine editor, Contacts, Journal and appointments, Settings. Move the existing caregiver content here. On first entry ask for a 4-digit PIN (store only a salted hash); afterwards require it, with 2-minute inactivity auto-lock and a Lock button. Add a "Switch to child view" button.
5. Connect the two views: `app.html` saves mood check-ins, completed routine tasks and spoken AAC sentences with timestamps to `autisense_activity`. `caregiver.html` shows them in Overview and Activity instead of the fake timeline. Keep the simulated heart-rate, noise and GPS cards, clearly labelled DEMO.
6. If there is no account and no `demo=1`, redirect to `index.html`. Add a Log out button in `caregiver.html` that clears saved data and returns to `index.html`.

All links relative. Do not change the visual style.

### Prompt E

In `app.html` adapt to the saved child profile. Ages 3-5: larger cards, two columns, fewer cards, simpler wording. Ages 6-9: current design. Ages 10-17: more mature wording (no "Hi, [name]! 🌟" style greeting), smaller cards, neutral avatars. If communication is "mostly non-speaking" or "uses pictures or a device", put the Communication Board first on Home. Use sensory preferences to set the starting volume and motion level. Use the account language for speech (`en-IN` or `hi-IN`). Support needs may only change suggested defaults, must never be displayed in the child view, and every default can be changed in caregiver Settings.

---

## Change log

- Moved from Antigravity to VS Code after running out of tokens during Prompt D.
- Prompt D completed.
- Prompt E completed.
- Visual polish completed.
- Prompt R1b completed: safe storage, editable routines, 90-day activity history, PIN recovery and lockout, cross-tab updates, and login validation.
- Prompt R2 completed: persisted appointments, one-time legacy migration, Google Calendar and .ics exports, weekly routine calendar export, upcoming/past lists, and in-app reminders.
- Prompt R3 completed: validated contacts and primary-contact actions, demo-only alert messaging, printable emergency card, JSON data backup/import/deletion, and Hindi voice availability guidance.
- Prompt S1 completed: clearer Grown-ups navigation, PIN-screen return to child view, switch-person links, and active-child/demo-preserving navigation.
- Prompt S2 completed: same-device activity acknowledgements, attention notifications, caregiver-to-child notes, and child privacy controls.
- _Add new entries here as work continues._

**S2 demo:** Open `app.html` and `caregiver.html` in two browser windows side by side in the same browser profile. Check in as Overwhelmed or Need Help, speak an attention phrase, or tap the break button; acknowledge it in the caregiver window and send a note. Verify the coming banner, note dismissal/seen status, and Overview badge. This does not sync across separate devices.
