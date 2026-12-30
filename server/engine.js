export const overs = n => `${Math.floor(n / 6)}.${n % 6}`;

export function replay(balls) {
  const s = { runs: 0, wickets: 0, legal: 0, extras: 0, bat: {}, bowl: {}, thisOver: [], freeHit: false };
  let ended = false;
  for (const b of balls) {
    if (ended) { s.thisOver = []; ended = false; }
    const wd = b.kind === 'wd', nb = b.kind === 'nb', offBat = b.kind === 'bat' || nb;
    const total = b.runs + (wd || nb ? 1 : 0);
    const st = (s.bat[b.s] ??= { r: 0, b: 0, f: 0, x: 0, out: '' });
    s.bat[b.n] ??= { r: 0, b: 0, f: 0, x: 0, out: '' };
    const bw = (s.bowl[b.b] ??= { legal: 0, r: 0, w: 0 });
    s.runs += total;
    s.extras += offBat ? total - b.runs : total;
    if (offBat) { st.r += b.runs; if (b.runs === 4) st.f++; if (b.runs === 6) st.x++; bw.r += total; }
    if (wd) bw.r += total;
    if (!wd) st.b++;
    if (!wd && !nb) { s.legal++; bw.legal++; }
    if (b.wicket) {
      s.wickets++;
      s.bat[b.out].out = b.wicket;
      if (b.wicket !== 'Run out') bw.w++;
    }
    const label = wd ? `${total}Wd` : nb ? `${total}Nb` : b.kind === 'bye' ? `${b.runs}B` : b.kind === 'lb' ? `${b.runs}Lb` : `${b.runs}`;
    s.thisOver.push(b.wicket ? `${label} W` : label);
    s.freeHit = nb || (wd && s.freeHit);
    ended = !wd && !nb && s.legal % 6 === 0;
  }
  return s;
}

// Who is at each end after this ball. null means the scorer must choose.
export function nextPicks(b, after) {
  let striker = b.s, non = b.n, bowler = b.b;
  const boundary = (b.kind === 'bat' || b.kind === 'nb') && (b.runs === 4 || b.runs === 6);
  if (!boundary && b.runs % 2) [striker, non] = [non, striker];
  if (b.wicket) { if (striker === b.out) striker = null; else non = null; }
  if (b.kind !== 'wd' && b.kind !== 'nb' && after.legal % 6 === 0) { [striker, non] = [non, striker]; bowler = null; }
  return { striker, non, bowler };
}

export function validate(state, b) {
  if (b.s == null || b.n == null || b.b == null) return 'Choose both batters and the bowler.';
  if (b.s === b.n) return 'Choose two different batters.';
  if (state.bat[b.s]?.out || state.bat[b.n]?.out) return 'That batter is already out.';
  if (!['bat', 'wd', 'nb', 'bye', 'lb'].includes(b.kind) || !Number.isInteger(b.runs) || b.runs < 0 || b.runs > 7) return 'Invalid runs.';
  if (!b.wicket) return null;
  if (b.out !== b.s && b.out !== b.n) return 'The batter out must be at the crease.';
  if (b.wicket !== 'Run out' && b.out !== b.s) return 'Only the striker can be out this way.';
  if ((b.kind === 'nb' || state.freeHit) && b.wicket !== 'Run out') return 'Only a run out is allowed on a no-ball or free hit.';
  if (b.kind === 'wd' && !['Run out', 'Stumped', 'Hit wicket'].includes(b.wicket)) return 'Not possible on a wide.';
  return null;
}
