import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import { TON_SAI, KW, ROUTES } from './trails.js'

L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })

const BBOX = '7.64,98.72,7.84,98.82'
const Q = `[out:json][timeout:30];(way["highway"~"^(path|footway|track|steps|pedestrian|service|residential|unclassified|tertiary|living_street)$"](${BBOX});node["tourism"="viewpoint"](${BBOX});node["natural"~"^(beach|bay|peak|cape)$"](${BBOX});node["place"~"^(village|hamlet|locality|island|islet)$"](${BBOX}););out geom;`
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const CACHE = 'pp-osm-v2'
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const FOOT = ['path', 'footway', 'steps']
const WALK = ['path', 'footway', 'steps', 'track']

const dist = (a, b) => {
  const R = 6371000, r = Math.PI / 180
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}


const WALKABLE = ['path', 'footway', 'steps', 'track', 'pedestrian', 'service', 'residential', 'unclassified', 'tertiary', 'living_street']

function buildGraph(data) {
  const idx = new Map(), pts = [], adj = []
  const id = (p) => {
    const k = p[0].toFixed(6) + ',' + p[1].toFixed(6)
    let i = idx.get(k)
    if (i === undefined) { i = pts.length; idx.set(k, i); pts.push(p); adj.push([]) }
    return i
  }
  for (const w of data.ways) {
    if (!WALKABLE.includes(w.hw) || w.pts.length < 2) continue
    let prev = id(w.pts[0])
    for (let j = 1; j < w.pts.length; j++) {
      const cur = id(w.pts[j])
      if (cur !== prev) { const d = dist(pts[prev], pts[cur]); adj[prev].push([cur, d]); adj[cur].push([prev, d]) }
      prev = cur
    }
  }
  return { pts, adj }
}

function nearestV(g, p) {
  let best = -1, bd = Infinity
  for (let i = 0; i < g.pts.length; i++) { const d = dist(g.pts[i], p); if (d < bd) { bd = d; best = i } }
  return bd < 600 ? best : -1
}

function dijkstra(g, src) {
  const n = g.pts.length
  const D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1)
  const heap = [[0, src]]
  D[src] = 0
  const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q } }
  const pop = () => {
    const top = heap[0], last = heap.pop()
    if (heap.length) {
      heap[0] = last
      let i = 0
      for (;;) { let l = 2 * i + 1, r = l + 1, m = i
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r
        if (m === i) break
        ;[heap[m], heap[i]] = [heap[i], heap[m]]; i = m }
    }
    return top
  }
  while (heap.length) {
    const [d, u] = pop()
    if (d > D[u]) continue
    for (const [v, w] of g.adj[u]) if (d + w < D[v]) { D[v] = d + w; P[v] = u; push([D[v], v]) }
  }
  return { D, P }
}

function findRoute(g, data, def) {
  const pick = (rx) => { const re = new RegExp(rx, 'i'); return data.nodes.filter((n) => re.test(n.alt || n.name)).slice(0, 6) }
  const froms = pick(def.from), tos = pick(def.to)
  let best = null
  for (const f of froms) {
    const fv = nearestV(g, [f.lat, f.lon])
    if (fv < 0) continue
    const { D, P } = dijkstra(g, fv)
    for (const t of tos) {
      const tv = nearestV(g, [t.lat, t.lon])
      if (tv < 0 || !isFinite(D[tv]) || tv === fv) continue
      if (!best || D[tv] < best.d) {
        const line = []
        for (let v = tv; v !== -1; v = P[v]) line.push(g.pts[v])
        best = { d: D[tv], line: line.reverse(), from: f, to: t }
      }
    }
  }
  return best
}

async function fetchOsm() {
  for (const m of MIRRORS) {
    try {
      const r = await fetch(m, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(Q) })
      if (!r.ok) continue
      const j = await r.json()
      const ways = [], nodes = []
      for (const e of j.elements) {
        const t = e.tags || {}
        const name = t['name:en'] || t.name || ''
        const alt = [t.name, t['name:en'], t['name:th'], t.int_name, t.alt_name, t['name:latin']].filter(Boolean).join(' ')
        if (e.type === 'way' && e.geometry) ways.push({ name, alt, hw: e.tags.highway, pts: e.geometry.map((g) => [g.lat, g.lon]) })
        else if (e.type === 'node') nodes.push({ name, alt, kind: e.tags.tourism || e.tags.natural || e.tags.place, lat: e.lat, lon: e.lon })
      }
      return { ways, nodes, at: Date.now() }
    } catch {}
  }
  throw new Error('Could not reach OpenStreetMap data.')
}

