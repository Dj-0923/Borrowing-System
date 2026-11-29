# Account approval with emailed temporary passwords

The account approval flow uses a separately hosted Node.js service and the
Firebase Admin SDK. Submitting a request creates a pending Firestore request,
but does not create a Firebase Authentication user. Only after admin approval
does the service create the sign-in account, generate a temporary password,
and email it to the requester. The approval is rolled back if the email cannot
be sent. Email is sent by a small Google Apps Script web app using Gmail over
HTTPS, so the Render Free service does not need SMTP access. Chat reply pushes
are sent directly by the approval service; the Apps Script poller handles
loan-related pushes and retries, so the Firebase project can remain on Spark.

## Configure Firebase

1. In Firebase Console, enable **Authentication → Sign-in method → Email /
   Password** and create an admin user.
2. From `mobile`, configure the app for project `borrowing-system-lendy`:

   ```powershell
   flutterfire configure --project=borrowing-system-lendy
   ```

   Select the platforms used by the app.
3. Copy the Firebase **Web app** configuration into
   `admin/firebase-config.js`.
4. In Firestore, create `admins/{ADMIN_AUTH_UID}` for the admin user from step
   1, with this document data:

   ```json
   { "role": "admin" }
   ```

   The document ID must be the Firebase Authentication UID.
5. Deploy the Firestore rules from the repository root:

   ```powershell
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes --project borrowing-system-lendy
   ```

   Chat images are compressed to at most 400 KB and stored in their Firestore
   message documents, so image messages remain available on the Spark plan.
   They count toward Firestore's free storage and usage quotas.

   The admin dashboard stores notification read state and received timestamps
   under `meta/{ADMIN_AUTH_UID}/adminNotifications`. The deployed rules restrict
   those records to the matching admin account. User-reported returns enter
   `return_pending` and keep equipment unavailable until an admin confirms the
   return in the Return Verification section. If a report is rejected, the
   admin must provide a reason; the loan remains active and the borrower can
   review the reason and submit another report. The admin profile name and
   photo are published to `publicProfiles/admin` for signed-in users to display
   in the mobile chat; only admins can update that public profile. New user
   messages show an unread badge and highlighted user row in the admin inbox;
   opening the chat marks it as read using
   `meta/{ADMIN_AUTH_UID}/chatReads/{USER_UID}`. Admin chat messages include
   the admin's profile photo so mobile can show it beside each reply. The
   Messages list also provides a three-dot menu to open a user's profile or
   delete that conversation without deleting the user account or loan history.

## Test locally with Firebase Emulator Suite

The local emulators let you test requests and checkout chat messages without
writing to the production Firebase project. From the repository root, start
Authentication, Firestore, and Functions:

```powershell
# Requires Firebase CLI, Node.js 22, and Java 21 or newer.
firebase emulators:start --only auth,firestore,functions
```

In a second terminal, seed a disposable test borrower and equipment item:

```powershell
npm --prefix functions run seed:emulator
npm --prefix functions run verify:emulator
```

In another terminal, run the mobile app against the emulators:

```powershell
Set-Location mobile
flutter run --dart-define=USE_FIREBASE_EMULATORS=true
```

On Android Emulator, the app connects through `10.0.2.2`; web and desktop
targets use `127.0.0.1`. Sign in with `borrower@example.test` and
`LendyLocal123!`. The seeded equipment is `EQ-LOCAL-CAMERA`.

Submit a request in the app. To test checkout, open the Emulator UI at
`http://127.0.0.1:4000`, change that loan's `status` from `pending` to
`approved` in Firestore, then check it out in the app by scanning a QR code
whose value is `EQ-LOCAL-CAMERA`. The local Functions emulator should add the
system message to that borrower's chat and create a checkout notification. The
test verifier checks both and removes its temporary records afterward.
Emulator data and test credentials are local only; do not reuse them in
production.

## Deploy the approval service to Render

The repository includes a Render Blueprint in `render.yaml`.

