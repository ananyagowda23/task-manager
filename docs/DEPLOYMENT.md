# Ananya's Room — Production Deployment Guide

All Supabase infrastructure is already live and verified:
- **Database:** 21 tables, 37 RLS policies, 12 `updated_at` triggers, seeded reference data (10 Mochi items, 7 learning tracks, 80 topics, 59 prerequisites).
- **Private Storage buckets:** `vision-board` and `avatars` (`public=False`, 5 MB limit, image MIME types only, full signed upload/download/delete round-trip verified).
- **Backend deploy config:** `render.yaml`
- **Frontend deploy config:** `frontend/vercel.json`

---

## 1. Push Code to GitHub
Before deploying, confirm no secret `.env` files are tracked:
```powershell
cd ananyas-room
git status
git add .
git commit -m "Connect frontend & backend, configure Storage and deploy manifests"
git push
```
*(Only `.env.example` files should ever be committed. `backend/.env` and `frontend/.env.local` are gitignored.)*

---

## 2. Deploy Backend on Render
1. Go to [Render Dashboard](https://dashboard.render.com) → **New → Blueprint** (or **New → Web Service**).
2. Connect your GitHub repo (`ananyas-room` — Render reads `render.yaml` automatically).
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. Add these **Environment Variables** in Render → **Environment**:
   - `DATABASE_URL` → your Supabase IPv4 **Session Pooler** URI (port `5432`, special chars like `@` URL-encoded as `%40`).
   - `SUPABASE_URL` → `https://uleflptdlwzcsqwaasac.supabase.co`
   - `SUPABASE_ANON_KEY` → your publishable key (`sb_publishable_...`).
   - `SUPABASE_SERVICE_ROLE_KEY` → your secret key (`sb_secret_...`). *(Backend only!)*
   - `CORS_ORIGINS` → `http://localhost:5173` *(you'll update this to your Vercel URL in Step 4!)*
   - `FRONTEND_URL` → your Vercel URL once created.
4. Deploy and confirm `https://<your-render-service>.onrender.com/api/health/db` returns `{"status":"healthy","database":"connected"}`.

---

## 3. Deploy Frontend on Vercel
1. Go to [Vercel Dashboard](https://vercel.com/new) → import the same GitHub repo.
2. Set **Root Directory** to `frontend` (Vite preset + `frontend/vercel.json` are detected automatically).
3. Add these **Environment Variables** (all public-safe!):
   - `VITE_API_BASE_URL` → `https://<your-render-service>.onrender.com` *(no trailing slash)*
   - `VITE_SUPABASE_URL` → `https://uleflptdlwzcsqwaasac.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` → your publishable key (`sb_publishable_...`)
   - *(NEVER add `DATABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` to Vercel!)*
4. Click **Deploy** and copy your live Vercel domain (e.g. `https://ananyas-room.vercel.app`).

---

## 4. Final Production Wiring
1. **Render → Environment:** Update:
   - `CORS_ORIGINS` = `https://ananyas-room.vercel.app` *(comma-separate if keeping localhost for dev: `https://ananyas-room.vercel.app,http://localhost:5173`)*
   - `FRONTEND_URL` = `https://ananyas-room.vercel.app`
2. **Supabase → Authentication → URL Configuration:**
   - **Site URL** = `https://ananyas-room.vercel.app`
   - **Redirect URLs** = add `https://ananyas-room.vercel.app/**` (and `http://localhost:5173/**` for local dev).
3. Trigger a quick redeploy on Render if it doesn't auto-redeploy after changing env vars.

---

## 5. Production Smoke Test Checklist
- [ ] Open your live Vercel URL and confirm zero console/CORS errors.
- [ ] Sign up / sign in via the Account modal → green live-sync dot appears.
- [ ] Log water → refresh page → water level persists from Supabase.
- [ ] Toggle a habit & Tonight reminder → refresh → completion persists.
- [ ] Start, pause, resume, and reset a Study timer session.
- [ ] Mark a Study roadmap subtopic & add a note → refresh → persists.
- [ ] Add & delete a test Internship application.
- [ ] Upload a Vision Board photo → refresh → photo loads via signed URL.
- [ ] Pet Mochi → refresh → pet count / affection persists.
- [ ] Sign out & sign in with a second test email → verify zero data leaks across users.
