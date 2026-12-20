# De Mol quiz

A weekly "Wie is de mol?" quiz. React, Vite and Mantine on Vercel, with Firebase
Auth and Firestore. Runs on free tiers only.

## How it fits together

- The browser reads and writes Firestore directly, guarded by `app/firestore.rules`.
- Scoring happens in one Vercel function, `app/api/submit-answer.ts`, so players
  never receive the correct answers.
- Admins are accounts with the `admin: true` custom claim.

```
app/
  api/             the Vercel function
  seed/            emulator test data
  migrate/         one-off MongoDB -> Firebase
  src/data/        one file per collection: types and refs
  src/services/    one file per collection: operations
  src/global/      Firebase setup, auth, localization
  tests/  e2e/     rules, scoring and migration tests; browser tests
api/               the old Express API, to be removed after the cutover
```

## Development

Needs Node 22+, Java and the Firebase CLI (`npm i -g firebase-tools`).

```sh
cd app
npm install
npm run dev   # emulators, fresh seed data, Vite on :4000
```

Seeded logins (password `password!`): `admin@seed.dev`, `ada@seed.dev`,
`grace@seed.dev`, `alan@codifly.be`.

| Command (in `app/`) | What it does |
|---|---|
| `npm test` | rules, scoring and data mapping tests |
| `npm run test:e2e` | browser tests (first time: `npx playwright install chromium`) |
| `npm run test:migration` | migration against a temporary MongoDB |
| `npm run lint` / `validate:types` / `build` | static checks |

The test commands start their own emulators, so stop `npm run dev` first.

## Deployment

Vercel project root is `app/`. Environment variables:

- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
  `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`,
  `VITE_FIREBASE_APP_ID`: the web config from the Firebase console.
- `VITE_ISACTIVE`: `true` to let visitors reach the login page.
- `FIREBASE_SERVICE_ACCOUNT`: the service account key JSON (secret, never `VITE_`).

`VITE_API_ORIGIN` is no longer used.

Rules and indexes: `firebase deploy --only firestore` from `app/`.

## Cutover from MongoDB

1. Firebase console (`de-mol-quiz`): enable Email/Password, set the minimum
   password length to 8, create Firestore in `europe-west1` (permanent), add the
   Vercel domain under authorized domains, create a service account key.
2. Deploy rules and indexes, and wait for the indexes to finish building.
3. From `app/`, with `MONGO_CONNECTION` and `GOOGLE_APPLICATION_CREDENTIALS` set:

   ```sh
   npm run migrate -- --dry-run         # counts and blockers, writes nothing
   npm run migrate -- --prod
   npm run migrate -- --prod --verify
   ```

   Check the dry run's `withoutSeason` and `legacyScores`: that data goes to
   season 1. Never rerun the import after people start using the new app, it
   overwrites accounts and scores.
4. If this season's mole bonus was already applied by hand, create
   `moleAwards/{season}` so it cannot be applied again.
5. Set the Vercel variables and deploy.
6. **Log in with a real migrated account.** The emulator cannot check imported
   password hashes, so this is untested until now. Also open the scoreboard and
   admin page once: the emulator does not enforce indexes.
7. Stop the old API. Leave MongoDB untouched as a fallback.

Backups made by the migration (`app/migrate/backup/`) contain password hashes.
Delete them once you no longer need them.

## License

This project is licensed by me, Lennert :D
