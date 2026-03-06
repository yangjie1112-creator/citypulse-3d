"""
CityPulse 3D — Flask Backend Server
====================================
A lightweight Python server using Flask and SQLite to persist city alerts
reported by the frontend UI.

HOW TO RUN
----------
1. Open a terminal in VS Code  (Terminal → New Terminal)
2. Make sure Flask is installed:
       pip install flask flask-cors
3. Run the server:
       python app.py
4. The server starts at  http://localhost:5000
5. Open your frontend (index.html) via a separate local server
   (e.g.  python -m http.server 8080  in the same folder)
   so both run side-by-side.

API ENDPOINTS
-------------
POST /add_alert        — Add a new city alert
POST /update_position  — Broadcast player avatar position (x, z)
GET  /alerts           — Retrieve all stored alerts (newest first)
GET  /positions        — Get all active player positions
"""

import sqlite3
import os
import time
from datetime import datetime, timezone
from flask import Flask, request, jsonify
from flask_cors import CORS

# ────────────────────────────────────────────
# App setup
# ────────────────────────────────────────────
app = Flask(__name__)

# Enable CORS so the frontend (served on a different port) can call these APIs
CORS(app)

# Database file lives alongside this script
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "city_alerts.db")

# In-memory store for player positions (player_id → {x, z, last_seen})
# For a production app you'd use Redis or a DB table, but this is fine for local multiplayer
player_positions = {}


# ────────────────────────────────────────────
# Database helpers
# ────────────────────────────────────────────
def get_db():
    """Open a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row          # rows behave like dicts
    return conn


def init_db():
    """Create the CityAlerts table if it doesn't already exist."""
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS CityAlerts (
            id        INTEGER PRIMARY KEY AUTOINCREMENT,
            type      TEXT    NOT NULL,     -- 'flood', 'traffic', or 'idea'
            timestamp TEXT    NOT NULL      -- ISO-8601 UTC string
        );
    """)
    conn.commit()
    conn.close()
    print(f"[✓] Database ready → {DB_PATH}")


# ────────────────────────────────────────────
# API Routes
# ────────────────────────────────────────────
@app.route("/add_alert", methods=["POST"])
def add_alert():
    """
    POST /add_alert
    Accepts JSON body: { "type": "flood" | "traffic" | "idea" }
    Inserts a new row into CityAlerts and returns the created record.
    """
    data = request.get_json(silent=True)

    # Validate input
    if not data or "type" not in data:
        return jsonify({"status": "error", "message": "Missing 'type' field"}), 400

    alert_type = data["type"].strip().lower()
    valid_types = ("flood", "traffic", "idea")

    if alert_type not in valid_types:
        return jsonify({
            "status": "error",
            "message": f"Invalid type '{alert_type}'. Must be one of: {', '.join(valid_types)}"
        }), 400

    # Insert into database
    timestamp = datetime.now(timezone.utc).isoformat()
    conn = get_db()
    cursor = conn.execute(
        "INSERT INTO CityAlerts (type, timestamp) VALUES (?, ?)",
        (alert_type, timestamp)
    )
    conn.commit()
    new_id = cursor.lastrowid
    conn.close()

    print(f"[+] New alert → id={new_id}  type={alert_type}  time={timestamp}")

    return jsonify({
        "status": "success",
        "alert": {
            "id": new_id,
            "type": alert_type,
            "timestamp": timestamp
        }
    }), 201


@app.route("/alerts", methods=["GET"])
def get_alerts():
    """
    GET /alerts
    Returns all city alerts ordered newest-first.
    """
    conn = get_db()
    rows = conn.execute("SELECT * FROM CityAlerts ORDER BY id DESC").fetchall()
    conn.close()

    alerts = [{"id": r["id"], "type": r["type"], "timestamp": r["timestamp"]} for r in rows]
    return jsonify({"alerts": alerts}), 200


# ────────────────────────────────────────────
# Position broadcasting (multiplayer)
# ────────────────────────────────────────────
@app.route("/update_position", methods=["POST"])
def update_position():
    """
    POST /update_position
    Accepts JSON body: { "player_id": "abc", "x": 100.5, "z": -42.3 }
    Stores the player's latest position so others can fetch it.
    """
    data = request.get_json(silent=True)

    if not data or "player_id" not in data:
        return jsonify({"status": "error", "message": "Missing player_id"}), 400

    pid = data["player_id"]
    x = float(data.get("x", 0))
    z = float(data.get("z", 0))

    player_positions[pid] = {
        "x": x,
        "z": z,
        "last_seen": time.time()
    }

    return jsonify({"status": "ok"}), 200


@app.route("/positions", methods=["GET"])
def get_positions():
    """
    GET /positions
    Returns all player positions that were updated within the last 10 seconds.
    Stale entries (players who disconnected) are automatically pruned.
    """
    now = time.time()
    timeout = 10  # seconds

    # Prune stale players
    active = {
        pid: pos for pid, pos in player_positions.items()
        if now - pos["last_seen"] < timeout
    }

    # Update the global dict (remove stale)
    player_positions.clear()
    player_positions.update(active)

    return jsonify({"players": active}), 200


# ────────────────────────────────────────────
# Entry point
# ────────────────────────────────────────────
if __name__ == "__main__":
    init_db()
    print("=" * 50)
    print("  CityPulse 3D  —  Backend running")
    print("  http://localhost:5000")
    print("=" * 50)
    app.run(host="0.0.0.0", port=5000, debug=True)
