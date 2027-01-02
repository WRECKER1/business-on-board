# Business on Board

Course website with a participant portal and an admin area. Built with Node.js, Express and SQLite (Turso when hosted).

## See the demo

Install [Node.js](https://nodejs.org) 22 or newer, open a terminal in this folder, then run:

```bash
npm install
```

```bash
npm run demo
```

Open http://localhost:3000. The demo uses sample data and saves nothing.

| Login | Email | Password |
| --- | --- | --- |
| Admin | admin@example.com | demo-password |
| Participant | participant@example.com | demo-password |

## Run the real site

1. Copy `.env.example` to `.env` and set `ADMIN_EMAIL`.
2. Run `npm start`. The first start prints a temporary admin password.
3. Log in at `/login`, choose your own password, and set the contact email in **Settings**.

The real site starts empty: no sample people, scores or testimonials.

## How enrolment works

1. A visitor picks one, three or five modules on the Pricing page and sends a request. It appears in **Admin > Requests**.
2. Use **Draft price email** to reply with the fee. Prices are never stored or shown on the site.
3. Choose the modules and cohort, then **Create login**. The participant gets a temporary password and must change it at first login.

Without email settings, the site gives you a ready-made message to send yourself. With the `SMTP_` settings filled in, request alerts and logins are sent automatically.

## Running a cohort

- **Cohorts & scores**: create a cohort, set teams, and enter points for each module in one table.
- **Resources**: add a rule video for each module. Upload to YouTube as *Unlisted*. Anyone who has an unlisted link can still watch it.
- Player rank uses points. Team rank uses the average of its members' points.
- Public standings show first name and last initial. Participants can change or hide their name. Each cohort has a switch to keep standings private.

## Put it online with Vercel

Vercel does not keep files, so the data lives in a [Turso](https://turso.tech) database.

1. **Create the database.** Sign up at Turso and create a database, in Mumbai if offered. Copy its URL (`libsql://...`) and create an access token with read and write access.
2. **Import the site.** In Vercel choose **Add New > Project** and import this repository. Keep the default build settings.
3. **Add environment variables** before you deploy:

   | Name | Value |
   | --- | --- |
   | `TURSO_DATABASE_URL` | the database URL |
   | `TURSO_AUTH_TOKEN` | the access token |
   | `ADMIN_EMAIL` | the email you will log in with |
   | `ADMIN_PASSWORD` | a temporary password, 10 characters or more |

   Optional: `SITE_URL` (your final address), `CONTACT_EMAIL`, and the `SMTP_` settings from `.env.example`.
4. **Deploy**, then log in at `/login`. You will be asked to choose a new password.

If a setting is missing, the site says which one. Redeploy after changing any setting. Every push to `main` deploys again. Preview deployments use the same database if they share these settings, so limit them to Production if you want to keep previews separate.

Vercel's free Hobby plan is for personal, non-commercial use. A paid course needs a Pro plan.

### Other hosts

A normal server or Docker host also works. Run `npm start` with `DB_PATH` on a persistent disk, or use the Turso settings. Set `TRUST_PROXY=1` behind a proxy.

## Edit the text

- Modules, plans, FAQ and press links: `lib/content.js`
- Home, professor and other public pages: `views/public.js`
- Colours: top of `public/styles.css`

Run `npm test` after changes.