1. Push the project changes to the GitHub branch you want to deploy.
2. In Render, choose **New → Blueprint**, connect this repository, and select
   that branch. Render reads `render.yaml` and creates the
   `lendy-account-approval` service. Choose the free plan if offered; Render's
   plan availability and limits can change.
3. When prompted, provide:

   | Variable | Value |
   | --- | --- |
   | `FIREBASE_PROJECT_ID` | `borrowing-system-lendy` |
   | `FIREBASE_SERVICE_ACCOUNT_JSON` | The complete JSON for a Firebase service-account key |
   | `GEMINI_API_KEY` | A Gemini API key from Google AI Studio |
   | `ALLOWED_ORIGINS` | The exact admin dashboard origin(s), comma-separated, with no trailing slash |
   | `EMAIL_USER` | The Gmail address owned by the Apps Script sender |
   | `GMAIL_APPS_SCRIPT_URL` | The deployed Apps Script web app URL ending in `/exec` |
   | `GMAIL_SENDER_TOKEN` | A random secret shared with the Apps Script project |

4. To create the service-account key, open Firebase Console → **Project
   settings → Service accounts → Generate new private key**. Store the
   downloaded key securely and enter its complete JSON only in Render's
   environment-variable field. Never commit it, put it in the admin app, or
   share it in chat. Anyone with this key can administer project data.
5. The production dashboard origins
   `https://borrowing-system-lendy.web.app` and
   `https://borrowing-system-lendy.firebaseapp.com` are allowed automatically.
   Add any custom dashboard domain or local web-server origin (e.g.
   `http://localhost:5500`) to `ALLOWED_ORIGINS`, comma-separated. Use exact
   origins with no trailing slash; do not use a `file://` URL. For Flutter web
   development, localhost and loopback origins are also allowed automatically
   for the public account-request and request-status endpoints only.
6. Wait for deployment and copy the service's public HTTPS URL. Open
   `https://YOUR-SERVICE.onrender.com/health`; it should return
   `{"status":"ok"}`.
7. In `admin/firebase-config.js`, set
   `window.LENDY_APPROVAL_API_URL` to the service URL without a trailing slash,
   then publish the updated admin dashboard.

### Configure free Gmail sending

