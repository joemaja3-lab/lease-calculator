# Quiver Deployment Runbook

The five-stage sequence from concept to live. Stages 1, 4 and 5 (the code) are
complete in this repo. Stages 2 and 3 are dashboard steps that need your
Supabase / Vercel / Anthropic accounts — follow them in order and confirm the
checkpoint at the end of each stage before moving on.

**Milestone 1** = stages 1–4: live URL, working jobs page, working extractor.
**Milestone 2** = stage 5: invite-only login via Clerk.

---

## Stage 1 — GitHub ✅ (done)

The Quiver app lives at the root of this repo. The original lease-calculator
proof of concept is preserved at `legacy/lease-calculator/index.html`.

**Checkpoint:** merge the deployment branch to `main` so Vercel deploys it.

---

## Stage 2 — Supabase

1. Go to [supabase.com](https://supabase.com) → **New project**
   - Name: `quiver` (any region close to Sydney, e.g. `ap-southeast-2`)
   - Set a strong database password (store it in your password manager)
2. When the project finishes provisioning: **SQL Editor** → **New query** →
   paste the schema from [README.md § Set up your Supabase database](./README.md#3-set-up-your-supabase-database) → **Run**
3. Capture two values from **Settings → API**:
   - **Project URL** → this is `VITE_SUPABASE_URL`
   - **anon public** key → this is `VITE_SUPABASE_ANON_KEY`

**Checkpoint:** in Supabase → **Table Editor** you can see empty `jobs` and
`listings` tables.

> **RLS note:** the tables have no row-level security. That's acceptable while
> you're the only user, but **before inviting the team (stage 5)** run
> `alter table jobs enable row level security;` (and the same for `listings`)
> plus policies allowing authenticated access. Until then, don't share the
> anon key beyond the app config.

---

## Stage 3 — Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import
   `joemaja3-lab/lease-calculator`
   - Framework preset should auto-detect **Vite** (build `vite build`, output `dist`)
   - If this repo is already connected to the old proof-of-concept project,
     either reuse that project (clear any build-command overrides in
     Settings → Build & Development so the Vite preset applies) or create a
     fresh project — fresh is simpler.
2. Before the first deploy, add **Environment Variables** (all environments):

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | from stage 2 |
   | `VITE_SUPABASE_ANON_KEY` | from stage 2 |
   | `ANTHROPIC_API_KEY` | from [console.anthropic.com](https://console.anthropic.com) → API Keys (needed for stage 4; add it now to avoid a second deploy) |

3. **Deploy** and open the live URL.

**Checkpoint:** the jobs page loads on the live URL, **+ New Job** creates a
job, and after a refresh the job is still there (DB read/write confirmed).
If jobs don't persist, re-check the two Supabase env vars and redeploy.

---

## Stage 4 — API proxy / extractor

The code is already in place: `api/ai.js` is a Vercel serverless function that
holds the Anthropic key server-side (model `claude-sonnet-4-6`, 60s max
duration), and the frontend calls `POST /api/ai`. Nothing Anthropic-related
ships in the browser bundle anymore.

1. Confirm `ANTHROPIC_API_KEY` is set in Vercel (stage 3, step 2) and the
   latest deploy happened after it was added.
2. On the live URL: open a job → **Paste Text** → paste a real listing
   (an agent email or a copied listing page works) → **Extract Listing Data**.

**Checkpoint:** the extraction table renders with fields populated and
confidence badges shown, and **Save to Job** writes the row (visible in
Supabase → Table Editor → `listings`).

Common failures:

| Symptom | Fix |
|---|---|
| "ANTHROPIC_API_KEY is not configured on the server" | Add the env var in Vercel and redeploy |
| "The server AI key was rejected" | Key typo / revoked — mint a new key in the Anthropic console |
| "Could not load extraction prompt" | `public/prompts/listing-extraction-v2.txt` missing from the deploy — check the build output |

**🎉 Milestone 1 complete** when this checkpoint passes.

---

## Stage 5 — Clerk (milestone 2)

The auth code is already built (`src/main.jsx`): the app requires sign-in
whenever `VITE_CLERK_PUBLISHABLE_KEY` is set, and runs open when it isn't.

1. Go to [clerk.com](https://clerk.com) → **Create application**
   - Name: `Quiver`; enable Email (and Google if you want)
2. Make it invite-only: **Configure → Restrictions → Sign-up mode → Restricted**
3. Invite yourself (and later the team): **Users → Invite**
4. Copy the **Publishable key** from **Configure → API Keys**
5. In Vercel → Settings → Environment Variables add
   `VITE_CLERK_PUBLISHABLE_KEY` = that key, then **redeploy**
   (VITE_ vars are baked in at build time — a redeploy is required)

**Checkpoint:** the live URL now shows a sign-in screen; logging in with your
invited account lands on the jobs page; an un-invited email cannot sign up.

**End state reached:** a live URL where you log in and run the extractor
against real listings.

> Before the team actually starts using it, enable Supabase RLS (stage 2 note).

---

## Local development

```bash
npm run dev     # UI + Supabase only; /api/ai is not served by Vite
vercel dev      # full stack including /api/ai, reads .env.local
```
