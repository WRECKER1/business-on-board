# Business on Board

Course website with a participant portal and an admin area. Built with Node.js, Express and SQLite.

## See the demo

Install [Node.js](https://nodejs.org) 22.13 or newer, open a terminal in this folder, then run:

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

1. A visitor sends a request from the Pricing page. It appears in **Admin > Requests**.
2. Use **Draft price email** to reply with the fee. Prices are never stored or shown on the site.
3. Choose the modules and cohort, then **Create login**. The participant gets a temporary password and must change it at first login.

Without email settings, the site gives you a ready-made message to send yourself. With the `SMTP_` settings filled in, request alerts and logins are sent automatically.

## Running a cohort

- **Cohorts & scores**: create a cohort, set teams, and enter points for each module in one table.
- **Resources**: add a rule video for each module. Upload to YouTube as *Unlisted*. Anyone who has an unlisted link can still watch it.
- Player rank uses points. Team rank uses the average of its members' points.
- Public standings show first name and last initial. Participants can change or hide their name. Each cohort has a switch to keep standings private.

## Put it online

Use a host that runs Node or Docker and offers a **persistent disk** (for example Render, Railway, Fly.io or a VPS). Static hosts such as GitHub Pages or Netlify will not work, because logins need a server.

- Set the values from `.env.example` in the host's settings, including `SITE_URL` and `TRUST_PROXY=1`.
- Point `DB_PATH` at the persistent disk. Without one, all data is lost at each restart.
- Use HTTPS, run a single instance, and back up the database regularly.

## Edit the text

- Modules, plans, FAQ and press links: `lib/content.js`
- Home, professor and other public pages: `views/public.js`
- Colours: top of `public/styles.css`

Run `npm test` after changes.
