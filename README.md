# Khali Class Dhundo (Technical Audition Task)

This is a simple full-stack application for finding and claiming empty classrooms. 

This submission fixes the original claim-room race condition and adds a nearest-canteen filter for empty rooms.

## Prerequisites
- Node.js installed

## Setup & Running

### 1. Backend
Open a terminal in the `backend/` directory:
```bash
npm install
npm run setup   # Initializes the SQLite database
npm start       # Starts server on http://localhost:3000
```

Useful backend checks:
```bash
npm test        # Resets the database and verifies filtering + concurrent claims
```

### 2. Frontend
Open a new terminal in the `frontend/` directory:
```bash
npm install
npm run dev     # Starts Vite dev server (usually http://localhost:5173)
```

## What changed

- Claiming a room now uses one atomic SQLite update: `UPDATE rooms SET status = 'claimed' WHERE id = ? AND status = 'empty'`. If multiple requests hit the same room, only one update succeeds and the rest return `409`.
- The frontend disables claimed rooms and uses an in-flight per-room lock so rapid repeat clicks do not send duplicate claim requests.
- The room list supports `GET /api/rooms?block=AI%20Block&canteen=Fusion%20Cafe`. Canteen options are `All`, `Fusion Cafe`, `Chai Adda`, `Maggie Point`, and `Le Broc`.
