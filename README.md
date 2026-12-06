# SchoolCare LK — single-school user guide

One installation serves one school, with one administrator. Students register, the administrator approves them, and PHIs handle their health requests. There are no school-selection or enrollment-code steps. The existing HTML, CSS, JavaScript and Firebase application is retained.

## Pen-drive handover and free Netlify deployment

The configured online project is **`schoolhelthlk-fc5c4`**. The website uses **Netlify Functions + Firebase Authentication + Cloud Firestore** online, and Firebase emulators locally. The same backend service and permission checks run in both environments. Firebase Cloud Functions do **not** need to be deployed for this setup.

The owner must finish the Firebase account settings, credentials and administrator setup below. The source configuration alone does not create a database, deploy rules, or create an online administrator. Local demo accounts and data are not transferred online.

### 1. Give the student the source ZIP

Copy **`handoff/SchoolCareLK_Source.zip`** onto the pen drive. The student should extract it to their own computer before running it. It contains the source, both package lockfiles, rules, Netlify function and this guide. It excludes installed dependencies, emulator data/logs, private credentials, old backups and generated build output. No GitHub account is needed to copy or run this archive locally.

Install **Node.js 22**, then run these commands inside the extracted `SchoolCareLK` folder:

```sh
npm ci
npm ci --prefix functions
npm run check
npm run build
```

For an offline-data demonstration, follow **Run locally** below (Java 21 is also needed for the emulators; internet is needed for the SDK/fonts). The online setup requires the Firebase project owner or an authorized operator.

### 2. Owner: prepare Firebase

In the Firebase console, select **`schoolhelthlk-fc5c4`** and keep the **Spark** plan.

1. Enable **Authentication → Sign-in method → Email/Password**.
2. Create **Cloud Firestore Standard edition**, database **`(default)`**, in **Production mode**, if it does not already exist. Preserve any existing records.
3. The public web config is already in `js/firebase-config.js`. Update only its `firebaseConfig` object when needed; keep the remaining initialization code. The console's `import ... from "firebase/app"` snippet is not suitable as a replacement for this plain-browser file.
4. From the extracted project, sign in with the authorized owner's account and deploy the supplied database rules and indexes:

```sh
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes --project schoolhelthlk-fc5c4
```

Wait for indexes to finish building in Firestore. Do not run `firebase init`, `firebase deploy --only functions`, or change rules to allow public access. Firebase Storage and Analytics are not needed by this version.

### 3. Student: put the source on GitHub

Create an empty **private** GitHub repository, for example `schoolcare-lk`. Do not initialize it with another README. In the extracted project folder:

```sh
git init
git add .
git status
git commit -m "SchoolCare LK school project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/schoolcare-lk.git
git push -u origin main
```

Replace `YOUR_USERNAME`. GitHub Desktop can do the equivalent steps. The included `.gitignore` excludes dependencies, logs, `.env` files and the handover ZIP. Keep all downloaded service-account key files **outside** this folder; arbitrary key filenames may not match an ignore pattern. The Firebase web API key in the source is public client configuration, not an administrative key.

### 4. Owner/student: connect Netlify

Create/sign into a **Netlify Free** account. Choose **Add new project → Import an existing project → GitHub**, authorize the repository and select `main`.

Use these settings (also supplied in `netlify.toml`):

| Setting | Value |
| --- | --- |
| Base directory | Repository root; leave blank when `package.json` is at the root |
| Build command | `npm ci --prefix functions && npm run check && npm run build` |
| Publish directory | `dist` |
| Functions directory | `netlify/functions` |
| Node version | `22` |

Use the repository import flow. Dragging only `dist/` into Netlify Drop uploads the static pages without the required backend. If an initial deploy runs before credentials are configured, the pages can load but account/API operations will fail until the following step is complete.

### 5. Owner: add backend credentials in Netlify

In **Firebase → Project settings → Service accounts → Firebase Admin SDK**, generate a private key for this project. Keep the downloaded JSON file in a private location outside the project, GitHub and the pen-drive handover. The owner should enter these values directly into **Netlify → Project configuration → Environment variables**:

