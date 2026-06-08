import { useEffect, useRef, useState } from 'react';

function App() {
  const [rooms, setRooms] = useState([]);
  const [block, setBlock] = useState('All');
  const [canteen, setCanteen] = useState('All');
  const [claimingRoomIds, setClaimingRoomIds] = useState(new Set());
  const [message, setMessage] = useState('');
  const claimingRoomIdsRef = useRef(new Set());

  const blocks = ['All', 'AI Block', 'A Block', 'B Block', 'C Block', 'D Block'];
  const canteens = ['All', 'Fusion Cafe', 'Chai Adda', 'Maggie Point', 'Le Broc'];

  useEffect(() => {
    fetchRooms();
  }, [block, canteen]);

  const setRoomClaiming = (id, isClaiming) => {
    const nextClaimingRoomIds = new Set(claimingRoomIdsRef.current);

    if (isClaiming) {
      nextClaimingRoomIds.add(id);
    } else {
      nextClaimingRoomIds.delete(id);
    }

    claimingRoomIdsRef.current = nextClaimingRoomIds;
    setClaimingRoomIds(nextClaimingRoomIds);
  };

  const fetchRooms = async () => {
    try {
      const params = new URLSearchParams({ block, canteen });
      const response = await fetch(`http://localhost:3000/api/rooms?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || 'Error fetching rooms');
        return;
      }

      setRooms(data);
    } catch (error) {
      console.error('Error fetching rooms:', error);
      setMessage('Error fetching rooms');
    }
  };

  const handleClaim = async (id) => {
    if (claimingRoomIdsRef.current.has(id)) {
      return;
    }

    setRoomClaiming(id, true);
    setMessage('');

    try {
      console.log(`Firing claim request for room ${id}`);
      const response = await fetch(`http://localhost:3000/api/claim/${id}`, {
        method: 'POST'
      });
      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        await fetchRooms();
      } else {
        setMessage(data.error || 'Could not claim room');
        await fetchRooms();
      }
    } catch (error) {
      setMessage('Error claiming room');
    } finally {
      setRoomClaiming(id, false);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>Khali Class Dhundo</h1>
        <p className="subtitle">Powered by Mock iCloud EMS</p>
      </header>

      <div className="filter-section">
        <label className="filter-control">
          <span>Block</span>
          <select value={block} onChange={(e) => setBlock(e.target.value)}>
            {blocks.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>

        <label className="filter-control">
          <span>Nearest canteen</span>
          <select value={canteen} onChange={(e) => setCanteen(e.target.value)}>
            {canteens.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>

      {message && <div className="toast">{message}</div>}

      <div className="rooms-grid">
        {rooms.map((room) => {
          const isClaiming = claimingRoomIds.has(room.id);
          const isClaimable = room.status === 'empty' && !isClaiming;

          return (
            <div key={room.id} className={`room-card ${room.status}`}>
              <h3>{room.name}</h3>
              <p className="block-tag">{room.block}</p>
              <p className="description">Location: {room.description}</p>
              <p className="canteen-tag">Nearest canteen: {room.nearestCanteen}</p>
              <p className="status">Status: <strong>{room.status}</strong></p>

              <button
                className="claim-btn"
                disabled={!isClaimable}
                aria-busy={isClaiming}
                onClick={() => handleClaim(room.id)}
              >
                {isClaiming ? 'Claiming...' : room.status === 'empty' ? 'Claim Room' : 'Claimed'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