export default function MapView({ focus, active, onClear, trails, onPick }) {
  const el = useRef(null)
  const map = useRef(null)
  const me = useRef(null)
  const pathLayer = useRef(null)
  const markLayer = useRef(null)
  const focusLayer = useRef(null)
  const routeLayer = useRef(null)
  const trailLayer = useRef(null)
  const pinBounds = useRef(null)
  const fitted = useRef(false)
  const propsRef = useRef({})
  propsRef.current = { trails, onPick }
  const graph = useRef(null)
  const trackLayer = useRef(null)
  const watchId = useRef(null)
  const track = useRef([])
  const osm = useRef(null)
  const follow = useRef(true)
  const [loaded, setLoaded] = useState(false)
  const [recording, setRecording] = useState(false)
  const [km, setKm] = useState(0)
  const [msg, setMsg] = useState('')
  const [status, setStatus] = useState('')
  const [following, setFollowing] = useState(true)
  const [showPaths, setShowPaths] = useState(true)

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false }).setView(TON_SAI, 14)
    map.current = m
    window.__map = m
    L.control.zoom({ position: 'topright' }).addTo(m)
    L.tileLayer(TILE, { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(m)
    pathLayer.current = L.layerGroup().addTo(m)
    markLayer.current = L.layerGroup().addTo(m)
    focusLayer.current = L.layerGroup().addTo(m)
    routeLayer.current = L.layerGroup().addTo(m)
    trailLayer.current = L.layerGroup().addTo(m)
    trackLayer.current = L.polyline([], { color: '#dc2626', weight: 4 }).addTo(m)
    load(false)
    return () => { stop(); m.remove() }
  }, [])

  useEffect(() => {
    if (!active) return
    const t = setTimeout(() => {
      map.current.invalidateSize()
      if (!loaded) return
      if (focus) showFocus()
      else if (pinBounds.current && !fitted.current) {
        fitted.current = true
        map.current.fitBounds(pinBounds.current.pad(0.2), { maxZoom: 16, animate: false })
      }
    }, 250)
    return () => clearTimeout(t)
  }, [active, focus, loaded])

  useEffect(() => {
    if (!map.current || !trailLayer.current) return
    if (focus) trailLayer.current.remove()
    else trailLayer.current.addTo(map.current)
  }, [focus, loaded])

  useEffect(() => { if (!focus) { focusLayer.current?.clearLayers(); routeLayer.current?.clearLayers() } }, [focus])

  useEffect(() => {
    if (!map.current) return
    if (showPaths) pathLayer.current.addTo(map.current)
    else pathLayer.current.remove()
  }, [showPaths])

  async function load(force) {
    let data = null
    try { if (!force) data = JSON.parse(localStorage.getItem(CACHE)) } catch {}
    if (data) setStatus('Paths loaded from your phone (saved).')
    else {
      setStatus('Loading paths from OpenStreetMap… (can take up to a minute)')
      try {
        data = await fetchOsm()
        try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch {}
        setStatus(`Loaded ${data.ways.length} paths. Saved for later.`)
      } catch (e) {
        return setStatus(e.message + ' Try again with signal or Wi-Fi.')
      }
    }
    osm.current = data
    graph.current = buildGraph(data)
    drawTrailPins(data)
    pathLayer.current.clearLayers()
    markLayer.current.clearLayers()
    data.ways.forEach((w) => {
      if (!FOOT.includes(w.hw)) return
      L.polyline(w.pts, { color: '#0f766e', weight: 2, opacity: 0.8, dashArray: w.hw === 'path' ? '5 4' : null }).addTo(pathLayer.current)
    })
    data.nodes.filter((n) => n.name && ['viewpoint', 'peak'].includes(n.kind)).forEach((n) =>
      L.circleMarker([n.lat, n.lon], { radius: 5, color: '#92400e', fillOpacity: 0.8 }).addTo(markLayer.current).bindTooltip(n.name)
    )
    setLoaded(true)
  }

  function drawTrailPins(data) {
    const layer = trailLayer.current
    layer.clearLayers()
    const groups = new Map()
    const add = (n, t, role) => {
      const k = n.lat.toFixed(4) + ',' + n.lon.toFixed(4)
      let g = groups.get(k)
      if (!g) { g = { lat: n.lat, lon: n.lon, label: n.name || 'Trail point', roles: new Set(), trails: [] }; groups.set(k, g) }
      g.roles.add(role)
      if (!g.trails.includes(t)) g.trails.push(t)
    }
    for (const t of propsRef.current.trails || []) {
      const def = ROUTES[t.id]
      const r = def && graph.current ? findRoute(graph.current, data, def) : null
      if (r) { add(r.from, t, 'start'); add(r.to, t, 'end'); continue }
      for (const a of (KW[t.id] || t.name).split('|')) {
        const re = new RegExp(a, 'i')
        const hit = data.nodes.find((n) => re.test(n.alt || n.name))
        if (hit) { add(hit, t, 'place'); break }
      }
    }
    const pts = []
    groups.forEach((g) => {
      const color = g.roles.has('start') ? '#16a34a' : g.roles.has('end') ? '#dc2626' : '#2563eb'
      const icon = L.divIcon({ className: 'pin', html: `<span style="background:${color}">${g.trails.length}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] })
      const div = document.createElement('div')
      div.className = 'pp-pop'
      const h = document.createElement('b')
      h.textContent = g.label
      div.append(h)
      g.trails.forEach((t) => {
        const b = document.createElement('button')
        b.textContent = `${t.name} · ${t.km} km · ${t.difficulty}`
        b.onclick = () => { map.current.closePopup(); propsRef.current.onPick?.(t) }
        div.append(b)
      })
      L.marker([g.lat, g.lon], { icon }).addTo(layer).bindPopup(div)
      pts.push([g.lat, g.lon])
    })
    pinBounds.current = pts.length ? L.latLngBounds(pts) : null
  }

  function showFocus() {
    const data = osm.current
    if (!focus || !data) return
    focusLayer.current.clearLayers()
    routeLayer.current.clearLayers()
    const def = ROUTES[focus.id]
    const r = def && graph.current ? findRoute(graph.current, data, def) : null
    if (r) {
      L.polyline(r.line, { color: '#ea580c', weight: 6, opacity: 0.9 }).addTo(routeLayer.current)
      L.marker([r.from.lat, r.from.lon]).addTo(routeLayer.current).bindPopup('Start: ' + r.from.name).openPopup()
      L.marker([r.to.lat, r.to.lon]).addTo(routeLayer.current).bindPopup('End: ' + r.to.name)
      map.current.fitBounds(L.latLngBounds(r.line).pad(0.25), { maxZoom: 17, animate: false })
      return setMsg(`Orange line = route along mapped paths, about ${(r.d / 1000).toFixed(1)} km (AllTrails: ${focus.km} km). Check signs on the ground.`)
    }
    let hits = []
    for (const a of (KW[focus.id] || focus.name).split('|')) {
      const re = new RegExp(a, 'i')
      hits = data.nodes.filter((n) => re.test(n.alt || n.name))
      if (hits.length) break
    }
    if (!hits.length) return setMsg(`No named place for "${focus.name}" in OpenStreetMap. Use the green paths and your GPS dot.`)
    hits.forEach((n) => L.marker([n.lat, n.lon]).addTo(focusLayer.current).bindPopup(n.name))
    const pts = hits.map((n) => [n.lat, n.lon])
    if (pts.length === 1) map.current.setView(pts[0], 17, { animate: false })
    else map.current.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 17, animate: false })
    setMsg(`Look for: ${[...new Set(hits.map((n) => n.name))].slice(0, 4).join(', ')}`)
  }

  function nearestPath(p) {
    let best = Infinity
    osm.current?.ways.forEach((w) => {
      if (!WALK.includes(w.hw)) return
      w.pts.forEach((q) => { const d = dist(p, q); if (d < best) best = d })
    })
    return best
  }

  function onPos(pos) {
    const p = [pos.coords.latitude, pos.coords.longitude]
    if (!me.current) {
      me.current = L.circleMarker(p, { radius: 8, color: '#2563eb', fillOpacity: 0.9 }).addTo(map.current)
      map.current.setView(p, Math.max(map.current.getZoom(), 16), { animate: false })
    } else me.current.setLatLng(p)
    if (follow.current) map.current.panTo(p)
    const d = nearestPath(p)
    if (isFinite(d)) setMsg(d < 30 ? 'You are on a path.' : `${Math.round(d)} m from the nearest path.`)
    const t = track.current
    if (watchId.current !== null && (!t.length || dist(t[t.length - 1], p) > 5)) {
      if (t.length) setKm((k) => k + dist(t[t.length - 1], p) / 1000)
      t.push(p)
      trackLayer.current.setLatLngs(t)
    }
  }

  function startWatch() {
    if (!navigator.geolocation) return setMsg('Location not available.')
    if (watchId.current !== null) return
    watchId.current = navigator.geolocation.watchPosition(onPos, (e) => setMsg(e.message), { enableHighAccuracy: true })
  }
  function start() { track.current = []; setKm(0); setRecording(true); startWatch() }
  function stop() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    watchId.current = null
    setRecording(false)
  }

  return (
    <div className="mapfull" style={{ display: active ? 'block' : 'none' }}>
      <div ref={el} className="mapfill" />
      {!focus && loaded && <div className="chip-top hint">Tap a pin: green = start, red = end, number = trails</div>}
      {focus && (
        <div className="chip-top">
          <span>{focus.name}</span>
          <button onClick={onClear}>✕</button>
        </div>
      )}
      <div className="panel">
        <div className="maptools">
          <button onClick={startWatch}>📍 Me</button>
          <button onClick={() => { follow.current = !follow.current; setFollowing(follow.current) }}>{following ? 'Following' : 'Free map'}</button>
          <button onClick={recording ? stop : start}>{recording ? '■ Stop' : '● Record'}</button>
        </div>
        <p className="meta"><b>{msg}</b>{recording || km ? ` Recorded ${km.toFixed(2)} km.` : ''}</p>
        <p className="meta">{status} Map areas you view are kept for offline use.</p>
        <div className="maptools small">
          <button onClick={() => setShowPaths(!showPaths)}>{showPaths ? 'Hide paths' : 'Show paths'}</button>
          <button onClick={() => load(true)}>Refresh paths</button>
        </div>
      </div>
    </div>
  )
}
