# Nex submission review

My take on the Nex Entertainment fullstack test. Creators submit TikTok links, ops review them, and at month end ops export the approved ones as a payout CSV. Ops can also import creators from a CSV file. The UI has English and Thai.

Everything runs on the Firebase emulators (Auth, Firestore, Functions) under a fake project id, `demo-nex`. There is no real Firebase project and no secret in the repo.

## Requirements

- Node 24, the same version the functions runtime and CI use.
- Java 21 or newer, for the Firestore emulator.

`firebase-tools` is installed as a dev dependency, so you don't need it globally.

## Install

```sh
npm install
npm install --prefix functions
npm install --prefix web
```

## Run the app

Use three terminals, all from the repo root:

```sh
# 1. build the functions and start the emulators
npm run emulators

# 2. load data/seed.json (it wipes the emulators first, so you can rerun it to reset)
npm run seed

# 3. start the web app
npm --prefix web run dev
```

Open http://localhost:5173 and pick a user on the login screen. The Emulator UI is at http://localhost:4000.

| User | Role |
|---|---|
| `a@example.com` | creator (`creator-a`) |
| `b@example.com` | creator (`creator-b`) |
| `ops@example.com` | ops (custom claim `ops: true`) |

All three use the password `password123`. It only exists in the emulator.

To try the CSV import, log in as ops, open **Import creators** and choose `data/creators-messy.csv`.

The emulator runs the compiled functions in `functions/lib`. If you change a function while it is running, rebuild with `npm --prefix functions run build`, or keep `npm --prefix functions run build -- --watch` open in another terminal.

## Tests, lint and build

```sh
npm test        # starts its own Firestore emulator, runs all tests, then stops it
npm run lint    # eslint on web/
npm run build   # functions and web
```

Stop `npm run emulators` before running `npm test`. Both need port 8080.

What the tests cover:

- `tests/rules.test.ts` checks `firestore.rules` against the emulator.
- `functions/test/` covers `requireOps`, the status transition (including two approves at the same time), the three callables against the emulator, the creator CSV parser and the callable input checks.
- `web/test/` covers TikTok URL validation, the payout CSV, import error text, error mapping and en/th key parity.

A husky pre-commit hook runs lint and build. GitHub Actions runs install, lint, build and test on every push.

## Layout

```
data/            seed.json and creators-messy.csv from the brief
firestore.rules  security rules
functions/src/   reviewSubmission, markPaid, importCreators
scripts/seed.ts  loads seed.json into the emulators
tests/           rules tests
web/src/         React app
```

My answers to task 6, the decisions I made and what I cut are in [NOTES.md](NOTES.md).
