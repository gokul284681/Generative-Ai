# Deployment Guide — RESTROVERSE

## 1. Environment Configuration
1. Copy `.env.example` to `.env` (backend) and `.env.local` (frontend).
2. Point `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_WS_BASE_URL` to your deployed FastAPI origin (`https://api.yourdomain.com` / `wss://...`).
3. Configure `RESTROVERSE_CORS_ORIGINS` with the exact production frontend domain(s).

## 2. Backend Service (FastAPI + Uvicorn / Gunicorn)
- Install Python 3.11+ dependencies: `pip install -r backend/requirements.txt`.
- Run migrations before launch: `python backend/migrate.py`.
- Production process example:
  `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1`
  *(Note: Use PostgreSQL + Redis Pub/Sub before scaling beyond 1 worker so WebSocket broadcasts and table locks synchronize across processes.)*

## 3. Frontend Service (Next.js App Router)
```bash
npm ci
npm run build
npm start
```
Ensure WebGL assets (`public/models/*.glb` and `public/images/menu/*.png`) are served with proper immutable caching headers.

## 4. External Integrations Required for Live Commerce
Before going live to public customers:
- **Payment Gateway**: Supply live `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (or Stripe equivalents) with webhook HMAC signature verification.
- **Database & Cache**: Migrate `DATABASE_URL` to managed PostgreSQL and add `REDIS_URL` for multi-worker WebSockets.
- **Staff Auth**: Replace demo PIN login in `/operations` with OAuth2/JWT + bcrypt-hashed credentials and HTTP-only session cookies.
