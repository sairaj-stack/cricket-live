import { useState } from 'react';
import { overs } from '../server/engine.js';

const readImage = (file, done) => {
  if (!file) return;
  if (file.size > 1e6) return alert('Use a logo smaller than 1 MB.');
  const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(file);
};

function Setup({ send }) {
  const [m, set] = useState({ tournament: '', logo: '', overs: 20, teams: [0, 1].map(() => ({ name: '', logo: '', text: '' })) });
  const team = (i, p) => set(o => ({ ...o, teams: o.teams.map((t, j) => j === i ? { ...t, ...p } : t) }));
  const start = () => send('setup', { ...m, teams: m.teams.map(t => ({ name: t.name.trim(), logo: t.logo, players: t.text.split('\n').map(x => x.trim()).filter(Boolean) })) });
  return <main className="panel">
    <h1>New match</h1>
    <label>Tournament name<input value={m.tournament} onChange={e => set({ ...m, tournament: e.target.value })} /></label>
    <label>Tournament logo<input type="file" accept="image/*" onChange={e => readImage(e.target.files[0], logo => set(o => ({ ...o, logo })))} /></label>
    <label>Overs per innings<input type="number" min="1" value={m.overs} onChange={e => set({ ...m, overs: +e.target.value })} /></label>
    <div className="two">{m.teams.map((t, i) => <fieldset key={i}>
      <legend>{i ? 'Team batting second' : 'Team batting first'}</legend>
      <label>Name<input value={t.name} onChange={e => team(i, { name: e.target.value })} /></label>
      <label>Logo<input type="file" accept="image/*" onChange={e => readImage(e.target.files[0], logo => team(i, { logo }))} /></label>
      <label>Players, one per line<textarea rows="11" value={t.text} onChange={e => team(i, { text: e.target.value })} /></label>
    </fieldset>)}</div>
    <button className="main" onClick={start}>Start match</button>
  </main>;
}

export default function Scorer({ state, send }) {
  const [kind, setKind] = useState('bat');
  const [wicket, setWicket] = useState('');
  const [out, setOut] = useState('');
  const { match, picks, summary, innings, view } = state;
  if (!match) return <Setup send={send} />;
  const i = innings.length - 1, s = summary[i], bat = match.teams[i], field = match.teams[1 - i];
  const select = (label, key, list) => <label>{label}
    <select value={picks[key] ?? ''} onChange={e => send('pick', { [key]: e.target.value === '' ? null : +e.target.value })}>
      <option value="">Choose</option>
      {list.map((p, n) => <option key={n} value={n} disabled={key !== 'bowler' && !!s.bat[n]?.out}>{p}</option>)}
    </select></label>;
  const ball = runs => {
    send('ball', { kind, runs, wicket, out: wicket ? (wicket === 'Run out' && out === 'non' ? picks.non : picks.striker) : null });
    setKind('bat'); setWicket(''); setOut('');
  };
  return <main className="panel">
    <h1>{bat.name} {s.runs}/{s.wickets} <small>{overs(s.legal)} of {match.overs} overs</small></h1>
    {i === 1 && <p>Target {summary[0].runs + 1}</p>}
    <p>This over: {s.thisOver.join('  ') || 'no balls yet'} {s.freeHit && <b>Free hit</b>}</p>
    <div className="row">{select('Striker', 'striker', bat.players)}{select('Non-striker', 'non', bat.players)}{select('Bowler', 'bowler', field.players)}</div>
    <div className="row">
      <label>Delivery<select value={kind} onChange={e => setKind(e.target.value)}>
        <option value="bat">Normal</option><option value="wd">Wide</option><option value="nb">No-ball</option><option value="bye">Bye</option><option value="lb">Leg bye</option></select></label>
      <label>Wicket<select value={wicket} onChange={e => setWicket(e.target.value)}>
        <option value="">None</option>{['Bowled', 'Caught', 'LBW', 'Stumped', 'Run out', 'Hit wicket'].map(w => <option key={w}>{w}</option>)}</select></label>
      {wicket === 'Run out' && <label>Who is out<select value={out} onChange={e => setOut(e.target.value)}><option value="">Striker</option><option value="non">Non-striker</option></select></label>}
    </div>
    <p>Press the runs to record the ball. For a wide or no-ball, leave out the 1-run penalty.</p>
    <div className="runs">{[0, 1, 2, 3, 4, 5, 6].map(r => <button key={r} onClick={() => ball(r)}>{r}</button>)}</div>
    <div className="row">
      <button onClick={() => send('undo')}>Undo last ball</button>
      <button onClick={() => send('pick', { striker: picks.non, non: picks.striker })}>Swap strike</button>
      {i === 0 && <button onClick={() => confirm('End the first innings?') && send('nextInnings')}>End innings</button>}
      <button onClick={() => confirm('Erase this match and start a new one?') && send('setup', { overs: 1, teams: [] , reset: true })}>New match</button>
    </div>
    <h2>Stream layout</h2>
    <div className="row">{[['live', 'Score bar'], ['card', 'Scorecard'], ['summary', 'Summary'], ['clean', 'Logos only']].map(([v, n]) =>
      <button key={v} aria-pressed={view === v} onClick={() => send('view', v)}>{n}</button>)}</div>
    <p><a href="/overlay" target="_blank">Open overlay</a> and <a href="/umpire" target="_blank">open third umpire room</a></p>
  </main>;
}
