# Deploy Accessibility Navigator to Vercel

The **frontend** (Next.js) can be deployed on Vercel. The **backend** (FastAPI) must be hosted elsewhere (e.g. Railway, Render, Fly.io) and its URL set in Vercel env.

## 1. Deploy frontend to Vercel

### Option A: Vercel Dashboard (recommended)

1. Push your code to GitHub/GitLab/Bitbucket.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repo.
3. **Root Directory**: Click **Edit** and set to **`accessibility-navigator/frontend`** (the folder that contains `package.json` and `next.config.js`).
4. **Environment variables** (Project → Settings → Environment Variables):
   - `NEXT_PUBLIC_BACKEND_URL` = your backend URL (e.g. `https://your-backend.railway.app` or `https://your-app.onrender.com`). **Required** for routes, voice, and barrier report.
   - `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` = your Mapbox public token (optional; without it the map uses OpenStreetMap).
5. Click **Deploy**. Vercel will run `npm install` and `npm run build` in the frontend folder.

### Option B: Vercel CLI

```bash
cd accessibility-navigator/frontend
npx vercel
```

When prompted, set **Root Directory** to `.` (current folder). Add env vars in the Vercel dashboard or with `vercel env add NEXT_PUBLIC_BACKEND_URL` (and optionally `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`).

## 2. Deploy the backend

The frontend calls the backend at `NEXT_PUBLIC_BACKEND_URL` for:

- `POST /api/navigate`
- `POST /api/voice-input`
- `POST /api/report-barrier`

Deploy the **backend** (FastAPI in `accessibility-navigator/backend/`) to a service that runs Python and allows long-running processes, for example:

- **Railway**: Connect the `backend` folder, set build command to use `pip install -r requirements.txt` and start command `uvicorn main:app --host 0.0.0.0 --port $PORT`. Add env vars `NVIDIA_NIM_API_KEY`, `MAPBOX_ACCESS_TOKEN`, etc. from your `.env`.
- **Render**: New Web Service, connect repo, set root to `accessibility-navigator/backend`, build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT`, add env vars.

Then set **`NEXT_PUBLIC_BACKEND_URL`** in Vercel to your backend’s public URL (e.g. `https://your-app.railway.app`).

## 3. CORS

The backend is configured to allow all origins (`allow_origins=["*"]`), so your Vercel frontend can call it without extra CORS setup.

## Summary

| Where        | What to do |
|-------------|------------|
| **Vercel**  | Deploy `accessibility-navigator/frontend`, set Root Directory to that folder, add `NEXT_PUBLIC_BACKEND_URL` (and optionally `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`). |
| **Railway / Render / etc.** | Deploy `accessibility-navigator/backend`, expose port, set `NVIDIA_NIM_API_KEY`, `MAPBOX_ACCESS_TOKEN`, etc. |
| **Vercel env** | `NEXT_PUBLIC_BACKEND_URL` = backend URL. |

After both are deployed, open your Vercel URL; the app will use the deployed backend for navigation, voice, and barrier reporting.