1. Sign in to [Google Apps Script](https://script.google.com/) with the Gmail
   account that should send the temporary-password messages and create a
   project.
2. Replace the starter code with the contents of
   `approval-server/gmail-sender.gs`, then save the project.
3. Generate a long random token locally, for example:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   Keep the output private. In Apps Script **Project Settings → Script
   Properties**, add `LENDY_SENDER_TOKEN` with this value. Add the same value
   to Render as `GMAIL_SENDER_TOKEN`. Never paste the token into chat or commit
   it to the repository.
4. In Apps Script, choose **Deploy → New deployment → Web app**. Set **Execute
   as** to your account, and **Who has access** to **Anyone** so Render can call
   it without a Google sign-in. Deploy, approve the requested Gmail permission,
   and copy the web app URL ending in `/exec`. Do not share that URL with the
   token.
5. In Render's service **Environment** settings, set `EMAIL_USER` to the same
   Gmail address that owns the script and set `GMAIL_APPS_SCRIPT_URL` to the
   deployed `/exec` URL. Remove the old `EMAIL_APP_PASSWORD` variable; it is no
   longer used.
6. Save the environment changes and redeploy the Render service. Apps Script
   uses the Gmail account's sending quota; a free consumer account is generally
   limited to 100 email recipients per day. See the current
   [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas).

If **Anyone** is not available when deploying the Apps Script web app, the
Google account's organization policy may block anonymous access. Use a personal
Gmail account or configure an HTTPS email provider instead.

If Render logs report that the Gmail sender returned an invalid response,
confirm the Apps Script deployment is a **Web app** set to **Execute as: Me**
and **Who has access: Anyone**. After changing the script code, edit the
existing deployment to use a new version, or create a new deployment, then
update `GMAIL_APPS_SCRIPT_URL` in Render if the URL changed. Check the Apps
Script **Executions** page for authorization or Gmail quota errors.

To authorize Gmail sending explicitly, select `authorizeGmailSender` in the
Apps Script editor's function dropdown and click **Run**. Approve the Gmail
permission prompt. A successful execution logs the remaining daily recipient
quota. Then update the web app deployment to the latest code version and
redeploy Render.

The Admin dashboard chatbot has been removed. `GEMINI_API_KEY` is used by the
mobile Fabii assistant and must never be added to dashboard JavaScript.

The free Gemini tier has usage limits, and Google may use unpaid-service
prompts to improve its products. Do not include personal or confidential
details in a question. Review Google's current [Gemini API terms](https://ai.google.dev/gemini-api/terms)
and [pricing and free-tier limits](https://ai.google.dev/gemini-api/docs/pricing)
before enabling it. If the key is missing or the free quota is exhausted, the
existing local answers continue to work, but questions requiring AI will show
an error.

### Mobile borrower assistant

The Browse screen's AI Assistant button uses the separate
`POST /borrower-assistant` endpoint on the approval service. Deploy the updated
`approval-server` to Render before expecting the mobile assistant to work; the
existing service URL is already configured in the app. The endpoint requires a
valid Firebase ID token and an active student or faculty account, limits
questions to 200 characters, and applies a per-account request limit.

Gemini receives the sanitized question and allowlisted equipment facts
(name, category, code, location, status, and supported descriptive fields) so
it can answer natural-language inventory questions. Images, account profiles,
and individual loan records are not sent to Gemini. The service derives item
statuses from Firestore and validates every returned item ID against the
inventory before showing item cards. Request buttons open the existing request
form and are enabled only for available items. Questions about the user's
profile read only `accounts/{uid}` for the verified Firebase token; questions
about requests and due dates read only loans whose `borrowerUid` matches that
user. The assistant understands English, Filipino/Tagalog, and Taglish and
aims to answer in the language and style of the question. Unrelated questions
receive a message explaining the assistant's Lendy-only scope rather than a
generated answer. When Gemini is not configured or unavailable, limited
keyword matching is used for supported inventory and account questions. The
mobile borrower assistant is separate from the Admin dashboard.
Profile summaries may include the signed-in user's saved contact and student
details, but never expose passwords, internal authentication IDs, or raw image
data.

The service account must be able to manage Firebase Authentication users,
read/write Firestore, and send FCM messages (`roles/firebasecloudmessaging.admin`).
Grant only the permissions needed for those tasks. The service handles
admin-approved account activation and confirmed full-account deletion,
including linked loan and account-request records.

## Enable mobile notifications without Blaze

The mobile app registers its FCM device token in Firestore. Admin and Fabii
chat replies send an FCM push directly through the approval service after the
message is saved; the push contains the reply text. Admin loan-request and
return decisions also request a direct push immediately after the Firestore
status update is saved. The Google Apps Script poller retries pending chat and
loan pushes if direct delivery fails, and handles loan deadline reminders.
Firebase Cloud Functions are not required for this setup.

### Configure the Apps Script poller

1. Create a **separate** Apps Script project at
   [script.google.com](https://script.google.com/). Do not replace the Gmail
   sender project; the notification poller uses a different purpose and
   permissions.
2. Copy `approval-server/push-notifications.gs` into the new project's
   `Code.gs`. In **Project Settings**, enable **Show "appsscript.json"
   manifest file in editor**, then replace the manifest contents with
   `approval-server/push-notifications.appsscript.json`.
3. Keep the script's time zone set to `Asia/Manila`. In **Project Settings →
   Script Properties**, add:

   | Property | Value |
   | --- | --- |
   | `FIREBASE_PROJECT_ID` | `borrowing-system-lendy` |

4. In Google Cloud Console for `borrowing-system-lendy`, enable the **Cloud
   Firestore API** and **Firebase Cloud Messaging API**. The Google account
   that owns the script and its trigger needs permission to read/write
   Firestore and send FCM messages. Grant `Cloud Datastore User`
   (`roles/datastore.user`) and `Firebase Cloud Messaging API Admin`
   (`roles/firebasecloudmessaging.admin`), unless that account already has an
   equivalent project role. Keep access to the Apps Script project limited to
   trusted project owners; it can access borrower records and device tokens.
5. In Apps Script, select and run `authorizeLendyNotificationAccess` once.
   Review and accept the requested Google API permissions. Then run
   `installLendyNotificationPoller` once. It creates a five-minute trigger and
   records a start cursor so old chat and loan updates are not replayed.
6. Deploy the latest `approval-server/` changes to the existing Render
   service. It sends Admin and Fabii chat pushes as part of the chat request;
   failed or pending chat pushes remain eligible for Apps Script retry. The
   Render service can sleep between requests, so its wake-up can still add
   delay to the first reply after inactivity.

The root `firestore.indexes.json` config preserves the normal collection
indexes and adds collection-group indexes for `notifications.pushStatus` and
`messages.createdAt`, used by the poller's pending-delivery retry and admin
chat scan. Deploy Firestore indexes after changing that configuration; the
poller cannot run its other notification scans until the indexes are ready.

The poller checks every five minutes, so loan-status pushes and fallback chat
pushes can be delayed by several minutes. Normal Admin/Fabii chat pushes are
sent directly through Render after the message is saved. Due reminders are
checked on the first poll after the Manila date changes for both hour- and
day-based loans; grouped items with the same request are combined into one
notification. Active loans due today or already overdue continue to receive a
daily reminder until returned. This is best-effort, not an exact-midnight
guarantee. The poller is a separate Apps Script project, so copy updates to
`approval-server/push-notifications.gs` into its `Code.gs`; Render deployment
does not update that project. Apps Script and FCM may also delay execution or
delivery. FCM requires internet access; an offline device may receive a push
after it reconnects. Android's system force-stop prevents delivery until the
app is opened again.
Apps Script quotas still apply; a personal Google account currently has a
90-minute daily limit for time-driven trigger runtime.

When the app is in the foreground, eligible FCM alerts appear in the phone's
notification shade unless the user is already viewing the relevant page. When
the app is in the background or closed, Android/iOS displays the FCM
notification payload directly. Account-request decisions are tracked in the
app while pending and delivered through email after approval; they do not
generate push alerts.
Opening Loans or Notifications clears the corresponding navigation badge by
marking feed entries as seen; they remain highlighted until explicitly read.

## What users and admins will see

- A requester submits their details. The pending request is saved in Firestore,
  while the email remains absent from Firebase Authentication.
- The mobile app checks request status using a private status token saved on
  that device; the requester does not need a Firebase sign-in while waiting.
- When an admin approves the request, the service creates the Firebase
  Authentication user and active account, marks `mustChangePassword: true`,
  generates the temporary password, and emails it to the requester. The app
  can also display the password after email delivery is confirmed.
- The first successful sign-in opens **Set new password** before the
  homepage. Returning users who already changed their password go straight to
  the homepage.
- After the new password is set, the app deletes the requester-only temporary
  credential document.
- If email delivery fails, the service removes the new account and returns the
  request to pending so the admin can retry approval after fixing email
  settings.
- When an admin rejects a request, the service deletes its Firestore request
  and releases the email lock. Since no Authentication user was created for a
  pending request, the same email is available for a new request.

Firestore rules let admins manage account requests; requesters use the
approval service and their device-local status token instead of reading
pending request documents directly. Legacy rejected requests are cleaned up
through the approval service, including removal of any old linked sign-in
account.

When an admin permanently deletes an account, the approval service disables
the account first, then removes its Firebase Authentication user, account
profile, linked loan records, notifications, device registrations, related
account requests and their temporary credentials, and request-email locks.
If cleanup is interrupted, the account remains disabled so the admin can retry
the delete action.

Firebase Authentication and Firestore remain subject to Spark quotas. Render
is a separate service and has its own plan limits and availability.
