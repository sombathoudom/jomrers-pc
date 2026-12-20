# Jomrers PC

A private, single-owner sales and invoice app. Record and edit sales for PCs, laptops, monitors, and other items, track gross profit, and print to PDF or download a PNG with the Jomrers PC logo. Amounts use USD. The dashboard defaults to the current month and filters totals and recent sales by month or by an inclusive sale-date range.

Use **Expenses** to record, edit, or delete business spending by date and category. The Overview shows **Net profit** as gross profit minus expenses dated within the selected period. This does not change the gross profit of an individual sale.

React, Vite, Tailwind CSS, and shadcn/ui run the frontend. Cloudflare Pages Functions handle authentication and sales requests; Neon provides Postgres and managed Better Auth. Both services have free plans.

## 1. Prepare Neon

1. Create a Neon project and run [`database/schema.sql`](database/schema.sql) in its SQL Editor. Use the same branch and database for the app and Auth.
2. Enable **Better Auth**, enable email/password login, and copy the **Auth Base URL** from the Neon Console. Leave localhost access enabled while setting up.
3. Create your one owner account. If you already have a working email/password account on that branch, use it. Otherwise, while email/password sign-up is enabled, run the following once in PowerShell. It prompts for the password without displaying it and prints the new user's ID:

   ```powershell
   $authUrl = (Read-Host 'Neon Auth Base URL').TrimEnd('/')
   $email = Read-Host 'Owner email'
   $password = Read-Host 'Owner password' -AsSecureString
   try {
     $body = @{
       name = 'Jomrers PC'
       email = $email
       password = [System.Net.NetworkCredential]::new('', $password).Password
     } | ConvertTo-Json -Compress
     $owner = Invoke-RestMethod -Method Post -Uri "$authUrl/sign-up/email" `
       -Headers @{ Origin = 'http://localhost:5173' } -ContentType 'application/json' -Body $body
     $owner.user.id
   } finally {
     Remove-Variable body, password, owner -ErrorAction SilentlyContinue
   }
   ```

   If email verification is enabled, complete it before signing in. You can also look up the ID in **Auth → Users** or in the `neon_auth.user` table. Disable email/password sign-up after setup if available in your Auth configuration. The app itself provides no signup route and only grants access to the configured owner ID.
4. In PowerShell, run `Copy-Item .env.example .dev.vars` if you don't already have a `.dev.vars` file. Fill in the Postgres connection string, Auth Base URL, and owner ID. For `NEON_AUTH_COOKIE_SECRET`, generate a random value with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

   Keep `.dev.vars` local. Use a separate generated cookie secret for production. To test creating sales without changing live records, use the connection string and Auth settings from a separate Neon branch.

## 2. Run locally

Use Node.js **26.15.1** (`.nvmrc`) and Yarn **4.19.0** (`package.json`). With NVM for Windows, select Node with `nvm install 26.15.1` and `nvm use 26.15.1`. To make Yarn available, run `npm install --global corepack` followed by `corepack enable` if needed. You can also run `npx --yes --package=@yarnpkg/cli-dist@4.19.0 yarn <command>` without installing Yarn globally.

```powershell
yarn install --immutable
yarn preview
```

Open `http://localhost:8788` and sign in with the owner account for the Neon branch in `.dev.vars`. Wrangler builds the frontend and runs the Worker locally. Leave **localhost access** enabled in Neon Auth for this branch.

For frontend hot reload, leave `yarn preview` running, run `yarn dev` in a second terminal, and open `http://localhost:5173`. Vite forwards `/api` requests to the local Worker. Run `yarn test` to check the sales calculations.

## 3. Deploy

If you already have a deployed app, rerun [`database/schema.sql`](database/schema.sql) in the Neon database referenced by `DATABASE_URL` before deploying. It adds missing fields and the expenses table while preserving existing records.

### Cloudflare Workers

If the setup screen shows a **Deploy command** field, use the existing Workers project:

| Setting | Value |
| --- | --- |
| Project name | `jomrers-pc` (matches `wrangler.worker.jsonc`) |
| Build command | Leave blank; Wrangler runs the build |
| Deploy command | `yarn wrangler deploy --config wrangler.worker.jsonc` |
| Root directory | Repository root |

The deploy command builds the frontend into `dist` and bundles the API under `functions/`. Leave preview builds off unless you configure a separate Neon branch and its secrets for testing.

Add `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, and `OWNER_USER_ID` to the Worker's **runtime Variables and Secrets**, outside the Builds settings. Store the database URL and cookie secret as encrypted secrets. Add the exact deployed origin (for example, `https://jomrers-pc.<your-subdomain>.workers.dev`) in **Neon → Auth → Configuration → Domains**.

### Cloudflare Pages

1. Push the project to GitHub. In **Workers & Pages → Create application**, choose **Continue to Pages** (or **Get started** under Pages), then **Import an existing Git repository**.
2. Use the repository root, build command `yarn build`, and output directory `dist`. Use build system v3 and set `YARN_VERSION` to `4.19.0`; Pages reads the Node version from `.nvmrc`. Pages Git integration deploys automatically.
3. Under **Settings → Variables and Secrets**, set `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, and `OWNER_USER_ID` for the production Functions. Store the database URL and cookie secret as encrypted secrets. No values are needed in the browser build. Leave preview secrets unset unless you have a separate Neon branch for testing.
4. In **Neon → Auth → Configuration → Domains**, add the exact production origin (for example, `https://jomrers-pc.pages.dev`), then deploy and sign in with the owner account.

For PDF, choose **Print / Save PDF** on an invoice and select **Save as PDF** in the browser print dialog. **Download PNG** downloads the white invoice directly. Both exports contain customer-facing information only.
