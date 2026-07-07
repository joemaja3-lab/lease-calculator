# Quiver — Tenant Rep Tools

AI-powered listing data extraction for commercial tenant rep teams.

---

## What This Does

1. You paste listing text or upload an agent PDF
2. Claude extracts all listing fields into a structured table
3. You review, edit any Low-confidence fields, and save to the job
4. All listings are stored in Supabase against a client search job

---

## Drop-In Setup (do this once)

### 1. Copy files into your project

Drop these files into a new folder called `quiver`:

```
quiver/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
├── .env.example
├── DEPLOYMENT.md              ← step-by-step deploy runbook
├── api/
│   └── ai.js                  ← Vercel serverless proxy (Anthropic key lives server-side)
├── supabase/
│   └── schema.sql             ← run once in Supabase SQL Editor
├── public/
│   └── prompts/
│       └── listing-extraction-v2.txt
└── src/
    ├── main.jsx               ← Clerk gate (activates when key is set)
    ├── App.jsx
    ├── index.css
    ├── lib/
    │   ├── extract.js         ← calls /api/ai, never api.anthropic.com directly
    │   ├── auth.js
    │   └── supabase.js
    ├── components/
    │   ├── ListingExtractor.jsx
    │   ├── ExtractionTable.jsx
    │   └── ConfidenceBadge.jsx
    └── pages/
        └── JobsPage.jsx
```

### 2. Install dependencies

Open Terminal, navigate to the quiver folder, and run:

```bash
npm install
```

### 3. Set up your environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in your actual keys:

```
ANTHROPIC_API_KEY=          ← from console.anthropic.com → API Keys (server-side only — no VITE_ prefix)
VITE_SUPABASE_URL=          ← from Supabase → Settings → API → Project URL
VITE_SUPABASE_ANON_KEY=     ← from Supabase → Settings → API → anon public key
VITE_CLERK_PUBLISHABLE_KEY= ← from Clerk dashboard (Phase 2 — leave unset for now)
CLERK_SECRET_KEY=           ← from Clerk dashboard (Phase 2 — leave unset for now)
```

> The Anthropic key is deliberately **not** `VITE_`-prefixed: `VITE_` vars are
> bundled into the browser where anyone can read them. The key is only read
> by the serverless function in `api/ai.js`.

### 4. Set up your Supabase database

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

### 5. Run locally

```bash
npm run dev
```

Open `http://localhost:5173` — you should see the Quiver jobs page.

> `npm run dev` serves the frontend only. Extraction goes through the
> `/api/ai` serverless function, which needs Vercel's dev server:
> `npm i -g vercel && vercel dev`. Jobs (Supabase) work either way.

### 6. Deploy on Vercel

Follow **[DEPLOYMENT.md](./DEPLOYMENT.md)** — the exact click-by-click
runbook. Short version: import the repo in Vercel (auto-detects Vite),
add `ANTHROPIC_API_KEY`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`
under Settings → Environment Variables, deploy. Every push auto-redeploys.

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
3. Update the filename reference in `src/lib/extract.js` (line 1: `PROMPT_VERSION`)
4. Push to GitHub

The version is stored with every saved listing so you can track which prompt produced which result.

---

## What's Next (Phase 2)

- [ ] Options list view — see all saved listings per job in a comparison table
- [ ] Export to Excel — download the options list as a formatted spreadsheet
- [ ] Prompt library — saved prompts for other TR tasks
- [x] Clerk login (code built — switches on when Clerk keys are set; see DEPLOYMENT.md step 4)
