const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;
const db = new sqlite3.Database(process.env.DB_PATH || path.join(__dirname, 'database.sqlite'));
db.configure('busyTimeout', 5000);

const CANTEENS = ['All', 'Fusion Cafe', 'Chai Adda', 'Maggie Point', 'Le Broc'];
const ROOM_CANTEENS = {
  'AI-101': 'Chai Adda',
  'AI-202': 'Le Broc',
  'A-301': 'Fusion Cafe',
  'B-105': 'Maggie Point',
  'C-204': 'Chai Adda',
  'D-401': 'Maggie Point',
  'AI-303': 'Fusion Cafe',
  'B-202': 'Le Broc',
  'C-101': 'Chai Adda',
  'A-102': 'Maggie Point'
};

function normalizeCanteenFilter(value) {
  if (!value || value === 'All') {
    return 'All';
  }

  return CANTEENS.find((canteen) => canteen.toLowerCase() === String(value).toLowerCase()) || null;
}

function attachNearestCanteen(room) {
  return {
    ...room,
    nearestCanteen: ROOM_CANTEENS[room.name] || 'Unknown'
  };
}

app.use(cors());
app.use(express.json());

// GET all rooms or filter by block and nearest canteen.
app.get('/api/rooms', (req, res) => {
  const block = req.query.block;
  const canteen = normalizeCanteenFilter(req.query.canteen);
  let query = "SELECT * FROM rooms";
  let params = [];

  if (canteen === null) {
    return res.status(400).json({ error: "Invalid canteen filter" });
  }

  if (block && block !== 'All') {
    query += " WHERE block = ?";
    params.push(block);
  }

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    const rooms = rows
      .map(attachNearestCanteen)
      .filter((room) => canteen === 'All' || (room.status === 'empty' && room.nearestCanteen === canteen));

    res.json(rooms);
  });
});

// POST claim a room using one atomic check-and-update.
app.post('/api/claim/:id', (req, res) => {
  const roomId = Number(req.params.id);

  if (!Number.isInteger(roomId) || roomId <= 0) {
    return res.status(400).json({ error: "Invalid room id" });
  }

  db.run("UPDATE rooms SET status = 'claimed' WHERE id = ? AND status = 'empty'", [roomId], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (this.changes === 1) {
      console.log(`Room ${roomId} successfully claimed!`);
      return res.json({ message: `Room ${roomId} claimed successfully!` });
    }

    db.get("SELECT status FROM rooms WHERE id = ?", [roomId], (selectErr, row) => {
      if (selectErr) {
        return res.status(500).json({ error: selectErr.message });
      }

      if (!row) {
        return res.status(404).json({ error: "Room not found" });
      }

      console.log(`Room ${roomId} is already claimed.`);
      return res.status(409).json({ error: "Room is already claimed" });
    });
  });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Khali Class Dhundo backend listening at http://localhost:${port}`);
  });
}

module.exports = {
  app,
  db,
  CANTEENS,
  ROOM_CANTEENS,
  attachNearestCanteen,
  normalizeCanteenFilter
};
