import { useState } from 'react';
import './App.css';

// Add ?name=Alex to the address to personalise the question.
const name = new URLSearchParams(window.location.search).get('name')?.slice(0, 30);

const NO_LABELS = ['No', 'Are you sure?', 'Really sure?', 'Think again…', 'Nice try!'];

const PLANS = [
  { id: 'dinner', icon: '🍝', label: 'Dinner' },
  { id: 'movie', icon: '🎬', label: 'Movie night' },
  { id: 'spa', icon: '🧖', label: 'Spa day' },
  { id: 'surprise', icon: '🎁', label: 'Surprise me' },
];

// Random once per page load, so hearts do not jump on re-render.
const makeHearts = (count, duration) =>
  Array.from({ length: count }, (_, id) => ({
    id,
    style: {
      left: `${Math.random() * 100}%`,
      fontSize: `${12 + Math.random() * 26}px`,
      animationDuration: `${duration + Math.random() * duration}s`,
      animationDelay: `${Math.random() * -duration * 2}s`,
    },
  }));
const FLOATING = makeHearts(24, 9);
const CONFETTI = makeHearts(60, 2);

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function nextValentines() {
  const now = new Date();
  const passed = now > new Date(now.getFullYear(), 1, 14, 23, 59);
  return `${now.getFullYear() + (passed ? 1 : 0)}-02-14`;
}

function downloadInvite(plan, date, time) {
  const format = (d) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const start = new Date(`${date}T${time}`);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//valentines//EN', 'BEGIN:VEVENT',
    `UID:valentine-${Date.now()}@valentines`, `DTSTAMP:${stamp}`,
    `DTSTART:${format(start)}`, `DTEND:${format(end)}`,
    `SUMMARY:Valentine date with Hiski: ${plan.label}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  link.download = 'valentine.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function App() {
  const [step, setStep] = useState('envelope');
  const [attempts, setAttempts] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [plan, setPlan] = useState(PLANS[0]);
  const [date, setDate] = useState(nextValentines);
  const [time, setTime] = useState('18:00');

  const dodge = () => {
    const side = Math.random() < 0.5 ? -1 : 1;
    setOffset({ x: side * (15 + Math.random() * 45), y: Math.random() * 60 });
    setAttempts((n) => n + 1);
  };

  const gaveUp = attempts >= NO_LABELS.length;
  const prettyDate = date
    ? new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    : '';

  return (
    <main className="scene">
      <div className="hearts" aria-hidden="true">
        {FLOATING.map((h) => <span key={h.id} style={h.style}>♥</span>)}
      </div>
      {step === 'done' && (
        <div className="hearts confetti" aria-hidden="true">
          {CONFETTI.map((h) => <span key={h.id} style={h.style}>♥</span>)}
        </div>
      )}

      <section className="card" key={step}>
        {step === 'envelope' && (
          <>
            <button className="envelope" onClick={() => setStep('question')} aria-label="Open the letter">
              <span className="seal">♥</span>
            </button>
            <h1>You&apos;ve got a letter</h1>
            <p>Tap the envelope to open it.</p>
          </>
        )}

        {step === 'question' && (
          <>
            <div className="big-heart" aria-hidden="true">💌</div>
            <h1>{name ? `${name}, will` : 'Will'} you be my Valentine?</h1>
            <div className="choices stack">
              <button
                className="primary"
                style={{ transform: `scale(${1 + Math.min(attempts, 5) * 0.08})` }}
                onClick={() => setStep('plan')}
              >
                Yes!
              </button>
              {!gaveUp && (
                <button
                  className="no"
                  style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && dodge()}
                  onClick={dodge}
                >
                  {NO_LABELS[attempts]}
                </button>
              )}
            </div>
            <p className="hint" role="status">
              {gaveUp ? 'That’s impossible. Only one answer left 😉' : ''}
            </p>
          </>
        )}

        {step === 'plan' && (
          <form onSubmit={(e) => { e.preventDefault(); setStep('done'); }}>
            <h1>Yay! What shall we do?</h1>
            <fieldset>
              <legend>Pick a plan</legend>
              {PLANS.map((p) => (
                <label key={p.id} className="plan">
                  <input type="radio" name="plan" checked={plan.id === p.id} onChange={() => setPlan(p)} />
                  <span aria-hidden="true">{p.icon}</span>
                  {p.label}
                </label>
              ))}
            </fieldset>
            <div className="when">
              <label>Date<input type="date" required min={isoDate(new Date())} value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label>Time<input type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label>
            </div>
            <button className="primary">It&apos;s a date</button>
          </form>
        )}

        {step === 'done' && (
          <>
            <div className="big-heart beat" aria-hidden="true">❤️</div>
            <h1>Perfect!</h1>
            <p className="ticket">{plan.icon} {plan.label}<br />{prettyDate} at {time}</p>
            <p>Ask Hiski for further details.</p>
            <div className="choices">
              <button className="primary" onClick={() => downloadInvite(plan, date, time)}>Add to calendar</button>
              <button onClick={() => setStep('plan')}>Change plan</button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default App;
