# Features Added (This Update)

## GraphQL API (Backend)

- New GraphQL endpoint: `POST /graphql` (and GraphiQL in development via `GET /graphql`)
- Auth-aware GraphQL context (reads `Authorization: Bearer ...` or `accessToken` cookie)
- Queries
  - `health`
  - `me`
  - `user(id)`
  - `categories`
  - `product(id)`
  - `products(page, limit, q, categoryId, sellerId, type, isSold)`
  - `myWishlist` (requires login)
- Mutations (requires login)
  - `addToWishlist(productId)`
  - `removeFromWishlist(productId)`

Example query:

```graphql
query {
  health { status env timestamp requestId }
  products(page: 1, limit: 10, q: "phone") {
    meta { total page limit totalPages hasNextPage }
    data { id title price type isSold category { id name } seller { id name } }
  }
}
```

Example mutation:

```graphql
mutation {
  addToWishlist(productId: "PUT_PRODUCT_ID_HERE") {
    id
    products { id title }
  }
}
```

## Nginx Reverse Proxy (Deployment)

- Added production-ready Nginx configuration to serve the frontend and reverse-proxy:
  - `/` → frontend SPA (static files + SPA fallback to `index.html`)
  - `/api/*` → backend REST API
  - `/graphql` → backend GraphQL API
  - `/socket.io/*` → backend Socket.IO (WebSocket upgrade supported)
  - `/health` → backend health endpoint
- Includes gzip compression, static asset caching, and security headers

Expected deployment layout for the config:

- Frontend build output located at: `/var/www/frontend` (Vite build folder contents)
- Backend running on: `127.0.0.1:5000`

## Security & Reliability Hardening (This Update)

- Added dedicated auth rate limiting for sensitive endpoints:
  - `/api/auth/signup`
  - `/api/auth/verify-otp`
  - `/api/auth/google`
  - `/api/auth/login`
  - `/api/auth/forgot-password`
  - `/api/auth/reset-password/:token`
- Enforced stronger JWT handling:
  - In production, server refuses to start if `JWT_SECRET` is not set
  - Access-token generator and verifier now fail fast when secrets are missing
- Production environment validation:
  - New `utils/validateEnv.js` checks that required variables (like `MONGO_URI`, `JWT_SECRET`) exist in production
- Centralized structured request logging:
  - Server now uses the Winston-based `morganMiddleware` from `utils/logger.js`
  - Every HTTP request is logged with a `x-request-id` so you can trace issues end-to-end
