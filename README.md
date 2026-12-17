# TBCARENA

TBCARENA - CP Dueling.
Full-stack React and Express application for Codeforces-based duels.

The repository contains:
- `client/`: React 19 + Vite frontend
- `api/`: Express + SQLite backend
- `docker-compose.yml`: Docker setup for both services

## Prerequisites

- Node.js 22 or later
- npm
- A Codeforces OAuth application

Docker setup also requires Docker Engine with Docker Compose.

## Codeforces OAuth setup

Register an OAuth application with [Codeforces API settings](https://codeforces.com/settings/api) and add your redirect URI values:

- Example: `http://localhost:3000/auth/codeforces/callback`

Copy `.env.example` to `.env` in api.
Replace in `api/.env` values and sercrets provided by Codeforces:
```dotenv
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

CF_ISSUER=https://codeforces.com
CF_CLIENT_ID=your_client_id
CF_CLIENT_SECRET=your_client_secret
CF_REDIRECT_URI=http://localhost:3000/auth/codeforces/callback

JWT_SECRET=replace_with_a_long_random_secret
```

Generate a JWT secret with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## Setup without Docker

### 1. Configure the API

From the repository root:
```bash
cd api
npm install
npm run dev
```

The API will be available at `http://localhost:3000`.
`npm run dev` uses Node.js watch mode. For a normal start, use:
```bash
npm start
```

The SQLite database is stored automatically in `api/database.sqlite`.

### 2. Start the frontend

Open a second terminal in the repository root:
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.
The Vite development server proxies API requests from `/auth`, `/me`, `/duels`, and `/socket.io` to `http://localhost:3000`.

## Setup with Docker

### 1. Configure the API

Update `docker-compose.yml` so the API service does not override those local values:

```yaml
environment:
  PORT: "3000"
  NODE_ENV: development
  CLIENT_URL: http://localhost:5173
```

The `NODE_ENV=development` setting keeps session cookies suitable for local HTTP. If deploying behind HTTPS, use `NODE_ENV=production` and set `CLIENT_URL` to the public frontend URL.

### 2. Start the containers

```bash
docker compose up --build
```

Services:
- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`

Docker Compose installs dependencies and starts each service automatically.
To stop the services:

```bash
docker compose down
```

To stop the services and remove the named Node.js dependency volumes:

```bash
docker compose down -v
```
