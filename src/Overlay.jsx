import { useEffect, useState } from 'react';
import { overs } from '../server/engine.js';

export default function Overlay({ state, socket }) {
  const [fx, setFx] = useState(null);
  useEffect(() => {
    let timer;
    const show = text => { clearTimeout(timer); setFx({ text, id: Date.now() }); timer = setTimeout(() => setFx(null), 3500); };
    socket.on('fx', show);
    document.body.classList.add('clear');
    return () => { socket.off('fx', show); clearTimeout(timer); };
  }, [socket]);
  const { match, summary, innings, picks, view } = state;
  if (!match) return null;
  const i = innings.length - 1, s = summary[i], team = match.teams[i], field = match.teams[1 - i];
  const Logo = ({ src }) => src ? <img src={src} alt="" /> : null;
  const batter = n => n == null ? null : <span>{team.players[n]}{n === picks.striker && '*'} <b>{s.bat[n]?.r ?? 0}</b> ({s.bat[n]?.b ?? 0})</span>;
  const bw = s.bowl[picks.bowler];
  const card = k => {
    const x = summary[k], t = match.teams[k], o = match.teams[1 - k];
    return <section key={k}>
      <h2>{t.name} {x.runs}/{x.wickets} ({overs(x.legal)})</h2>
      <table><tbody>{Object.entries(x.bat).map(([n, p]) => <tr key={n}><td>{t.players[n]}</td><td>{p.out || 'not out'}</td><td>{p.r} ({p.b})</td><td>{p.f}×4 {p.x}×6</td></tr>)}</tbody></table>
      <p>Extras {x.extras}</p>
      <table><tbody>{Object.entries(x.bowl).map(([n, p]) => <tr key={n}><td>{o.players[n]}</td><td>{overs(p.legal)} ov</td><td>{p.w}/{p.r}</td></tr>)}</tbody></table>
    </section>;
  };
  return <div className="stage">
    <header><Logo src={match.logo} /><span>{match.tournament}</span></header>
    {view === 'card' && <div className="board">{card(i)}</div>}
    {view === 'summary' && <div className="board">{summary.map((x, k) => <h2 key={k}>{match.teams[k].name} {x.runs}/{x.wickets} ({overs(x.legal)})</h2>)}</div>}
    {view === 'live' && <footer>
      <div className="score"><Logo src={team.logo} />{team.name} <b>{s.runs}/{s.wickets}</b><small>{overs(s.legal)}{i === 1 && `  target ${summary[0].runs + 1}`}</small></div>
      <div className="mid">{batter(picks.striker)}{batter(picks.non)}</div>
      <div className="mid"><span>{picks.bowler != null && field.players[picks.bowler]} {bw && `${bw.w}/${bw.r}`}</span><span className="balls">{s.thisOver.join('  ')}{s.freeHit && '  Free hit'}</span></div>
      <Logo src={field.logo} />
    </footer>}
    {fx && <div key={fx.id} className={`fx ${fx.text === 'NOT OUT' ? 'green' : ''}`}><strong>{fx.text}</strong></div>}
  </div>;
}
