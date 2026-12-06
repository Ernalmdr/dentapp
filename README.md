This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Database and login

Patients, appointments and logins are stored in Postgres (Drizzle ORM + Better Auth).

1. Start a Postgres 16 database, for example:
   ```bash
   docker run -d --name dentapp-db -e POSTGRES_USER=dentapp -e POSTGRES_PASSWORD=dentapp -p 5432:5432 postgres:16
   ```
   For hosting, any Postgres works (Neon, Supabase, RDS…). Pick an EU region for patient data.
2. `cp .env.example .env.local` and set `DATABASE_URL` and `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
3. `npm run db:migrate` to create the tables, then `npm run db:seed` for demo patients and this week's appointments.
4. Run the app and open `/register` to create the first account (the clinic owner).
   After that, sign-up is closed unless `AUTH_ALLOW_SIGNUP=true`.

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

On Vercel, the `vercel-build` script applies pending migrations before `next build`, so connecting a
database (e.g. Neon from the Vercel Marketplace) and setting `BETTER_AUTH_SECRET` is enough.
`BETTER_AUTH_URL` should be the production URL; preview deployments are trusted automatically
(`VERCEL_URL` / `VERCEL_BRANCH_URL` in `src/lib/server/auth.ts`).

Code map: `src/db/` (schema, seed), `src/lib/server/` (auth, data access, server-only),
`src/app/api/` (JSON routes the client pages call), `src/proxy.ts` (redirects signed-out visitors to `/login`).

### Development server

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
