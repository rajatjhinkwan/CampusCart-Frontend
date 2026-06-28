# Minor Project

This is a full-stack application with a React frontend and Node.js/Express backend.

## Project Structure

- `my-project`: Frontend (React, Vite, Tailwind)
- `my-backend`: Backend (Express, MongoDB, Socket.io)

## Getting Started

### 1. Install Dependencies

Run this command in the root directory to install dependencies for both frontend and backend:

```bash
npm run install:all
```

### 2. Run Locally

To run both frontend and backend concurrently:

```bash
npm run dev
```

- Frontend runs on: `http://localhost:5173`
- Backend runs on: `http://localhost:5000` (or as defined in `.env`)

### 3. Build for Production

```bash
npm run build
```

## Deployment

### Frontend (Vercel)

- **Root directory:** `my-project`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **SPA routing:** `my-project/vercel.json` rewrites all routes to `index.html`
- **Required env var:** `VITE_API_BASE_URL=https://campuscart-backend-34qc.onrender.com` (see `my-project/.env.example`)

Legacy Netlify config (`netlify.toml`) is kept for reference; production frontend is on Vercel.

### Backend (Render)

- **Root directory:** `my-backend`
- **Start command:** `npm start`
- **Required env vars:** see `my-backend/.env.example` (`MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS`, Cloudinary, etc.)
- **CORS example for Render:**
  ```
  CORS_ORIGINS=https://campus-cart-frontend-kye8.vercel.app,http://localhost:5173,https://localhost:5173
  ```
- All `*.vercel.app` preview URLs are allowed automatically.

### Backend (Vercel — optional / legacy)

The backend includes a `vercel.json` for serverless deployment. **Socket.io real-time features work best on Render or a long-running Node process**, not Vercel serverless.

## Features Added

- **Performance**: Route lazy loading and code splitting have been implemented to improve initial load times.
- **Automation**: Root scripts to manage the monorepo-style structure.
- **Developer Experience**: `nodemon` added for backend auto-restarts.

## Demo data (local development)

Seed sample listings and a demo account:

```bash
cd my-backend
npm run seed:demo
```

Demo login (seller): `demo@campsus.local` / `Demo1234!`

Demo login (buyer — use to test messaging sellers): `buyer@campsus.local` / `Demo1234!`

Seeded demo data includes products, a room, services, jobs, and service requests.

The dev frontend proxies `/api` to `http://127.0.0.1:5000` by default. Override with `VITE_API_PROXY_TARGET` in `my-project/.env` if needed.


Make sure to set up your `.env` files in both `my-project` and `my-backend` based on the requirements (Cloudinary, MongoDB URI, etc.).
