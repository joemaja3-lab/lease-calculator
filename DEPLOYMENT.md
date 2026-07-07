# Quiver Deployment Runbook

All code work is done and verified (build passes; the `/api/ai` proxy is
implemented and tested). What remains are the account-level steps below —
they need your Supabase / Vercel / Anthropic / Clerk logins, so nobody else
can do them for you. Total time: roughly 20–30 minutes for Milestone 1.

**Milestone 1 = steps 1–3** (live URL, working jobs page + extractor).
**Milestone 2 = step 4** (Clerk login). Don't block 1 on 2.

---

## 1. Supabase (~5 min)

1. Go to [supabase.com](https://supabase.com) → **New project** (name it `quiver`).
2. Once provisioned, open **SQL Editor**, paste the contents of
   [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Go to **Settings → API** and copy two values:
   - **Project URL** → this is `VITE_SUPABASE_URL`
   - **anon public key** → this is `VITE_SUPABASE_ANON_KEY`

> No row-level security yet — fine while it's just you. Enable RLS before
> inviting the team.

## 2. Vercel (~10 min)

1. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import
   the `joemaja3-lab/lease-calculator` repo.
2. **Important:** under "Git Branch", deploy from the branch containing
   Quiver (or merge that branch to `main` first — merging replaces the old
   lease-calculator proof-of-concept page at the repo root).
3. Framework preset should auto-detect as **Vite**. Leave build settings
   at their defaults (`npm run build`, output `dist`).
4. Under **Environment Variables**, add exactly three:

   | Name | Value | Exposed to browser? |
   |---|---|---|
   | `ANTHROPIC_API_KEY` | from [console.anthropic.com](https://console.anthropic.com) → API Keys | No — server-side only |
   | `VITE_SUPABASE_URL` | from step 1 | Yes (safe) |
   | `VITE_SUPABASE_ANON_KEY` | from step 1 | Yes (safe) |

5. Click **Deploy** and wait for the build to go green.

## 3. Confirm Milestone 1 works

On the live URL, in order:

1. **DB write:** click **+ New Job**, create a job → it appears in the list.
2. **DB read:** refresh the page → the job is still there.
3. **Extractor:** open the job, paste any listing text (an email or a
   listing page works), click **Extract Listing Data** → a populated table
   comes back in 10–20 seconds.
4. **Save:** click **Save to Job** → in Supabase → Table Editor → `listings`,
   the row exists.

If extraction fails with a 500 mentioning `ANTHROPIC_API_KEY`, the env var
is missing or was added after the deploy — redeploy from the Vercel
dashboard (env changes need a redeploy).

## 4. Clerk — Milestone 2 (~10 min)

The auth code is already built and ships inert. It switches on the moment
the keys exist:

1. Go to [clerk.com](https://clerk.com) → create an application (name it
   `Quiver`; email sign-in is enough).
2. For invite-only access: in the Clerk dashboard go to
   **Configure → Restrictions** and turn **Sign-up mode** to **Restricted**,
   then invite your own email under **Users → Invite**.
3. Copy the **Publishable key** and **Secret key** from **API Keys**.
4. In Vercel → Environment Variables, add both:
   - `VITE_CLERK_PUBLISHABLE_KEY` (browser-safe)
   - `CLERK_SECRET_KEY` (server-side only)
5. Redeploy. The app now shows a sign-in screen, and `/api/ai` rejects
   requests without a valid session token (401).

## Local development

`npm run dev` serves the frontend but not the `/api/ai` function. To run
both locally use Vercel's dev server:

```bash
npm i -g vercel
vercel dev
```

with your keys in `.env.local` (copy from `.env.example`).

## Explicitly deferred (per the deployment brief)

- Row-level security on Supabase (before team access, not before solo use)
- Extraction prompt refinement, HoA/lease Risk-stage testing, new features
