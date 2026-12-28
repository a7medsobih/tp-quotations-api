# CMS & CRUD Backend Template

A Node.js and Express backend for the Technopneumatic quotation system. It includes database, cookie-based authentication, and security configuration. The `team` module is a legacy CRUD example.

## Tech Stack

- Node.js and Express 5
- MongoDB and Mongoose
- JWT and bcryptjs for employee authentication
- Zod for request validation
- Helmet, CORS, and express-rate-limit for baseline security

## Project Structure

```text
src/
  config/        Database, authentication, and CORS configuration
  middlewares/   Authentication and error-handling middleware
  modules/       Authentication and legacy team modules
  app.js         Express setup and route registration
  server.js      Application entry point
```

`USER_EMAIL` and `USER_PASSWORD` are only required when running the initial user seed command. Multiple allowed client origins can be separated with commas in `CLIENT_URL`.

## Vercel deployment

Deploy this repository with its root directory set to the repository root. Set
`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (the exact frontend origin, without a
path), and `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` in the Vercel Production environment. Vercel provides
`NODE_ENV=production`; `PORT`, `USER_EMAIL`, and `USER_PASSWORD` are not needed
for normal production requests.

## Running the Project

```bash
npm install
npm run seed:user
npm run dev
```

Use `npm start` for normal production-style startup. The health check is available at `GET /api/v1/health`.

## Reuse in a New Project

Copy the `src/modules/team` structure to create a new resource, then register its router in `src/app.js`. Keep the `model`, `schema`, `service`, `controller`, and `routes` layers to make each module isolated and easy to reuse.
