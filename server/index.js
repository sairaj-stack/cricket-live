import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { replay, validate, nextPicks } from './engine.js';

const root = p => fileURLToPath(new URL(`../${p}`, import.meta.url));
const FILE = process.env.DATA_FILE || root('match.json');
const empty = () => ({ match: null, innings: [[]], picks: {}, view: 'live' });
let db = empty();
if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const app = express();
app.use(express.static(root('dist')));
app.get(['/', '/overlay', '/umpire'], (_, res) => res.sendFile(root('dist/index.html')));
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 5e6 });

const snapshot = () => ({ ...db, summary: db.innings.map(replay) });
const save = () => { fs.writeFileSync(FILE, JSON.stringify(db)); io.emit('state', snapshot()); };

const actions = {
  setup(m) {
    if (m?.reset) { db = empty(); return; }
    if (!m?.teams?.every(t => t.name && t.players.length >= 2) || !(m.overs > 0)) return 'Each team needs a name and two players. Overs must be above 0.';
    db = { ...empty(), match: m };
  },
  pick(p) { Object.assign(db.picks, p); },
  ball(input) {
    if (!db.match) return 'Set up the match first.';
    const i = db.innings.length - 1, balls = db.innings[i], before = replay(balls);
    const { striker: s, non: n, bowler: b } = db.picks;
    const allOut = before.wickets >= db.match.teams[i].players.length - 1;
    const chased = i === 1 && before.runs > replay(db.innings[0]).runs;
    if (allOut || chased || before.legal >= db.match.overs * 6) return 'This innings is over.';
    const ball = { ...input, s, n, b };
    const error = validate(before, ball);
    if (error) return error;
    balls.push(ball);
    db.picks = nextPicks(ball, replay(balls));
    const fx = ball.wicket ? 'WICKET' : ['bat', 'nb'].includes(ball.kind) && ball.runs === 4 ? 'FOUR' : ['bat', 'nb'].includes(ball.kind) && ball.runs === 6 ? 'SIX' : null;
    if (fx) io.emit('fx', fx);
  },
  undo() {
    const last = db.innings.at(-1).pop();
    if (last) db.picks = { striker: last.s, non: last.n, bowler: last.b };
    else if (db.innings.length === 2) { db.innings.pop(); db.picks = {}; }
  },
  nextInnings() { if (db.innings.length === 1) { db.innings.push([]); db.picks = {}; } },
  view(v) { db.view = v; },
  decision(d) { if (['OUT', 'NOT OUT', 'DECISION PENDING'].includes(d)) io.emit('fx', d); }
};

io.on('connection', socket => {
  socket.emit('state', snapshot());
  socket.on('action', (name, data, reply) => {
    if (typeof reply !== 'function' || !Object.hasOwn(actions, name)) return;
    const error = actions[name](data);
    if (!error) save();
    reply(error || null);
  });
});

const port = process.env.PORT || 3001;
http.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Cricket Live: http://localhost:${port}`));
