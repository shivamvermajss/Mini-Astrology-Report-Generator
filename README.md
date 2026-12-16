# Mini Astrology Report Generator

- **Live Frontend Application (Vercel):** https://mini-astrology-report-generator.vercel.app/
- **Live Backend API (Render):** https://mini-astrology-report-generator.onrender.com

---

## Project Overview

The **Mini Astrology Report Generator** is a full-stack MERN web application built to register and authenticate users, collect birth details, resolve geographic coordinates and timezone offsets automatically, and generate structured astrology reports persisted per user in MongoDB Atlas.

---

## Tech Stack

- **Frontend:** React (Vite), Axios, Lucide Icons, responsive custom CSS.
- **Backend:** Node.js (ESM), Express, MongoDB Atlas (Mongoose), JWT (`jsonwebtoken`), `bcryptjs`.
- **External APIs:** FreeAstrologyAPI (`https://json.freeastrologyapi.com/planets`, with `https://json.freeastrologyapi.com/western/planets` fallback) and OpenStreetMap Nominatim Geocoding API.

---

## Key Features

- **User Registration & Login:** Password hashing with `bcryptjs` and JWT-protected dashboard routes so unauthenticated visitors only see the Login and Register views.
- **Birth Details Form:** Collects `Full Name`, `Date of Birth`, `Time of Birth`, and `Place of Birth` with both client-side and server-side validation.
- **Automatic Geocoding & Timezone Resolution:** Resolves `Place of Birth` via OpenStreetMap Nominatim into latitude, longitude, formatted location name, and estimated UTC timezone offset (`5.5` for India locations; `Math.round((longitude / 15) * 2) / 2` elsewhere).
- **Structured Astrology Report Viewer:** Displays **Ascendant (Lagna)**, **Sun Sign**, **Moon Sign**, and a full **Planetary Positions** table (**Planet**, **Sign**, **Degree**, **House**, and **Retrograde** status).
- **Persistent Report History:** Saves every generated report per user in MongoDB Atlas so users can revisit past reports immediately from the history sidebar.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check and current UTC timestamp |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`) and return JWT + user info |
| `POST` | `/api/auth/login` | Public | Authenticate user (`email`, `password`) and return JWT + user info |
| `GET` | `/api/auth/me` | Protected (Bearer JWT) | Verify active session and return authenticated user info |
| `POST` | `/api/astrology/report` | Protected (Bearer JWT) | Validate birth details, geocode place, compute chart, save & return report |
| `GET` | `/api/astrology/history` | Protected (Bearer JWT) | Fetch saved astrology reports for the logged-in user (newest first) |

---

## Project Structure

```text
astrology/
├── backend/
│   ├── config/db.js
│   ├── middleware/authMiddleware.js
│   ├── models/
│   │   ├── Report.js
│   │   └── User.js
│   ├── routes/
│   │   ├── astrologyRoutes.js
│   │   └── authRoutes.js
│   ├── services/astrologyService.js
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

## Local Setup Instructions

### Prerequisites
- Node.js `v18+` and `npm`
- A MongoDB Atlas connection URI
- A FreeAstrologyAPI key from [freeastrologyapi.com](https://freeastrologyapi.com/)

### 1. Install Dependencies

Install backend dependencies:
```bash
cd backend
npm install
```

Install frontend dependencies:
```bash
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the `.env.example` templates into `.env` files in both `backend` and `frontend` and replace placeholders with your own values (`.env` files are gitignored):

**Backend (`backend/.env`):**
```bash
cd ../backend
cp .env.example .env
```
```env
PORT=5000
JWT_SECRET=your_jwt_secret_here
ASTROLOGY_API_KEY=your_freeastrologyapi_key_here
MONGO_URI=mongodb+srv://<db_user>:<db_password>@<cluster-url>/astrology_app?retryWrites=true&w=majority
FRONTEND_URL=http://localhost:5173
```

**Frontend (`frontend/.env`):**
```bash
cd ../frontend
cp .env.example .env
```
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Both Servers Locally

Start the backend API (Terminal 1):
```bash
cd backend
npm start
```
The API runs at `http://localhost:5000`.

Start the frontend app (Terminal 2):
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Deployment Configuration

- **Backend (Render):** Root directory `backend`, build `npm install`, start `npm start`, env vars `MONGO_URI`, `JWT_SECRET`, `ASTROLOGY_API_KEY`, `FRONTEND_URL=https://mini-astrology-report-generator.vercel.app`, and `PORT`.
- **Frontend (Vercel):** Root directory `frontend`, build `npm run build`, output directory `dist`, env var `VITE_API_URL=https://mini-astrology-report-generator.onrender.com/api`.
