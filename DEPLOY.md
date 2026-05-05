# Share Your Assets — Deployment Guide
## From zero to live in ~30 minutes, no coding required after this

---

## STEP 1 — Create your Supabase project (free)

1. Go to **https://supabase.com** → Sign up (free)
2. Click **New project**
   - Name: `share-your-assets`
   - Database password: create a strong one and save it
   - Region: **US East (N. Virginia)** — closest to Kansas City
3. Wait ~2 minutes for the project to spin up

### Set up the database
4. In your Supabase project, click **SQL Editor** (left sidebar)
5. Click **New query**
6. Open the file `supabase/migrations/001_schema.sql` from this project
7. Copy the entire contents and paste into the SQL editor
8. Click **Run** — you should see "Success"

### Get your API keys
9. Go to **Settings → API** (left sidebar)
10. Copy:
    - `Project URL` → this is your `NEXT_PUBLIC_SUPABASE_URL`
    - `anon public` key → this is your `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## STEP 2 — Deploy to Vercel (free)

### Option A: GitHub (recommended)
1. Go to **https://github.com** → Sign up or log in
2. Create a **new repository** → name it `share-your-assets` → public or private
3. Upload all the files from this project to the repository
   - Easiest: drag-and-drop the entire folder in the GitHub web UI
4. Go to **https://vercel.com** → Sign up with GitHub
5. Click **Add New Project** → Import your `share-your-assets` repo
6. In **Environment Variables**, add:
   ```
   NEXT_PUBLIC_SUPABASE_URL     = (paste your Supabase project URL)
   NEXT_PUBLIC_SUPABASE_ANON_KEY = (paste your Supabase anon key)
   ```
7. Click **Deploy** — Vercel builds and deploys automatically (~2 min)
8. Your app is live at `https://share-your-assets-xxxx.vercel.app`

### Option B: Vercel CLI (if you have Node.js installed)
```bash
cd share-your-assets
npm install
cp .env.example .env.local
# Edit .env.local with your Supabase keys
npx vercel --prod
```

---

## STEP 3 — Configure Supabase Auth

1. In Supabase → **Authentication → URL Configuration**
2. Set **Site URL** to your Vercel URL (e.g. `https://share-your-assets.vercel.app`)
3. Add to **Redirect URLs**: `https://your-vercel-url.vercel.app/auth/callback`
4. Save

---

## STEP 4 — Create your admin account

1. Open your live app URL
2. Click **Create account**
3. Select **Admin** role
4. Fill in your name and organization (MARC / EASY Mobility)
5. Sign up — you're in

---

## STEP 5 — Invite pilot participants

Share your app URL with:
- **Asset owners** — they select "Asset owner" role and register their vehicles
- **Renters** — they select "Renter" role and start browsing
- **Drivers** — they select "Driver" role and add their availability

---

## Managing your data (no code needed)

Supabase gives you a **visual table editor** (like a spreadsheet) where you can:
- View all users, vehicles, bookings in real time
- Edit any record directly
- Export data to CSV anytime

Go to **Supabase → Table Editor** to access it.

---

## Costs

| Service | Free tier | Paid |
|---------|-----------|------|
| Supabase | 500MB DB, 50k users, 2GB bandwidth | $25/mo |
| Vercel | Unlimited deploys, 100GB bandwidth | $20/mo |
| **Total** | **$0** | $45/mo if you outgrow free |

For a pilot with under 100 users, you will not exceed the free tier.

---

## Need help?

Contact Daniel Vásquez — EASY Mobility / MARC Fellow
