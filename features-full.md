# Website Features (Deep Overview)

This repository contains multiple services/apps that together form the website and its supporting backend systems.

## Repository Structure (Apps/Services)

- `my-project/` — Frontend web app (React + Vite)
- `my-backend/` — Main backend API (Node.js + Express + MongoDB)
- `ds-service/` — Data science microservice (FastAPI) for price prediction
- `tag-it/` — Separate mini-project (contains its own backend/data)

## Frontend (my-project)

### Core Technologies

- React 19 (SPA)
- Vite (dev server + production build)
- React Router (client-side routing)
- Tailwind CSS (utility-first styling)
- Zustand (global state management)
- Axios (HTTP client)
- Socket.IO client (real-time updates)
- PWA support via `vite-plugin-pwa` (service worker assets exist in `dev-dist/`)

### UI / UX Capabilities

- Multi-page navigation with dedicated feature pages (examples):
  - Browse marketplace, Jobs, Messages, Listings, Promotions, Requests, Rides, Rooms, Services, Settings, Wishlist
  - Company pages (About, Blog, Careers, Contact, Press)
- Toast notifications (`react-hot-toast`)
- Icons/UI libraries (`@headlessui/react`, `@heroicons/react`, `react-icons`, FontAwesome)
- Charting/analytics UI (`recharts`)

### Location & Maps Features

- Leaflet + React-Leaflet for map rendering
- Google Maps integration libraries are included (`@react-google-maps/api`, `@googlemaps/js-api-loader`)

### Real-time & Peer-to-Peer

- Socket.IO client support (live messaging/updates)
- WebRTC helper library (`simple-peer`) for peer-to-peer flows (when used by UI)

## Backend (my-backend)

### Core Technologies

- Node.js (CommonJS)
- Express 5 (HTTP API)
- MongoDB via Mongoose (data models in `models/`)
- Socket.IO server (real-time communication)
- Security & performance middleware
  - Helmet, HPP, CORS, Compression, Cookie parsing
  - Rate limiting (`express-rate-limit`)
- Logging & observability
  - Winston-based logger utilities (in `utils/logger.js`)
  - HTTP access logs piped through Winston via `morganMiddleware`
  - Request correlation via `x-request-id` header
- Background/scheduled tasks
  - `node-cron` via `services/cronService.js`

### Authentication & Authorization

- JWT-based authentication (reads Bearer token and/or cookies)
- Role-based access support (buyer/seller/driver/admin)
- Google OAuth library present for social login integration (`google-auth-library`)

### Media Uploads

- Multer for handling uploads
- Cloudinary integration (`config/cloudinary.js`)
- Static serving of uploaded assets under `/public/uploads`

### Main Product/Marketplace Domain

From the models and routes structure, the backend supports a marketplace-style platform with:

- Products with category, seller, images, condition, ratings, and reporting
- Sell and Rent modes (rental pricing, period, deposit, minimum duration, buy-back fields)
- Wishlist system (user wishlist model + routes)
- Categories and search functionality

### Communication & Engagement

- Conversations + Messages models and routes (chat system)
- Notifications model and routes (user notifications)
- Reporting system (reports + review flows exist via models/routes)

### Mobility / Logistics Features

- Rides and driver location tracking models/routes
- Transport model/routes
- OSRM + OSM proxy endpoints in the backend to avoid browser CORS restrictions:
  - `/api/geo/osm/search`, `/api/geo/osm/reverse`, `/api/geo/photon`
  - `/api/osrm/nearest`, `/api/osrm/route`

### ML / Data Science Integration

- Backend includes an ML bridge controller that calls the Python service:
  - `POST /api/ml/predict-price` (via `controllers/mlController.js` and `ds-service/`)
- Built-in fallback behavior when the ML service is down (returns 503 for connection refused)

### Payments & Messaging Integrations (Config-Driven)

- Email delivery via Nodemailer (`services/emailService.js`)
- SMS integration via Twilio (dependency present)
- Payment helpers include optional Stripe integration (`services/paymentService.js`) when secrets are configured

### Resilience / Operations Features

- `/health` endpoint for uptime monitoring
- Graceful shutdown handling (SIGINT/SIGTERM)
- Global error middleware and explicit 404 handler
- Environment validation in production:
  - Fails fast if critical variables (like `MONGO_URI`, `JWT_SECRET`) are missing
- Auth-specific rate limiting:
  - Throttles signup, login, OTP verification and password reset endpoints

## GraphQL API (Added)

- GraphQL endpoint is available on the backend at `/graphql`
- It provides a typed API surface for key entities like:
  - Users, Products, Categories, Wishlist
- Auth-aware context: public queries work without login; user-specific operations require auth

## Data Science Service (ds-service)

### Core Technologies

- Python FastAPI service
- Pydantic request validation
- Joblib model loading (`price_prediction_model.pkl`)
- Endpoint:
  - `POST /predict-price` to recommend a product price

## Nginx Reverse Proxy (Added)

- Nginx config is provided to improve production reliability:
  - One stable entry point for frontend + backend
  - Correct WebSocket proxying for Socket.IO
  - Gzip + long-term caching for static assets
  - Security headers for browser hardening

## Local Dev Scripts (Root)

- `npm run dev` runs frontend and backend together (concurrently)
- `npm run build` builds the frontend
- `npm start` starts the backend
