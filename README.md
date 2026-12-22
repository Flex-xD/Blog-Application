# BlogCraft

A blog app with a React frontend and an Express + MongoDB backend.

## Project layout

- `backend/` — Express API in TypeScript. MongoDB through Mongoose.
- `frontend/` — React app built with Vite and TypeScript.

## Requirements

- Node.js 20 or newer
- A MongoDB database (local or hosted)

## Setup

### Backend

1. Go to the folder: `cd backend`
2. Install dependencies: `npm ci`
3. Copy `.env.example` to `.env` and fill in the values.
4. Start the dev server: `npm run dev`

The API runs at `http://localhost:3000` by default.

### Frontend

1. Go to the folder: `cd frontend`
2. Install dependencies: `npm ci`
3. Copy `.env.example` to `.env` and set `VITE_BASE_URL` to the API URL.
4. Start the dev server: `npm run dev`

## Backend environment variables

| Name | Required | Use |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign session tokens |
| `PORT` | No | API port (default `3000`) |
| `NODE_ENV` | No | Set `production` to turn on secure cookies and the CSRF origin check |
| `CLIENT_URL` | No | Allowed frontend origins for CORS, separated by commas (default `http://localhost:5173`) |
| `TRUST_PROXY` | No | Number of proxy hops in front of the server. Set it when the app runs behind a proxy, so rate limits use the client IP |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | Cloudinary account for image uploads |
| `CLOUDINARY_FOLDER` | No | Cloudinary folder for uploads (default `blogs`) |
| `OPENROUTER_API_KEY` | No | Key for AI enhancement and trending topics |

The server does not start when `MONGODB_URI` or `JWT_SECRET` is missing.

## Checks

Backend:

```sh
cd backend
npm test
npx tsc --noEmit
npm run build
```

Frontend:

```sh
cd frontend
npm test
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.node.json --noEmit
npm run build
```
