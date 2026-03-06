# CityPulse 3D — Urban Metaverse

An interactive 3D city dashboard that combines a **Spline 3D** scene with a **Leaflet 2D map** to visualise urban alerts, citizen activity, and weather data in real time. Players can walk around a 3D city model, report incidents (floods, traffic jams, ideas), and see other users on the map — all backed by a lightweight Flask + SQLite API.

![Dark themed city dashboard](https://img.shields.io/badge/theme-dark%20glassmorphism-blueviolet)

---

## Features

- **3D City Scene** — Powered by [Spline](https://spline.design/); navigate with WASD / arrow keys and switch between camera angles.
- **2D Leaflet Map** — Dark-themed CartoDB basemap centred on the Cyberjaya / Putrajaya area with citizen avatars, weather pins, and facility labels.
- **Alert System** — Report flood, traffic, or idea alerts that are persisted in an SQLite database via the Flask backend.
- **Multiplayer Positions** — Player positions are broadcast to the server so other connected clients can see movement in near real-time.
- **Mock Data** — On first load the map is populated with fake citizens, weather events, and urban-issue pins to bring the demo to life.
- **Glassmorphism UI** — Frosted-glass overlays, toast notifications, and an auto-fading controls hint badge.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| 3D Engine | Spline Runtime (`@splinetool/runtime`) |
| 2D Map | Leaflet.js + CartoDB dark tiles |
| Backend | Python · Flask · Flask-CORS |
| Database | SQLite (`city_alerts.db`) |
| Frontend | Vanilla HTML / CSS / JS |

---

## Getting Started

### Prerequisites

- **Python 3.9+**
- **pip**

### 1. Install dependencies

```bash
pip install flask flask-cors
```

### 2. Start the Flask backend

```bash
python app.py
```

The API will be available at **http://localhost:5000**.

### 3. Serve the frontend

In the same project folder, start a simple HTTP server:

```bash
python -m http.server 8080
```

Then open **http://localhost:8080** in your browser.

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/add_alert` | Create a new alert (`{ "type": "flood" \| "traffic" \| "idea" }`) |
| `GET` | `/alerts` | Retrieve all alerts (newest first) |
| `POST` | `/update_position` | Broadcast a player's position (`{ "player_id", "x", "z" }`) |
| `GET` | `/positions` | Get all active player positions (auto-prunes after 10 s) |

---

## Project Structure

```
CityPulse 3D/
├── app.py          # Flask backend & SQLite persistence
├── index.html      # Main HTML shell (3D canvas + UI overlays)
├── player.js       # Spline scene loader, WASD movement, camera controls
├── map.js          # Leaflet map initialisation & citizen markers
├── mockdata.js     # Fake citizens, weather, and facility data
├── style.css       # Controls hint & supporting styles
└── README.md       # ← You are here
```

---

## Controls

| Key | Action |
|-----|--------|
| W / ↑ | Move forward |
| S / ↓ | Move backward |
| A / ← | Move left |
| D / → | Move right |

Camera angle buttons are available in the UI overlay.

---

## Deploying to Vercel

Vercel can host the Flask backend as a **Python Serverless Function** and serve the static frontend files — all from one repo, zero infrastructure.

### 1. Prerequisites

| Tool | Install |
|------|---------|
| **Node.js 18+** | [nodejs.org](https://nodejs.org/) |
| **Vercel CLI** | `npm i -g vercel` |
| **Git** | [git-scm.com](https://git-scm.com/) |

### 2. Add the config files

Two small files are needed in the project root (already included in this repo):

**`requirements.txt`**

```
flask
flask-cors
```

**`vercel.json`**

```json
{
  "builds": [
    { "src": "app.py", "use": "@vercel/python" },
    { "src": "index.html", "use": "@vercel/static" },
    { "src": "*.js",       "use": "@vercel/static" },
    { "src": "*.css",      "use": "@vercel/static" }
  ],
  "routes": [
    { "src": "/add_alert",       "dest": "app.py" },
    { "src": "/alerts",          "dest": "app.py" },
    { "src": "/update_position", "dest": "app.py" },
    { "src": "/positions",       "dest": "app.py" },
    { "src": "/(.*\\.(js|css))$", "dest": "/$1" },
    { "src": "/(.*)",            "dest": "index.html" }
  ]
}
```

### 3. Update the API base URL

In **`player.js`** and **`index.html`**, change the hard-coded localhost URL so it points to the same Vercel domain (empty string = same origin):

```js
// Before
const API_BASE = 'http://localhost:5000';

// After  (works on any Vercel deployment URL)
const API_BASE = '';
```

### 4. Deploy

```bash
# Log in (first time only)
vercel login

# Deploy a preview build
vercel

# Promote to production
vercel --prod
```

Vercel will print the live URL (e.g. `https://citypulse-3d.vercel.app`).

### 5. Important notes

- **SQLite is ephemeral on serverless.** Each function invocation may run on a fresh container, so the database resets between cold starts. For persistent storage, swap SQLite for a hosted database (e.g. [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres), [PlanetScale](https://planetscale.com/), or [Turso](https://turso.tech/)).
- **`/tmp` is the only writable path** inside a Vercel serverless function. If you still want to use SQLite for demo purposes, point `DB_PATH` to `/tmp/city_alerts.db`.
- The in-memory `player_positions` dict will also reset on cold starts; for real multiplayer use a shared store like Redis.

---

## License

This project is provided for educational and demonstration purposes.
