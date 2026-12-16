# Mini Astrology Report Generator

A lightweight full-stack web application for generating, viewing, and saving natal astrology reports from user-provided birth details.

## Project Overview

The **Mini Astrology Report Generator** pairs a React + Vite frontend with an Express + Mongoose backend that handles JWT authentication, location geocoding, planetary calculations, and persistent MongoDB Atlas storage.

### Tech Stack
- **Frontend**: React 19, Vite 6, Axios, Lucide React icons, custom CSS
- **Backend**: Node.js (ESM), Express 5, Mongoose, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, `axios`
- **Database**: MongoDB Atlas (`astrology_app` database with `User` and `Report` Mongoose schemas)
- **External APIs**:
  - [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) for place-to-coordinate geocoding
  - [FreeAstrologyAPI](https://freeastrologyapi.com/) for planetary positions and sidereal chart data

### Project Structure

```text
astrology/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   └── Report.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── astrologyRoutes.js
│   ├── services/
│   │   └── astrologyService.js
│   ├── utils/
│   │   ├── geoHelper.js
│   │   ├── reportStore.js
│   │   └── userStore.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── components/
│   │   ├── context/AuthContext.jsx
│   │   └── utils/astroFormatters.js
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Features

- **User Authentication (`JWT` + `bcryptjs`)**:
  - `POST /api/auth/register` validates `name`, `email`, and `password`, hashes passwords with `bcryptjs`, checks duplicate accounts, and issues a signed 7-day JWT.
  - `POST /api/auth/login` verifies credentials and returns a JWT and sanitized user profile.
  - `GET /api/auth/me` validates `Authorization: Bearer <token>` on startup to restore authenticated sessions.
- **Protected Dashboard**: Unauthenticated users see only the toggleable Login / Register experience; report generation and history are strictly protected.
- **Birth Details Form & Validation**: Collects `Full Name`, `Date of Birth` (`YYYY-MM-DD`), `Time of Birth` (`HH:MM`), and `Place of Birth` with both client-side checks and server field-level error mapping.
- **Structured Astrology Report View**:
  - Header card displaying resolved location, latitude/longitude, and estimated UTC timezone offset.
  - Highlighted summary cards for **Ascendant (Lagna)**, **Sun Sign**, and **Moon Sign**.
  - Responsive planetary table showing **Planet**, **Zodiac Sign**, **Degree**, **House**, and **Retrograde Status** (`Retrograde` vs `Direct`) across 13 celestial bodies (Ascendant, Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu, Uranus, Neptune, and Pluto).
- **Saved Report History**: Automatically stores generated reports per user (`GET /api/astrology/history`) and allows instant switching between past reports in the viewer.

---

## API Integration Approach

1. **Geocoding & Timezone Estimation (`backend/utils/geoHelper.js`)**:
   - Sends `GET https://nominatim.openstreetmap.org/search?q=<place>&format=json&limit=1` with a valid `User-Agent: MiniAstrologyApp/1.0` header.
   - Extracts `latitude`, `longitude`, and `display_name`.
   - Estimates the UTC timezone offset (`5.5` for India locations; `Math.round((longitude / 15) * 2) / 2` elsewhere).
   - Unresolvable locations return HTTP `400` with a field-level validation message.
2. **Planetary Calculations (`backend/services/astrologyService.js`)**:
   - Parses `dateOfBirth` (`YYYY-MM-DD`) and `timeOfBirth` (`HH:MM`) into integer components (`year`, `month`, `date`, `hours`, `minutes`, `seconds: 0`).
   - Sends `POST https://json.freeastrologyapi.com/planets` with `Content-Type: application/json`, `x-api-key: process.env.ASTROLOGY_API_KEY`, coordinates, timezone, and `{ observation_point: "topocentric", ayanamsa: "lahiri" }`.
   - Falls back to `https://json.freeastrologyapi.com/western/planets` if the primary endpoint fails due to upstream availability, while failing fast with descriptive errors (`400`, `502`, `503`, `504`) on bad birth inputs, invalid API keys, rate limits, or timeouts.

---

## Local Setup Instructions

### Prerequisites
- Node.js `v18+` (tested with `v26.15.0`) and `npm`
- A MongoDB Atlas connection string (`MONGO_URI`)
- A FreeAstrologyAPI key from [freeastrologyapi.com](https://freeastrologyapi.com/)

### 1. Configure Environment Variables

**Backend (`backend/.env`)**:
```bash
cp backend/.env.example backend/.env
```
Update `backend/.env` with your values:
```env
PORT=5000
JWT_SECRET=your_jwt_secret_here
ASTROLOGY_API_KEY=your_freeastrologyapi_key_here
MONGO_URI=mongodb+srv://<db_user>:<db_password>@<cluster-url>/astrology_app?retryWrites=true&w=majority
FRONTEND_URL=http://localhost:5173
```

**Frontend (`frontend/.env`)**:
```bash
cp frontend/.env.example frontend/.env
```
Contents:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies & Run Locally

Start the backend server (Terminal 1):
```bash
cd backend
npm install
npm start
```
The API listens on `http://localhost:5000` (health check at `GET /api/health`).

Start the frontend development server (Terminal 2):
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

> **Note**: `frontend/package.json` includes an `overrides` entry pinning `rollup` to `@rollup/wasm-node` so Vite builds cleanly even on Windows environments with strict Application Control policies.

---

## Deployment Notes

### Backend (Render / Railway / Fly.io)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Required Environment Variables**:
  - `PORT` (automatically injected by Render/Railway, defaults to `5000`)
  - `MONGO_URI` — MongoDB Atlas connection URI pointing to `astrology_app`
  - `JWT_SECRET` — Strong random signing secret for production JWTs
  - `ASTROLOGY_API_KEY` — Your FreeAstrologyAPI key
  - `FRONTEND_URL` — Deployed frontend URL (e.g., `https://your-app.vercel.app`) for CORS allowlisting (defaults to `*` if unset; supports comma-separated origins)

### Frontend (Vercel / Netlify)
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Required Environment Variables**:
  - `VITE_API_URL` — Deployed backend API base URL including `/api` (e.g., `https://your-backend.onrender.com/api`)
