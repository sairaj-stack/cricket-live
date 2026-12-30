import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import Scorer from './Scorer.jsx';
import Overlay from './Overlay.jsx';
import Umpire from './Umpire.jsx';
import './style.css';

const socket = io();
const send = (name, data) => socket.emit('action', name, data ?? null, e => e && alert(e));

function App() {
  const [state, setState] = useState(null);
  useEffect(() => { socket.on('state', setState); socket.connect(); return () => socket.off('state', setState); }, []);
  const page = location.pathname;
  if (page === '/umpire') return <Umpire send={send} />;
  if (!state) return <p>Connecting to the server…</p>;
  return page === '/overlay' ? <Overlay state={state} socket={socket} /> : <Scorer state={state} send={send} />;
}
createRoot(document.getElementById('root')).render(<App />);
