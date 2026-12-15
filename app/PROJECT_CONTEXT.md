# AutiSense

AutiSense is a sensory-friendly support app for autistic children and teens (3-17) and their caregivers. It does not currently integrate the separate AAMS research models in `machine-learning/`.

## Current status

| Feature | Status | Current implementation |
| --- | --- | --- |
| Landing page, child/caregiver views, and account screens | Done | Static HTML pages are present. |
| Caregiver accounts | Done | Flask API, SQLite account database, email verification, login sessions, and password recovery. |
| Child profiles and app data | Done | Stored in browser `localStorage`, scoped by account or demo. |
| Child calming tools, AAC board, and routines | Done | Available in the child view. |
| Caregiver overview, activity, routines, contacts, sensory journal, and appointments | Done | Available behind the caregiver PIN screen. |
| Feelings mirror | Planned | Feelings appear in AAC and mood check-ins; no separate mirror/practice screen was found. |
| Behaviour assistant | In progress | No assistant implementation found yet; intended guidance should use fixed safety rules, not ML. |
| Emotion-recognition ML | Not integrated | Research models are maintained separately in `machine-learning/`; the app does not load or use them. |

## Features

### Child view (`app.html`)

- Calm space with calming activities: **Done**
- Picture-based communication board with speech: **Done**
- Visual daily routine: **Done**
- Feelings mirror/practice screen: **Planned**; mood check-ins and feelings AAC cards exist.

### Caregiver view (`caregiver.html`)

- Insights via the overview and activity log: **Done**
- Routine editor, appointments, and settings: **Done**
- Contacts and emergency-contact tools: **Done**
- Wellbeing notes via a sensory-trigger journal: **Done**
- Behaviour assistant: **In progress**; not implemented yet.

## Tech stack

- **Front end:** HTML, CSS, and vanilla JavaScript; browser storage and speech APIs.
- **Backend:** Flask (Python), for caregiver account/authentication APIs.
- **Storage:** SQLite in `backend/accounts.db` for caregiver accounts; browser `localStorage` for child profiles and app data. App data remains on this browser and does not sync across devices.
- **Declared backend dependencies:** Flask, Flask-Cors, Flask-Mail, itsdangerous, and python-dotenv (`backend/requirements.txt`). SQLite is from Python's standard library; Werkzeug is used for password hashing.
- **ML libraries:** None currently used.

## Backend routes

- `GET /api/health` — service status
- `POST /api/signup` — create caregiver account
- `GET /api/verify/<token>` — verify email
- `POST /api/login` — log in
- `POST /api/resend-verification` — resend verification email
- `POST /api/forgot-password` — request password reset
- `POST /api/reset-password` — set a new password
- `POST /api/logout` — clear server session
- `GET /api/me` — return the signed-in caregiver

## Project structure

```text
PROJECT_CONTEXT.md       Current project overview and setup
index.html               Landing page and demo entry
select.html              Child/caregiver view and child selector
app.html                 Child view
caregiver.html           PIN-protected caregiver view
login.html               Caregiver login
signup.html              Caregiver account creation
profile.html             Child profile setup
verify.html              Email verification
forgot-password.html     Password recovery request
reset-password.html      Password reset form
shared.css               Shared styles
shared.js                Shared storage, account, and demo helpers
app_backup.html          Older app backup
backend/app.py           Flask account API
backend/requirements.txt Python backend dependencies
backend/send_test_email.py  Optional email-delivery check
backend/.env.example     Backend configuration template
backend/README.md        Backend setup and email notes
```

## How to run

Use two PowerShell windows from the `app` folder. This app runs independently of the research project in `machine-learning/`.

**1. Start the static front end**

```powershell
py -m http.server 5500
```

Open `http://127.0.0.1:5500/index.html`.

**2. Set up and start Flask**

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and set a private `SECRET_KEY` (required). SMTP settings are optional; if email is not configured, verification and reset links are printed in the Flask console.

```powershell
python app.py
```

The API listens on `http://127.0.0.1:5000`. Create and verify an account at `http://127.0.0.1:5500/signup.html`.

## Demo notes

- Use the demo entry from the landing page. Demo profiles, activity, and appointments are sample data stored locally; sensor/telemetry values are simulated.
- The app shows a Demo Mode ribbon. Simulated caregiver cards are labelled `DEMO TELEMETRY` or `SIMULATED GPS (DEMO)`.
- The landing-page “Reset demo data” control and `index.html?reset=1` clear AutiSense-prefixed browser storage. The Flask account database is cleared only when `ENABLE_DEMO_RESET=true` is set in `backend/.env`; the reset endpoint is loopback-only.
- Real caregiver accounts are stored in the Flask/SQLite backend, not browser `localStorage`. A non-secret session marker and caregiver profile metadata are cached in the browser. Child profiles and app data use account-scoped `localStorage`.
- Deleting app data in the caregiver settings removes local app data; it does not delete the backend caregiver account.

## Safety, privacy, and ethics

- Collect only the details needed for the current prototype. Child profiles and app activity stay in this browser; they are not sent to the backend or synced across devices.
- The caregiver area requires a PIN. Its salted hash, not the PIN itself, is stored locally.
- AutiSense is a prototype, not a medical device. It does not diagnose or replace professional care.
- Sensor values are simulated. The app does not request real health-sensor, GPS, or camera access.
- Behaviour-assistant safety guidance is planned as explicit fixed rules, not ML; it is not implemented yet.

## ML status

- Emotion recognition and the behaviour assistant are not implemented in this app; its code does not load or use the separate research models.
- Planned datasets: **FER-2013** and **FER-Autism**. No dataset files are included in the repository.
- TODO: confirm dataset suitability, permissions, and intended use before collecting or training on data.

## Roadmap

- **Now:** Maintain the working prototype; confirm whether demo data needs a dedicated reset control.
- **Next:** Build a feelings mirror/practice screen and a caregiver behaviour assistant based on fixed, documented safety rules.
- **Later:** Research and evaluate emotion-recognition approaches and the planned datasets before adding any ML feature.

## Team

- Name: **TODO: confirm** — Roll number: **TODO: confirm**
- Name: **TODO: confirm** — Roll number: **TODO: confirm**
