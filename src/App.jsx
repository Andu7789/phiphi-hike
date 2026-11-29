import React, { useMemo, useState, useEffect } from 'react'
import { TRAILS, TIPS, ROUTES } from './trails.js'
import MapView from './MapView.jsx'

const LEVELS = ['All', 'Easy', 'Moderate', 'Hard']
const SORTS = {
  rating: (a, b) => b.rating - a.rating,
  shortest: (a, b) => a.minutes - b.minutes,
  longest: (a, b) => b.minutes - a.minutes,
  climb: (a, b) => b.gain - a.gain,
}

const fmtTime = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60 ? (m % 60) + 'm' : ''}`.trim())

function useStored(key, init) {
  const [v, setV] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? init } catch { return init }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch {} }, [key, v])
  return [v, setV]
}

export default function App() {
  const [tab, setTab] = useState('trails')
  const [level, setLevel] = useState('All')
  const [sort, setSort] = useState('rating')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [focus, setFocus] = useState(null)
  const [saved, setSaved] = useStored('pp-saved', [])
  const [done, setDone] = useStored('pp-done', [])

  const toggle = (arr, set, id) => set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id])

  const list = useMemo(
    () =>
      TRAILS.filter((t) => (level === 'All' || t.difficulty === level) && (t.name + t.area).toLowerCase().includes(q.toLowerCase()))
        .sort(SORTS[sort]),
    [level, sort, q]
  )

  return (
    <div className="app">
      {tab !== 'map' && <header>
        <h1>Phi Phi Hikes</h1>
        <p>{TRAILS.length} trails · Koh Phi Phi, Krabi</p>
      </header>}

      <main style={tab === 'map' ? { display: 'none' } : undefined}>
        {tab === 'trails' && (
          <>
            <input className="search" placeholder="Search trails or areas" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="chips">
              {LEVELS.map((l) => (
                <button key={l} className={l === level ? 'chip on' : 'chip'} onClick={() => setLevel(l)}>{l}</button>
              ))}
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="rating">Top rated</option>
                <option value="shortest">Shortest</option>
                <option value="longest">Longest</option>
                <option value="climb">Most climbing</option>
              </select>
            </div>
            <div className="grid">{list.map((t) => (
              <article key={t.id} className="card" onClick={() => setOpen(t)}>
                <div className="row">
                  <h2>{t.name}</h2>
                  <span className={`badge ${t.difficulty}`}>{t.difficulty}</span>
                </div>
                <p className="meta">
                  ★ {t.rating} · {t.km} km · {fmtTime(t.minutes)} · +{t.gain} m · {t.route}
                </p>
                <p className="meta">{t.area}{done.includes(t.id) ? ' · ✓ Done' : ''}{saved.includes(t.id) ? ' · ♥ Saved' : ''}</p>
              </article>
            ))}</div>
            {!list.length && <p className="empty">No trails match.</p>}
          </>
        )}

        {tab === 'saved' && (
          <>
            {TRAILS.filter((t) => saved.includes(t.id)).map((t) => (
              <article key={t.id} className="card" onClick={() => setOpen(t)}>
                <h2>{t.name}</h2>
                <p className="meta">{t.km} km · {fmtTime(t.minutes)}</p>
              </article>
            ))}
            {!saved.length && <p className="empty">Tap ♥ on a trail to save it here.</p>}
            <p className="meta" style={{ marginTop: 16 }}>
              Completed: {done.length} of {TRAILS.length} trails
            </p>
          </>
        )}


        {tab === 'tips' && (
          <ul className="tips">
            {TIPS.map((t) => <li key={t}>{t}</li>)}
            <li>Emergency in Thailand: tourist police 1155, emergency 191. Check your phone has signal on the trail you pick.</li>
          </ul>
        )}
      </main>

      <MapView focus={focus} active={tab === 'map'} onClear={() => setFocus(null)} trails={TRAILS} onPick={(t) => setFocus(t)} />

      <nav>
        {[['trails', 'Trails'], ['saved', 'Saved'], ['map', 'Map'], ['tips', 'Tips']].map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>

      {open && (
        <div className="sheet-bg" onClick={() => setOpen(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2>{open.name}</h2>
              <button className="x" onClick={() => setOpen(null)}>✕</button>
            </div>
            <span className={`badge ${open.difficulty}`}>{open.difficulty}</span>
            <div className="stats">
              <div><b>{open.km} km</b><span>Length</span></div>
              <div><b>{fmtTime(open.minutes)}</b><span>Time</span></div>
              <div><b>+{open.gain} m</b><span>Climb</span></div>
              <div><b>★ {open.rating}</b><span>Rating</span></div>
            </div>
            <p>{open.note}</p>
            <p className="meta">{open.route} · {open.area} · {open.features.join(', ')}</p>
            <div className="actions">
              <button onClick={() => toggle(saved, setSaved, open.id)}>{saved.includes(open.id) ? '♥ Saved' : '♡ Save'}</button>
              <button onClick={() => toggle(done, setDone, open.id)}>{done.includes(open.id) ? '✓ Done' : 'Mark done'}</button>
              {ROUTES[open.id] ? <button onClick={() => { setFocus(open); setOpen(null); setTab('map') }}>Show route on map</button> : <span className="noroute">No route available on the map</span>}
            </div>
            <p className="meta">Routes are worked out from OpenStreetMap footpaths, not AllTrails' exact track. Follow signs on the ground.</p>
          </div>
        </div>
      )}
    </div>
  )
}
