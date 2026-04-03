# AGENTS.md

## Cursor Cloud specific instructions

### Project Overview

Polymarket Copy Trading Bot — a two-part project:
- **Backend** (root `/`): Node.js/TypeScript bot that monitors traders on Polymarket and copies their trades. Uses MongoDB, Polymarket CLOB API, and Polygon RPC.
- **Frontend** (`/frontend`): React/Vite dashboard for monitoring. Uses mock data only (no backend API integration yet).

These are independent packages — each has its own `package.json` and `node_modules`.

### Running Services

- **MongoDB**: Must be running locally for the backend. Start with:
  ```
  mongod --dbpath /data/db --fork --logpath /tmp/mongod.log
  ```
- **Frontend dev server**: `npm run dev` in `/frontend` (serves on port 5173)
- **Backend dev mode**: `npm run dev` in root (requires valid `.env` with Polymarket credentials, wallet keys, etc.)
- The backend bot requires real Polymarket API credentials and a funded Polygon wallet to run live. Use `PREVIEW_MODE=true` in `.env` for dry-run testing without real trades.

### Key Commands

See `package.json` scripts in root and `frontend/package.json`. Summary:

| Task | Backend (root) | Frontend (`/frontend`) |
|------|---------------|----------------------|
| Install deps | `npm install` | `npm install` |
| Lint | `npm run lint` | `npm run lint` |
| Test | `npm test` | N/A |
| Build | `npm run build` | `npm run build` |
| Dev server | `npm run dev` | `npm run dev` |

### Pre-existing Issues (as of setup)

- **Backend `tsc` build** has pre-existing type errors (missing `createClobClient` module, `DailyRotateFile` import issue, test file type mismatches). These are in the repo's existing code.
- **Backend tests**: 40/46 pass. 7 test suites fail due to TypeScript compilation errors in test files (type mismatches, missing exports). 1 suite has assertion mismatches against updated implementation.
- **Backend lint**: Warnings only (prettier formatting), no errors. Exit code 1 because the root eslint config also picks up `frontend/` files.
- **Frontend lint**: 8 pre-existing errors (react-hooks rules, react-refresh rules, `@typescript-eslint/no-explicit-any`).
- **Frontend build**: Passes cleanly.

### Environment Notes

- `.env` file is created from `.env.example`. For local dev, set `MONGO_URI` to `mongodb://localhost:27017/polymarket_copytrading`.
- MongoDB 7.0 is installed. Data directory is `/data/db`.
- Node.js v22 is available in the environment.
