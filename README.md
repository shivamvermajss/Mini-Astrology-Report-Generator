# Mini Astrology Report Generator

A full-stack MERN-style web application for generating, viewing, and saving natal astrology reports from user-provided birth details.

### Live Deployment
- **Live Application (Frontend on Vercel):** https://mini-astrology-report-generator.vercel.app/
- **Live Backend API (Render):** https://mini-astrology-report-generator.onrender.com

---

## Project Overview & Tech Stack

The **Mini Astrology Report Generator** provides authenticated users with an interactive dashboard to submit birth details, resolve geographic coordinates and timezone offsets automatically, calculate sidereal planetary positions, and persist generated reports per user in MongoDB Atlas.

### Tech Stack
- **Frontend**: React 19, Vite 6, Axios, Lucide React icons, custom responsive CSS
- **Backend**: Node.js (ESM), Express 5, Mongoose, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, `axios`
- **Database**: MongoDB Atlas (`astrology_app` database with `User` and `Report` Mongoose schemas)
- **External APIs**:
  - [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) for place-to-coordinate geocoding
  - [FreeAstrologyAPI](https://json.freeastrologyapi.com/planets) (`https://json.freeastrologyapi.com/planets`, with `https://json.freeastrologyapi.com/western/planets` secondary fallback)

---

## Core Features

- **User Registration & Login**: JWT (`Bearer <token>`) authentication paired with `bcryptjs` password hashing and protected dashboard routing so unauthenticated users only access Login / Register views.
- **Birth Details Form & Validation**: Collects `Full Name`, `Date of Birth` (`YYYY-MM-DD`), `Time of Birth` (`HH:MM`), and `Place of Birth` with both client-side checks and server field-level validation.
- **Automatic Geocoding & Timezone Resolution**: Resolves `Place of Birth` via OpenStreetMap Nominatim into latitude, longitude, formatted display location, and estimated UTC timezone offset (`5.5` for India locations; `Math.round((longitude / 15) * 2) / 2` otherwise).
- **Structured Astrology Report Viewer**: Highlights **Ascendant (Lagna)**, **Sun Sign**, and **Moon Sign** summary cards alongside a detailed planetary table showing **Planet**, **Zodiac Sign**, **Degree**, **House**, and **Retrograde Status** (`Retrograde` vs `Direct`).
- **Persistent Report History**: Saves every generated report per user in MongoDB Atlas and allows instant switching between past reports from the history sidebar.

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check and UTC timestamp |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`) and return JWT + user profile |
| `POST` | `/api/auth/login` | Public | Authenticate credentials (`email`, `password`) and return JWT + user profile |
| `GET` | `/api/auth/me` | Protected | Verify Bearer JWT and return the authenticated user |
| `POST` | `/api/astrology/report` | Protected | Validate birth details, geocode place, fetch planetary chart, save & return report |
| `GET` | `/api/astrology/history` | Protected | Retrieve saved astrology reports for the logged-in user (newest first) |

---

## Project Structure

```text
astrology/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Report.js
│   │   └── User.js
│   ├── routes/
│   │   ├── astrologyRoutes.js
│   │   └── authRoutes.js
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

## Local Setup & Environment Variables

### Prerequisites
- Node.js `v18+` and `npm`
- A MongoDB Atlas cluster URI
- A FreeAstrologyAPI key from [freeastrologyapi.com](https://freeastrologyapi.com/)

### 1. Configure Environment Templates

Copy the provided `.env.example` templates and supply your own credentials locally (`.env` files are excluded via `.gitignore`):

**Backend (`backend/.env` from `backend/.env.example`)**:
```bash
cp backend/.env.example backend/.env
```
```env
PORT=5000
JWT_SECRET=change_this_to_a_strong_secret
ASTROLOGY_API_KEY=your_freeastrologyapi_key_here
MONGO_URI=mongodb+srv://<db_user>:<db_password>@<cluster-url>/astrology_app?retryWrites=true&w=majority
FRONTEND_URL=http://localhost:5173
```

**Frontend (`frontend/.env` from `frontend/.env.example`)**:
```bash
cp frontend/.env.example frontend/.env
```
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies & Start Servers

Start the backend server (Terminal 1):
```bash
cd backend
npm install
npm start
```
The backend listens on `http://localhost:5000` (health check at `GET /api/health`).

Start the frontend development server (Terminal 2):
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Deployment Configuration

### Backend (Render)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**: `MONGO_URI`, `JWT_SECRET`, `ASTROLOGY_API_KEY`, `FRONTEND_URL` (`https://mini-astrology-report-generator.vercel.app`), `PORT` (platform-assigned)

### Frontend (Vercel)
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**: `VITE_API_URL=https://mini-astrology-report-generator.onrender.com/api`
