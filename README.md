# Personalized Fitness Booking (SQLite, No MongoDB Needed)

This template runs **without MongoDB**. Backend uses SQLite (file-based) via `better-sqlite3`.

## Quick Start

### 1) Backend
```bash
cd server
cp .env.example .env
npm install
npm run dev    # http://localhost:4000
```
On first run, it creates/seed `fitbook.db`.

### 2) Frontend
```bash
cd client
npm install
npm run dev    # http://localhost:5173
```
Set API URL via `client/.env` (defaults to http://localhost:4000).

### Demo Login
- Email: demo@fitbook.app
- Password: demo123
