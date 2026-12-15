# AutiSense account backend

The Flask service stores caregiver accounts and manages email verification,
login sessions, and password recovery. Child profiles and all app activity
remain in the browser's localStorage.

## Windows setup in 6 steps

1. Open PowerShell in `app\backend` and create a virtual environment:
   `py -m venv .venv`
2. Activate it and install dependencies:
   `.\.venv\Scripts\Activate.ps1`
   `python -m pip install -r requirements.txt`
3. If `.env` does not already exist, copy `.env.example`, then set a long,
   private `SECRET_KEY`:
   `if (-not (Test-Path .env)) { Copy-Item .env.example .env }`
   To allow the landing-page **Reset demo data** control to clear backend
   accounts, also set `ENABLE_DEMO_RESET=true` in `.env`. This destructive
   endpoint accepts requests only from the configured frontend on this
   computer. Leave it disabled when using real accounts.
4. To send email through Gmail, enable 2-Step Verification on the Google
   account, open **Google Account → Security → 2-Step Verification → App
   passwords**, create an app password, and put the 16-character value in
   `MAIL_PASSWORD`. Remove spaces from the Gmail app password when entering it.
   Set `MAIL_USERNAME` to the Gmail address; `MAIL_DEFAULT_SENDER` can be that
   same address or left blank to use `MAIL_USERNAME`. The example uses
   `smtp.gmail.com`, port `587`, and STARTTLS (`MAIL_USE_TLS=true`,
   `MAIL_USE_SSL=false`). Alternatively use port `465` with SSL and TLS
   disabled. Never enable both. If SMTP is unconfigured or sending fails,
   links are printed in the Flask console.
5. Start the backend on port 5000:
   `python app.py`
6. In a second PowerShell window, start the frontend on port 5500 from the
   `app` folder with `py -m http.server 5500`, then open
   `http://127.0.0.1:5500/signup.html`. Create an account, verify using the
   email or console link, and log in. With SMTP unset, copy the printed
   verification/reset link into the browser.

Keep `.env` and `accounts.db` private; both are excluded from Git.

The landing page's **Reset demo data** link, or `index.html?reset=1`, clears
AutiSense-prefixed browser storage and asks the backend to delete its caregiver
accounts when `ENABLE_DEMO_RESET=true`. The reset confirmation names these
effects before continuing. Backend accounts are not deleted while that setting
is disabled.

## Multiple children

The Caregiver Hub stores each child's activity, AAC messages, routine, journal,
appointments, alerts, and call identity in browser storage under that child's
unique `childId`. The active `childId` is restored when the hub is reopened.
Caregiver account details, caregiver PIN, sound preferences, and care-team
contacts remain shared; a contact can optionally be tagged for one child.

On the first load after this update, existing single-child activity, messages,
routines, journal entries, and appointments are moved to the first saved child
profile. If legacy records do not identify a child, they are retained under the
first profile. Existing child IDs are kept. Since child call peer IDs now
include that ID, re-pair an older child device from the active child's
Caregiver Hub profile before placing calls.

Open `caregiver.html?demo=1` to view the two fictional demo profiles, Aarav and
Meera, with sample mood, routine, and message data. The demo ribbon identifies
this as demo data. Use the child chips below the hub navigation to switch
profiles; choose **All children** for a per-child summary. Activity's date
filter and child-specific routine, journal, appointment, and call controls
follow the selected profile.

Quick check:

1. Open `caregiver.html?demo=1`, unlock the hub, and verify both child chips and
   both cards under **All children**.
2. Select each child and check the activity title, latest mood, routine,
   journal, appointments, and call target update to that child's data.
3. In Activity, check **Today**, **7 days**, and **All**; the mood/message
   counts should match the visible child's selected date range.
4. In Settings, copy the pairing link and verify its query includes the active
   child's `childId`. Switch children and verify the link's `child` value
   changes while the caregiver peer remains
   `autisense-<familyCode>-caregiver`.
5. Add a profile from **+ Add child**. Edit and delete profiles only after
   entering the caregiver PIN; the delete confirmation lists the child data
   that will be removed.
6. With existing saved data, reopen the hub and confirm the first profile keeps
   the legacy activity, routines, journal, and appointments after automatic
   migration.

## Email troubleshooting

On startup, the backend reports whether SMTP is configured and names any
missing or invalid settings. Check that the Gmail username, app password, and
sender are correct; the sender defaults to the username. Run
`python send_test_email.py you@example.com` from the backend folder to test
delivery directly. The command reports SMTP errors without exposing the app
password or Flask secret key. Gmail requires 2-Step Verification and an app
password; regular account passwords will not work. If delivery still fails,
check Gmail account security and network/firewall access to SMTP port 587 or
465. When sending fails, use the verification or reset link printed by the
backend as a fallback.

