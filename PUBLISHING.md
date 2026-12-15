# Publishing Mangrove Go on Cloudflare Free

Cloudflare Pages hosts the React and Vite build on a free `pages.dev` address with managed HTTPS. Only `/api/*`, `/admin` and `/admin/*` run Hono through Pages Functions. Cloudflare D1 stores anonymous badge claims, bilingual park notes and one-hour staff sessions. The pilot can run for Rp0 within [Pages](https://developers.cloudflare.com/pages/platform/limits/), [Functions](https://developers.cloudflare.com/pages/functions/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) free quotas.

## Local checks

Use Node 24 LTS from the project root. These PowerShell commands install the locked dependencies, test the API and quizzes, build the visitor guide and staff QR renderer, and run the offline Chrome tests.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
node offline.test.js
```

`npm.cmd start` serves the pilot at `http://localhost:4173` with `visits.sqlite` and a local `.admin-password`. `MGO_DB_PATH` and `PORT` override the local defaults. The browser tests use a separate in-memory SQLite database. To test the Pages runtime, start a dedicated local D1 instance in one terminal.

```powershell
npx.cmd wrangler d1 migrations apply DB --local --persist-to .wrangler/migration-test
npx.cmd wrangler pages dev dist --ip 127.0.0.1 --port 8788 --persist-to .wrangler/migration-test --binding MGO_ADMIN_PASSWORD=local-test-only
```

Run `node offline.test.js --pages` in a second terminal. It writes sample visits and an MG04 note to the test database. Only use the test password on loopback.

## Connect the production database

1. On Windows, double-click `cloudflare-login.bat` and approve Wrangler in the browser. You can also run `npx.cmd wrangler login` from PowerShell. After sign-in, create the database once. If it already exists, obtain its ID with `npx.cmd wrangler d1 list` and skip creation.

   ```powershell
   npx.cmd wrangler d1 create mangrove-go --location apac --no-update-config
   ```

2. Replace the all-zero `database_id` in `wrangler.jsonc` with the returned ID. Keep the `DB` binding. Run `npx.cmd wrangler d1 migrations apply DB --remote`. This creates the production tables. Local test visits and staff sessions stay on this computer.
3. Commit the configuration to the private source repository. Keep the research documents, `.admin-password`, `.dev.vars`, `.wrangler/`, `.tools/`, `checks/` and SQLite files outside Git. Only files intended for visitors belong in `public/`.

## Deploy from GitHub

1. In Workers & Pages, create a Pages project using Git integration. Grant access to the private `mangrove-go` repository and choose `main` for production. Choose an available project name and match `name` in `wrangler.jsonc` to it.
2. Use the repository root, `npm test && npm run build` as the build command, `dist` as output and `NODE_VERSION=24.21.0` (or a newer 24.x patch). Pages builds `functions/` separately. Set a production secret named `MGO_ADMIN_PASSWORD` in Cloudflare. Staff routes return 404 when it is absent.
3. Record the assigned HTTPS address. Set `MGO_PUBLIC_ORIGIN` to that exact origin, for example `https://mangrove-go.pages.dev` if assigned. The QR sheet defaults to the current request origin. Redeploy after changing settings. Use the production address for signs. Disable preview builds or configure an isolated preview D1 database before accepting branch builds.
4. Future pushes to `main` trigger builds. Apply future D1 migrations before deploying code that needs them. Take a [D1 backup](https://developers.cloudflare.com/d1/best-practices/import-export-data/) before schema changes and keep exports outside the repository.

## Check the live guide

- Check `/api/notes` returns JSON. Sign in at `/admin`, publish a bilingual note, check the plant profile and open `/admin/qr`. Confirm the 24 codes point to the permanent origin. Print one test code first.
- Open the site over HTTPS on Android and iOS. Allow camera access. Keep the guide open until **Siap offline** or **Ready offline** appears. The first visit saves about 7 MB including the 24 plant profiles, 30 photos, scanner, quizzes and 48 audio tracks.
- In airplane mode, reopen in the same browser, scan MG04 twice, play its story and finish a ten-question quiz. Expect one plant badge and one challenge badge. Starting a new visit keeps earlier uploads queued. Reconnect and verify the counts in the staff overview. Visit progress and offline files are specific to the browser and origin.
- Confirm station locations, names and botanical details with park staff before printing the full set.