| Variable | Value from the downloaded JSON |
| --- | --- |
| `FIREBASE_PROJECT_ID` | `schoolhelthlk-fc5c4` (must match `project_id`) |
| `FIREBASE_CLIENT_EMAIL` | The JSON's `client_email`, not the owner's personal email |
| `FIREBASE_PRIVATE_KEY` | The full `private_key` value including BEGIN/END lines; real newlines or literal `\n` are supported |

Do not paste the entire JSON into a single variable. On Free, environment variables use all scopes; these values are only read by server code and are not copied into `dist`. Do not define emulator-host variables on Netlify. If preview/branch deployments are enabled, they use the same project unless configured separately, so test only with synthetic data and keep production credentials away from untrusted pull-request builds. Redeploy after setting/changing variables.

### 6. Owner: create the online administrator

The local `admin@test.com` account is **not** an online login. In **Firebase → Authentication → Users → Add user**, create the intended administrator email with a strong, private password. Copy that user's **UID**. Creating an Auth user alone does not grant application administrator access.

On the owner's trusted computer, install dependencies as above and set the credential-file path. For Linux/macOS:

```sh
unset FIREBASE_AUTH_EMULATOR_HOST FIRESTORE_EMULATOR_HOST
export GOOGLE_APPLICATION_CREDENTIALS="/private/path/to/firebase-admin-key.json"
node scripts/bootstrap-admin.cjs --project=schoolhelthlk-fc5c4 --uid=YOUR_ADMIN_UID
```

For PowerShell, the environment setup is:

```powershell
Remove-Item Env:FIREBASE_AUTH_EMULATOR_HOST, Env:FIRESTORE_EMULATOR_HOST -ErrorAction SilentlyContinue
$env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\private\firebase-admin-key.json'
node scripts/bootstrap-admin.cjs --project=schoolhelthlk-fc5c4 --uid=YOUR_ADMIN_UID
```

Replace the path and `YOUR_ADMIN_UID`. The first run is a dry run. After verifying the intended project/email/UID, run:

```sh
node scripts/bootstrap-admin.cjs --project=schoolhelthlk-fc5c4 --uid=YOUR_ADMIN_UID --apply
```

This creates the administrator profile for that existing Auth UID and refuses a second bootstrap. Clear `GOOGLE_APPLICATION_CREDENTIALS` from the terminal afterwards (`unset GOOGLE_APPLICATION_CREDENTIALS` in Bash, or `Remove-Item Env:GOOGLE_APPLICATION_CREDENTIALS` in PowerShell). Never put an administrator password or private key in the website.

### 7. Finish and verify the live site

Add the chosen `YOUR_SITE.netlify.app` hostname under **Firebase Authentication → Settings → Authorized domains**. Publish the Netlify project when ready; no custom domain purchase is needed. Log in with the new online administrator, add a PHI, register a synthetic student, approve the student, submit a test request, and confirm the PHI can respond. Check Education content publishing too. Keep the local demo database separate; do not import its sample accounts into production.

