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

### Frontend (Netlify/Vercel)

The frontend is ready for deployment on Netlify or Vercel.
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Routing:** A `_redirects` file is included for Netlify. Vercel automatically handles Vite apps.

### Backend (Vercel)

The backend is configured for Vercel Serverless Functions.
- A `vercel.json` file is included in `my-backend`.
- **Note on WebSockets:** Socket.io may not function correctly on serverless platforms like Vercel due to connection timeouts. For production real-time features, consider hosting the backend on a VPS (DigitalOcean, EC2) or a container platform (Render, Railway), or use a dedicated WebSocket service like Pusher.

## Features Added

- **PWA Support**: The frontend is now a Progressive Web App. It can be installed on devices and works offline (caching assets).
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
