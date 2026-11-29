import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import { TON_SAI, KW } from './trails.js'

L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })

const BBOX = '7.64,98.72,7.84,98.82'
const Q = `[out:json][timeout:30];(way["highway"~"^(path|footway|track|steps|pedestrian|service|residential|unclassified|tertiary|living_street)$"](${BBOX});node["tourism"="viewpoint"](${BBOX});node["natural"~"^(beach|bay|peak|cape)$"](${BBOX});node["place"~"^(village|hamlet|locality|island|islet)$"](${BBOX}););out geom;`
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const CACHE = 'pp-osm-v1'
const TILE = 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'
const FOOT = ['path', 'footway', 'steps']
const WALK = ['path', 'footway', 'steps', 'track']

const dist = (a, b) => {
  const R = 6371000, r = Math.PI / 180
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

async function fetchOsm() {
  for (const m of MIRRORS) {
    try {
      const r = await fetch(m, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(Q) })
      if (!r.ok) continue
      const j = await r.json()
      const ways = [], nodes = []
      for (const e of j.elements) {
        const name = e.tags?.name || e.tags?.['name:en'] || ''
        if (e.type === 'way' && e.geometry) ways.push({ name, hw: e.tags.highway, pts: e.geometry.map((g) => [g.lat, g.lon]) })
        else if (e.type === 'node') nodes.push({ name, kind: e.tags.tourism || e.tags.natural || e.tags.place, lat: e.lat, lon: e.lon })
      }
      return { ways, nodes, at: Date.now() }
    } catch {}
  }
  throw new Error('Could not reach OpenStreetMap data.')
}

const tileXY = (lat, lon, z) => {
  const n = 2 ** z, r = (lat * Math.PI) / 180
  return [Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)]
}

async function downloadTiles(onProgress) {
  const urls = []
  for (let z = 12; z <= 16; z++) {
    const [x0, y0] = tileXY(7.84, 98.72, z)
    const [x1, y1] = tileXY(7.64, 98.82, z)
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) urls.push(TILE.replace('{z}', z).replace('{x}', x).replace('{y}', y))
  }
  let i = 0
  const worker = async () => {
    while (i < urls.length) {
      const u = urls[i++]
      try { await fetch(u, { mode: 'no-cors' }) } catch {}
      onProgress(i, urls.length)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  return urls.length
}

export default function MapView({ focus, active, onClear }) {
  const el = useRef(null)
  const map = useRef(null)
  const me = useRef(null)
  const pathLayer = useRef(null)
  const markLayer = useRef(null)
  const focusLayer = useRef(null)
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
  const [dl, setDl] = useState('')

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false }).setView(TON_SAI, 14)
    map.current = m
    window.__map = m
    L.control.zoom({ position: 'topright' }).addTo(m)
    L.tileLayer(TILE, { maxZoom: 18, attribution: '© OpenStreetMap contributors © CARTO' }).addTo(m)
    pathLayer.current = L.layerGroup().addTo(m)
    markLayer.current = L.layerGroup().addTo(m)
    focusLayer.current = L.layerGroup().addTo(m)
    trackLayer.current = L.polyline([], { color: '#dc2626', weight: 4 }).addTo(m)
    load(false)
    return () => { stop(); m.remove() }
  }, [])

  useEffect(() => {
    if (!active) return
    const t = setTimeout(() => {
      map.current.invalidateSize()
      if (loaded) showFocus()
    }, 250)
    return () => clearTimeout(t)
  }, [active, focus, loaded])

  useEffect(() => { if (!focus) focusLayer.current?.clearLayers() }, [focus])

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
      setStatus('Loading paths from OpenStreetMap…')
      try {
        data = await fetchOsm()
        try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch {}
        setStatus(`Loaded ${data.ways.length} paths. Saved for later.`)
      } catch (e) {
        return setStatus(e.message + ' Try again with signal or Wi-Fi.')
      }
    }
    osm.current = data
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

  function showFocus() {
    const data = osm.current
    if (!focus || !data) return
    focusLayer.current.clearLayers()
    let hits = []
    for (const a of (KW[focus.id] || focus.name).split('|')) {
      const re = new RegExp(a, 'i')
      hits = data.nodes.filter((n) => re.test(n.name))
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

  async function saveOffline() {
    if (!navigator.serviceWorker?.controller) return setDl('Reload the app once, then try again.')
    setDl('Starting…')
    const n = await downloadTiles((i, total) => setDl(`Saving map ${Math.round((i / total) * 100)}%`))
    setDl(`Map saved for offline use (${n} tiles).`)
  }

  return (
    <div className="mapfull" style={{ display: active ? 'block' : 'none' }}>
      <div ref={el} className="mapfill" />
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
        <p className="meta">{status} {dl}</p>
        <div className="maptools small">
          <button onClick={() => setShowPaths(!showPaths)}>{showPaths ? 'Hide paths' : 'Show paths'}</button>
          <button onClick={saveOffline}>Save map offline</button>
          <button onClick={() => load(true)}>Refresh paths</button>
        </div>
      </div>
    </div>
  )
}
