# Quiver — Tenant Rep Tools

AI-powered listing data extraction for commercial tenant rep teams.

> **Deploying from scratch?** Follow [DEPLOYMENT.md](./DEPLOYMENT.md) — it walks the exact
> Supabase → Vercel → API key → Clerk sequence with verification steps.

---

## What This Does

1. You paste listing text or upload an agent PDF
2. Claude extracts all listing fields into a structured table
3. You review, edit any Low-confidence fields, and save to the job
4. All listings are stored in Supabase against a client search job

---

## Project Layout

```
├── index.html
├── package.json
├── vite.config.js
├── vercel.json               ← serverless function config (maxDuration)
├── tailwind.config.js
├── postcss.config.js
├── .env.example
├── api/
│   └── ai.js                 ← POST /api/ai — server-side Anthropic proxy
├── public/
│   └── prompts/
│       └── listing-extraction-v2.txt
├── src/
│   ├── main.jsx              ← Clerk gate (active only when key is set)
│   ├── App.jsx
│   ├── index.css
│   ├── lib/
│   │   ├── extract.js        ← calls /api/ai, parses the extraction JSON
│   │   └── supabase.js
│   ├── components/
│   │   ├── ListingExtractor.jsx
│   │   ├── ExtractionTable.jsx
│   │   └── ConfidenceBadge.jsx
│   └── pages/
│       └── JobsPage.jsx
└── legacy/
    └── lease-calculator/     ← original single-file proof of concept (kept for reference)
```

The Anthropic API key is **server-side only** (`ANTHROPIC_API_KEY`, no `VITE_` prefix).
The browser never sees it — all Claude calls go through the `/api/ai` Vercel function.

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Set up your environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in your actual keys:

```
ANTHROPIC_API_KEY=          ← from console.anthropic.com → API Keys (server-side only)
VITE_SUPABASE_URL=          ← from Supabase → Settings → API → Project URL
VITE_SUPABASE_ANON_KEY=     ← from Supabase → Settings → API → anon public key
VITE_CLERK_PUBLISHABLE_KEY= ← from Clerk dashboard (milestone 2 — leave blank until then)
```

### 3. Set up your Supabase database

Go to Supabase → your project → SQL Editor → paste and run:

```sql
create table jobs (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  search_name text,
  created_at timestamptz default now()
);

create table listings (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs(id) on delete cascade,
  building_name text,
  street_address text,
  suburb text,
  precinct text,
  floor_level text,
  area_sqm text,
  face_rent text,
  incentive text,
  effective_rent text,
  lease_term text,
  car_parking text,
  availability_date text,
  fitout_condition text,
  end_of_trip text,
  nabers_rating text,
  building_grade text,
  agent_name text,
  agent_contact text,
  source_url text,
  tr_notes text,
  prompt_version text,
  confidence_flags jsonb,
  extracted_at timestamptz default now()
);
```

### 4. Run locally

```bash
npm run dev          # UI + Supabase only — /api/ai is NOT served by Vite
```

To exercise the extractor locally you need the serverless function too:

```bash
npm i -g vercel
vercel dev           # serves the Vite app AND /api/ai with your .env.local keys
```

### 5. Deploy on Vercel

- Import this repo in Vercel (framework preset auto-detects **Vite**)
- Add `ANTHROPIC_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` under
  Settings → Environment Variables
- Deploy — every push to `main` auto-redeploys

Full click-by-click instructions with verification at each stage: [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## How To Use

1. Open the app → click **+ New Job**
2. Enter the client name (e.g. "Nestlé Australia") and an optional search name
3. Click the job → you're now in the extractor
4. Choose **Paste Text** or **Upload PDF**
5. Click **Extract Listing Data** — takes 10–20 seconds
6. Review the table — amber rows are Low confidence and need verification
7. Edit any fields directly in the table
8. Click **Save to Job**

---

## Updating the Extraction Prompt

The prompt lives in `/public/prompts/listing-extraction-v2.txt`. When you improve it:
1. Edit the file
2. Rename it `listing-extraction-v3.txt`
3. Update `PROMPT_VERSION` in `src/lib/extract.js` (line 1)
4. Push to GitHub

The version is stored with every saved listing so you can track which prompt produced which result.

The model used for extraction is set server-side in `api/ai.js` (`claude-sonnet-4-6`).

---

## Auth (Clerk)

Auth is built in but **toggled by the env var**:

- `VITE_CLERK_PUBLISHABLE_KEY` unset → the app runs open (solo-use milestone 1)
- `VITE_CLERK_PUBLISHABLE_KEY` set → sign-in is required before anything renders

To switch it on: create a Clerk application, set sign-up mode to **Restricted**
(invite-only) in Clerk → Configure → Restrictions, invite your team, then add the
publishable key in Vercel and redeploy. Details in [DEPLOYMENT.md](./DEPLOYMENT.md).

> Before opening the app to the team, also enable Supabase row-level security —
> see the RLS note in DEPLOYMENT.md.

---

## What's Next (Phase 2)

- [ ] Options list view — see all saved listings per job in a comparison table
- [ ] Export to Excel — download the options list as a formatted spreadsheet
- [ ] Prompt library — saved prompts for other TR tasks
- [x] Clerk login — invite-only access for the team (built; switch on via env key)
