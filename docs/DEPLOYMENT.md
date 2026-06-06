# Deployment Guide

## Frontend on Vercel

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Set framework to `Vite`.
4. Set build command to `npm run build`.
5. Set output directory to `dist`.
6. Add environment variable:

```env
VITE_API_URL=https://your-render-backend.onrender.com
```

## Backend on Render

1. Create a Render PostgreSQL database.
2. Create a Render Web Service from the same GitHub repo.
3. Use:

```text
Build Command: pip install --only-binary=:all: -r requirements.txt
Start Command: python app.py
```

4. Add backend environment variables from `.env.production.example`.
5. Set `FRONTEND_ORIGIN` to your Vercel URL.

The backend automatically creates tables and seeds the demo user on first startup.