Netlify Free and Firebase Spark have usage limits. The Netlify Free plan currently has 300 monthly credits with a hard limit; sites can pause when the allowance is exhausted. Stay on Free/Spark and avoid paid upgrades if the requirement is no billing. See [Netlify pricing](https://www.netlify.com/pricing/) and [Firestore free quotas](https://firebase.google.com/docs/firestore/pricing).

References: [Netlify repository deployment](https://docs.netlify.com/start/quickstarts/deploy-from-repository/), [function environment variables](https://docs.netlify.com/build/functions/environment-variables/), and [Firebase server credentials](https://firebase.google.com/docs/admin/setup).

## Run locally

Requirements: Node.js 22, Java 21, npm, Google Chrome or another modern browser. Run from `SchoolCareLK_Main_Web`.

If this terminal uses an older Node version, run `nvm use 22` first (Node 22 is installed on this machine).

Install dependencies once:

```sh
npm ci
npm ci --prefix functions
```

**Terminal 1 — leave Firebase running:**

```sh
npm run emulators
```

**Terminal 2 — prepare the sample admin and start the website:**

```sh
npm run setup:local
npm run serve
```

Open **http://127.0.0.1:4173/**.

| Sample local administrator | Value |
| --- | --- |
| Email | `admin@test.com` |
| Password | `1234567890` |

Choose the officer/staff login, or switch the student form to **Log in**, and enter these details. The administrator dashboard opens automatically. The password is defined only in the local setup script, which is excluded from the website build. It is not a production administrator credential.

`setup:local` creates/restores this sample administrator and preserves other local records. It does not create PHIs, students, requests or education articles. To deliberately clear **all local demo accounts and records** and return to only the sample admin:

```sh
npm run setup:local -- --reset
```

The reset also removes local approval flags, notifications, activity logs and registration counters. It refuses production project IDs or remote emulator hosts. Do not use it after adding local records you want to keep. Emulator data is normally lost on shutdown unless explicitly exported/imported; run setup again after a fresh start.

Localhost connects only to the `demo-schoolcarelk` emulators and never falls back to production. Use the loopback URL above and synthetic student information. The deployed Netlify site uses `schoolhelthlk-fc5c4` and its Netlify backend. A plain static server on a LAN address does not supply that backend; use localhost for the demo. The Firebase SDK and fonts load from public CDNs, so internet access is needed.

## Administrator: add a PHI

1. Sign in as administrator.
2. Click **Add PHI** on the dashboard, or open **PHIs → Add PHI**.
3. Enter the officer's name, email and an initial password of at least 10 characters.
4. Click **Add PHI**. Share those login details privately with the intended officer.
5. The PHI can immediately log in with that email/password. The admin remains signed in while creating the account.

The first active PHI automatically receives physical-health requests, including requests that were waiting for an officer. Additional PHIs do not replace the receiving officer automatically. Use **Receiving officers** to change who receives future requests; existing assigned records keep their assignment. No school name, code or area selection is needed.

## Administrator: approve students

1. Open **Approve students** from the dashboard or navigation.
2. Search for the student and review their details using **View**.
3. Click **Approve** beside the intended account and confirm.
4. The student can now send requests. Their open dashboard updates when approval changes; refreshing or signing in again also loads the latest status.

New students can sign in before approval, but cannot submit requests or the questionnaire. Approval is enforced by the backend. Public registration cannot assign a role or approve an account, and PHIs cannot approve students.

In **User management**, **Remove approval** blocks new requests while preserving the student's earlier records. **Deactivate** blocks account access. These are separate actions. You can edit student details, generate password reset links and manage existing staff. Creating another administrator through the dashboard/backend is disabled for this single-school setup.

## Administrator: enable emotional wellbeing support

The student message saying no wellbeing officer is available is separate from student approval. If there is no health officer yet, use **Add PHI** first.

1. Open **PHIs** or **User management**, then **Edit** the intended MOH, PHM or PHI.
2. Keep the account active, tick **Approved for emotional wellbeing support**, and **Save**.
3. Saving enables emotional intake and assigns that officer if there is no valid receiving officer. An existing valid recipient is preserved; use **Receiving officers** to change it.
4. An approved student can now open the feelings/support form without refreshing the page. If an officer was approved before this update, save their checked approval once to complete service setup.

This checkbox authorizes a health officer to handle wellbeing requests; it is hidden on student, administrator and child-protection accounts. Students use their normal account approval. Removing an officer's wellbeing permission or deactivating the receiving officer blocks new wellbeing requests until an eligible recipient is configured. Earlier cases retain their assignments. Safeguarding approval remains separate.

## Administrator: save health education

1. Open **Education content** and enter an article code using letters A–Z, numbers, hyphens or underscores (up to 80 characters).
2. Choose a category, then complete the title and content in **Sinhala, English and Tamil**. All three versions are required.
3. Enter the professional review reference. Publish only content reviewed by an appropriate health professional.
4. Select **Publish approved content** to show the article to students, or leave it unchecked to save a draft.
5. Click **Save**. The message beside the button confirms whether the article was saved as a draft or published. Errors appear there too; your entered text stays available for correction.

Students read published articles under **Health education**. To update an article, use its same article code and enter the complete revised content. Refreshing the editor clears the form, so keep the article code and source text for later updates.

## Students and PHIs

Students select **Student registration**, then enter name, admission number, grade (1–13) and a password of at least 10 characters. Email, contact phone and Grama Niladhari division are optional. Wait for administrator approval before sending requests.

For later login, use the supplied email, or the admission number if no email was supplied. Existing students should use their original accounts. Registration rejects an existing email or admission number, including an admission number entered with different capitalisation or another email. Use the existing account and password reset instead. This also checks older student profiles that have no approval flag yet; the administrator can approve the existing account from **Approve students** without registering it again.

Approved physical-health requests are saved even if no PHI has been added yet; the student sees that the request is waiting for an officer. The first PHI receives those waiting requests automatically. PHIs can open their assigned requests, read details, update status and reply. Students follow progress in **My requests** and **Notifications**.

Student records remain private to their owner and authorized officers. Administrators manage accounts and routing but do not receive medical-case access. Emotional support needs an active, approved receiving officer (see below). Safeguarding retains its separate authority-approval and authorized-officer requirements. Local setup does not enable either workflow.

Other administrator tools remain available for reviewed health education, generic notifications and password recovery. Admission-only accounts use an internal login email ending in `@schoolcare.invalid`; it cannot receive email, so the administrator must deliver a generated reset link privately to the verified student. For ordinary email accounts, use **Reset password**. The local Auth emulator prints recovery links instead of sending email.

## Try the student dashboard and talking guide

1. Register a student, then use **admin@test.com / 1234567890** locally to approve that account.
2. Sign back in as the student. Choose **Let’s talk**, or tap a face to begin with that answer.
3. The guide reads one question at a time. Use **Sound on/off** and **Listen again** to control the audio. A replay also turns sound back on.
4. Tap an answer, use **Next**, and choose a health topic. You can type more or leave optional answers blank. **Back** lets you revisit a step.
5. Review and change answers, then press **Send my request**. Nothing is submitted before this step. Check the saved request in **My requests**.

Choosing **No** to having a health problem finishes the check-in without sending a request. Leaving the chat clears its unsent answers. Mood faces start the questionnaire; they are not a separate mood-tracking database. The body, feelings, safety, education and request links still use the existing workflows and approval rules.

All screens share the school crest palette: a #180B0D → #410E14 burgundy background, #251316 panels, #351B20 cards, #BE0101 school red actions, and #F2FF00 yellow accents. The palette is defined in `css/main.css` and used by the existing shared styles. Layout, typography, language text and flag colours are unchanged. Student controls retain their animations and add subtle hover/press feedback. The animated robot blinks, waves and shows speaking activity during playback. Home buttons return directly to the student dashboard; selecting a language while signed in returns there immediately without refreshing.

The animated character is a guided questionnaire, not an AI medical adviser or a live clinician. The health dropdown offers hair/scalp concerns, skin concerns, pain/discomfort, feeling unwell, another concern, and unsure. The same six topics appear in the direct form and guided questionnaire; the earlier three topic cards are removed. Animations respect the device's reduced-motion setting.

Fixed voice recordings are included in `assets/voice/` for Sinhala, Tamil and English. The browser plays these files from this website; it never sends student names or answers to a speech service. The character moves its mouth only while playback is actually running. If a recording fails, the app can use a matching **device-local** voice. A visible message explains blocked/unavailable audio, and the question stays readable. Tap **Listen again** if the browser blocks the first playback; also check your device volume and browser-tab mute setting.

The optional maintainer command `node scripts/generate-voice.cjs` regenerates recordings from fixed public translation strings, using the speech source in the original standalone HTML. It needs network access, `curl` and `ffmpeg`; normal builds do not. If spoken prompts change, regenerate the clips and check pronunciation with a fluent speaker before release.

## Troubleshooting

| Problem | Action |
| --- | --- |
| Port 9099/8080/5001 or 4173 is taken | Use the already-running emulator/preview, or stop it with Ctrl+C in its terminal before starting another. |
| Login or registration service unavailable | Keep both terminals running, confirm all three emulators started, and refresh the loopback URL. |
| Awaiting approval | Use the admin's **Approve students** view. No school assignment is required. |
| Request waiting for an officer | Add a PHI, or select an active officer under **Receiving officers**. |
| Forgotten sample admin password | Run `npm run setup:local` to restore `admin@test.com` / `1234567890`. |
| Too many registration attempts | Wait for the retry time. For disposable local data, `setup:local -- --reset` clears counters along with all other demo data. |
| Emotional support unavailable | Edit an active MOH/PHM/PHI, approve wellbeing support and save. Check **Receiving officers**. Adding a PHI alone does not grant wellbeing permission. |
| Safeguarding intake disabled | This retains separate authority approval and authorized child-protection officer routing. |

## Checks, tests and build

```sh
npm run check
npm run build
```

With emulators stopped, `npm test` starts and stops them for the test suite. With them already running:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node --test --test-concurrency=1 tests/*.test.cjs
```

With both emulators and preview running, the focused student check uses temporary identities and removes only its own fixtures. It checks layouts, actual audio decoding/playback, approval, review/edit, submission and staff layout and role separation:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npm run test:student
```

The broader browser suite below creates and modifies demo data:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npm run test:browser
```

**Tests use disposable demo data and include a full local reset.** Browser tests create synthetic accounts and enable demo sensitive-workflow flags. Afterwards, use `npm run setup:local -- --reset` to leave only the sample administrator again. Google Chrome is used for browser checks (`CHROME_BIN` can override its path); screenshots go into a temporary directory, not `test-results/`.

The build writes only `index.html`, `css/`, `js/` and `assets/` to `dist/`. Netlify installs the backend dependencies, checks the source and runs this build, publishes `dist/`, and bundles `netlify/functions/` separately. Backend source, setup scripts, test credentials, tests and backups are excluded from the public static folder.

## Existing production project

The original Firebase project `schoolhelthlk` and its Netlify site have not been modified. The source now targets the owner's new project `schoolhelthlk-fc5c4`. No cloud rules, credentials, accounts or site have been deployed automatically. The sample administrator is never automatically created on production. Follow the handover steps above for the new deployment.

An authorized operator can bootstrap the single production administrator from a verified existing Auth UID using trusted Application Default Credentials (ADC), with emulator environment variables unset:

```sh
node scripts/bootstrap-admin.cjs --project=schoolhelthlk-fc5c4 --uid=VERIFIED_EXISTING_AUTH_UID
```

This is a dry run; add `--apply` only after identity verification and approval. It preserves the UID and refuses a second bootstrap. Do not put service account keys or administrative credentials in frontend files.

Before release, back up existing accounts/data and review actual Auth settings, rules, indexes, IAM, recovery delivery and deployment prerequisites. Existing production accounts/records need a reviewed migration to the single-school scope and explicit student approval. The preserved `scripts/migrate-legacy.cjs` accepts an operator-reviewed mapping (`--project`, `--mapping`, dry run unless `--apply`); do not use a local reset to migrate production. The `scripts/approve-workflow.cjs` tool remains available for operator-recorded workflow approval; normal wellbeing activation now happens when the administrator approves an eligible active officer. Deploying Firebase or Netlify remains a separate approved action.

## Project files

- `index.html`, `css/`, `js/`, `assets/`: existing application and extended workflows.
- `partials/`: reference fragments synchronized with the main page.
- `functions/`: shared trusted backend, permissions policy, Firebase emulator entry point and Netlify HTTP adapter. A fixed internal school scope preserves existing record/rule structure without exposing school choices.
- `netlify/functions/`: deployed Netlify server entry point, separate from the public website files.
- `firestore.rules`, `firestore.indexes.json`, `storage.rules`: Firebase configuration.
- `scripts/`: local setup/reset, preview/build and operator tools.
- `tests/`: source regression tests; generated reports are not kept in the project.
- `backups/phase2-original.tar.gz`: preserved original source, excluded from deployment.