## Testing calls

PeerJS voice/video calls use the public PeerJS signaling service; no call
signaling route is added to Flask. Both dashboards must remain open. Localhost
is a secure context for camera and microphone access. For two physical devices,
serve the front end over HTTPS (for example with ngrok) or deploy it. Some
mobile or college networks may need a TURN server.

From the repository root, start the Flask service in one PowerShell window:

```powershell
py -m venv app\backend\.venv
app\backend\.venv\Scripts\python.exe -m pip install -r app\backend\requirements.txt
if (-not (Test-Path app\backend\.env)) { Copy-Item app\backend\.env.example app\backend\.env }
app\backend\.venv\Scripts\python.exe app\backend\app.py
```

In another PowerShell window, serve the front end:

```powershell
Set-Location app
py -m http.server 5500 --bind 0.0.0.0
```

For local testing, open `http://127.0.0.1:5500/signup.html`, register and
verify an account, then log in. The family call code is shown after sign-up and
in caregiver Settings. Open `http://127.0.0.1:5500/app.html` in a second
browser window; it uses the signed-in family's code automatically. For a
demo-only test, open `http://127.0.0.1:5500/select.html?demo=1` in the caregiver
window and the child view in a second window.

For testing on another device, run `ngrok http 5500` in a third PowerShell
window. Keep the caregiver signed in on the host computer using its local
`http://127.0.0.1:5500` URL. On the second device, open
`https://<your-ngrok-host>/select.html?demo=1`, choose the child view, and enter
the caregiver's family code. Both dashboards must remain open. Do not share a
real family code publicly.

Checklist:

- Caregiver is logged in on one browser; child is open in another browser or
  on a second device with the matching family code.
- Test voice call and video call.
- Test caregiver decline, child cancel, and the 45-second no-answer timeout.
- Test caregiver-offline messaging.
- Test microphone/camera permission denied and audio-only camera fallback.
- Test mute, camera off/on, and hang-up from both dashboards.

For the second-caller flow, open three windows with separate browser profiles
or isolated storage: one caregiver and two child devices paired to different
saved child profiles in the same family. Start a call from Child A and answer
it in the caregiver window, then call from Child B. Verify the caregiver's
non-blocking banner, the child's waiting message and 45-second timeout, the
one-minute message, and the callback prompt after the active call ends. Test
**Switch to …** separately and confirm the prompt before switching. From Child
B, test **I need help** and verify its notice stays on the caregiver screen
until acknowledged.

## Location sharing

Location sharing is off by default and enabled separately for each child from
the Caregiver Hub's **Where is …?** card. The child device asks for browser
location permission only after the caregiver turns sharing on. The child sees
a permanent notice while sharing is active and can open **Why?** for a simple
explanation. Turning sharing off sends an immediate stop command; closing the
child app or unpairing also stops the location watcher.

The prototype sends only the latest `{ childId, lat, lng, accuracy, timestamp }`
over the existing child-specific PeerJS connection. It keeps no location
history and does not write coordinates to local or session storage. The map is
rendered with Leaflet 1.9.4, but external map tiles and outbound map-provider
links are disabled so coordinates are not disclosed to a map provider. The
coordinate-copy control only copies to the caregiver device clipboard.
Location access requires HTTPS or localhost. On permission denial, the hub
reports **Location permission was not allowed on this device**.

To test two windows, serve the front end as described above, open
`http://127.0.0.1:5500/caregiver.html?demo=1` in one window, select the child
to test, then open `http://127.0.0.1:5500/app.html?demo=1` in another window.
Turn on **Share this child's location** in the caregiver window and allow the
location prompt in the child window. If you switch children, reload the child
window after selecting the new profile so it registers that child's peer ID.
To test without GPS or a child window, use
**DEMO · Simulate location**; the simulated pin moves along a short route near
the Manav Rachna campus and is clearly marked **Simulated**.
Turn sharing off and verify the child notice disappears and the caregiver map
clears. Set the child site's browser location permission to Block and verify
the caregiver sees the denial message.

For a real phone, expose the front end over HTTPS (for example with
`ngrok http 5500`), open the caregiver hub on the computer and the active
child's pairing link on the phone, then enable sharing for that child. Keep
both apps open and allow location permission on the phone. Do not use a plain
LAN `http://<address>` URL; mobile browsers require HTTPS or localhost for
geolocation.

## Call security (planned)

Current prototype calls use family codes as public PeerJS identifiers and do
not authenticate callers. Do not share real family codes or pairing links.
Before production, the backend should issue short-lived call tokens tied to the
logged-in account, and call media should use a TURN server for reliable
connectivity across restrictive networks.
