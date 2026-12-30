import { useEffect, useRef, useState } from 'react';

// Two staggered recorders keep the last 10 to 20 seconds of each camera.
function Camera({ device, onReview }) {
  const video = useRef(), slots = useRef([]), stream = useRef();
  const record = () => {
    const chunks = [], r = new MediaRecorder(stream.current);
    r.ondataavailable = e => chunks.push(e.data);
    r.start();
    return { r, chunks, at: Date.now() };
  };
  const oldest = () => slots.current[0]?.at <= (slots.current[1]?.at ?? Infinity) ? 0 : 1;
  useEffect(() => {
    let timer, gone = false;
    navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: device.deviceId }, width: { ideal: 1280 }, frameRate: { ideal: 60 } } }).then(s => {
      if (gone) return s.getTracks().forEach(t => t.stop());
      stream.current = video.current.srcObject = s;
      slots.current = [record()];
      timer = setInterval(() => {
        if (slots.current.length < 2) return slots.current.push(record());
        const k = oldest(); slots.current[k].r.stop(); slots.current[k] = record();
      }, 10000);
    }).catch(e => alert(`${device.label || 'Camera'}: ${e.message}`));
    return () => { gone = true; clearInterval(timer); slots.current.forEach(x => x.r.state !== 'inactive' && x.r.stop()); stream.current?.getTracks().forEach(t => t.stop()); };
  }, [device.deviceId]);
  const review = () => {
    if (!slots.current.length) return;
    const k = oldest(), old = slots.current[k];
    old.r.onstop = () => onReview(URL.createObjectURL(new Blob(old.chunks, { type: old.r.mimeType })));
    old.r.stop(); slots.current[k] = record();
  };
  return <figure><video ref={video} autoPlay muted playsInline /><button onClick={review}>Review {device.label || 'camera'}</button></figure>;
}

export default function Umpire({ send }) {
  const [cams, setCams] = useState([]), [clip, setClip] = useState(null), [points, setPoints] = useState([]);
  const player = useRef();
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true }).then(async s => {
      s.getTracks().forEach(t => t.stop());
      setCams((await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'));
    }).catch(e => alert(`Camera access failed: ${e.message}`));
  }, []);
  const speed = v => { player.current.playbackRate = v; player.current.play(); };
  const step = d => { player.current.pause(); player.current.currentTime += d / 30; };
  const mark = e => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100];
    setPoints(a => a.length === 2 ? [p] : [...a, p]);
  };
  return <main className="panel wide">
    <h1>Third umpire</h1>
    <div className="cams">{cams.map(c => <Camera key={c.deviceId} device={c} onReview={url => { setPoints([]); setClip(old => { if (old) URL.revokeObjectURL(old); return url; }); }} />)}</div>
    {clip && <>
      <div className="replay">
        {/* The big seek makes Chrome work out the clip length, so it can be scrubbed. */}
        <video ref={player} src={clip} controls muted
          onLoadedMetadata={e => { const v = e.target; if (v.duration === Infinity) { v.currentTime = 1e9; v.ontimeupdate = () => { v.ontimeupdate = null; v.currentTime = 0; }; } }} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" onClick={mark}>
          {points.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="0.6" />)}
          {points.length === 2 && <line x1={points[0][0]} y1={points[0][1]} x2={points[1][0]} y2={points[1][1]} />}
        </svg>
      </div>
      <p>Pause, then click the two ends to draw the stump-to-stump line. Check pitching, impact and whether the ball hits the stumps.</p>
      <div className="row">{[0.25, 0.5, 1].map(v => <button key={v} onClick={() => speed(v)}>Play {v}×</button>)}
        <button onClick={() => step(-1)}>Frame back</button><button onClick={() => step(1)}>Frame forward</button></div>
    </>}
    <h2>Show on stream</h2>
    <div className="row">{['DECISION PENDING', 'OUT', 'NOT OUT'].map(d => <button key={d} onClick={() => send('decision', d)}>{d}</button>)}</div>
  </main>;
}
