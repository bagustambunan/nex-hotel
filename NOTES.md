# Notes

## Task 6

**(a) Deploying only the new function**

```sh
firebase deploy --only functions:reviewSubmission
```

This leaves the other functions and the rules alone. To deploy more than one, list them: `--only functions:reviewSubmission,functions:markPaid`.

**(b) Where a TikTok client secret would live**

In Google Secret Manager. In code I would declare it with `defineSecret('TIKTOK_CLIENT_SECRET')` and bind it only to the function that calls TikTok, with `onCall({ secrets: [tiktokSecret] }, ...)`. It should never reach the web app or git. Locally, the emulator reads it from `functions/.secret.local`, which is git-ignored. This slice doesn't call TikTok yet, so there is no secret.

**(c) Two ops approving the same submission at the same moment**

Both calls go through `transition`, which reads the status and writes the new status plus one audit log inside a single Firestore transaction. Firestore won't let both commit on the same document, so one goes first and the other is retried. On the retry it reads `approved`. Since that is already the status it wanted, it returns `{ changed: false }` and writes nothing, so we end up with one status change and one audit log.

If the second op had pressed reject instead, the retry would find `approved` when it expects `pending`. It fails with `failed-precondition`, and the UI shows "Someone else already changed this submission." `functions/test/transition.test.ts` runs two approves with `Promise.all` and checks that only one audit log is written.

**(d) Two things I would fix with more time**

1. Save the amount and an `approvedAt` on the submission when it gets approved. Right now the export groups by `createdAt` (the seed has no approval time) and uses the campaign's current rate. If someone changes a rate, old payouts change with it.
2. Move the queue filters and pagination into Firestore queries. The ops queue loads every submission and filters in the browser. That's fine for six documents but not for a real month.

## Decisions

The create rule is the core of the security model. A creator can only create a submission with their own uid, status `pending`, `createdAt` equal to the server time, a valid TikTok URL and an open campaign, and no other fields. There are no update or delete rules, so the only way to change a status is through the callables, which use the Admin SDK. Ops can't create submissions. Every one of these checks, except the field whitelist, has a deny case in `tests/rules.test.ts`.

Callables skip the rules, so each one calls `requireOps` before reading its input. It checks the `ops: true` custom claim. The web app reads the same claim, but only to decide which screen to show.

Import goes through a callable because the brief says all other writes go through functions. Export doesn't. Ops can already read every submission, so building the CSV in the browser exposes nothing new.

Imported creators use the lowercased email as the document id. `create()` fails if the document exists, so a second import reports those rows as `alreadyImported` instead of overwriting them.

To make the payout CSV open correctly in Excel, it starts with a UTF-8 BOM so Thai text isn't garbled, uses CRLF line endings and quotes fields when needed. Values that start with `=`, `+`, `-` or `@` get a leading `'` so Excel won't run them as formulas. Months follow Bangkok time (GMT+7), so s4, created on 30 September at 18:30 UTC, lands in October.

I didn't use an i18n library, just two dictionaries and a small `translate` function. The Thai dictionary is typed `Record<Key, string>`, so a missing key fails `tsc`, and `web/test/i18n.test.ts` checks keys and placeholders in both languages. Components store the error key rather than the sentence, so a message already on screen switches language with the toggle.

The root and the web app use different `firebase` versions. The root is on v12 because `@firebase/rules-unit-testing` requires it as a peer dependency. The web app is on v13.

## Cuts and known gaps

- There are no e2e or component tests. The callable tests call each handler with `.run()` against the Firestore emulator, so they skip the HTTP layer and real token verification. I checked the UI by hand.
- Nothing stops the same TikTok URL from being submitted, and paid, twice.
- The export has `creatorId` but no email or name, because emails only exist in Auth.
- The CSV import has no row limit apart from the callable request size. A quoted field containing a newline would shift the line numbers in the error report.
- No routing or pagination. The ops tabs are plain React state.
- Any signed-in user can read campaigns, including `ratePerVideoTHB`, because the creator form needs the list.
