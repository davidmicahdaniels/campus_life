import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';
import { clsx } from '../../utils/format';
import { CONFIG, getUniversity } from '../../constants/config';

const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const pin = (color = '#4f46e5', active = false) => L.divIcon({
  className: '',
  html: `<div style="width:${active ? 38 : 30}px;height:${active ? 38 : 30}px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center"><div style="width:9px;height:9px;border-radius:50%;background:#fff;transform:rotate(45deg)"></div></div>`,
  iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28],
});
const dot = L.divIcon({ className: '', html: '<div style="width:16px;height:16px;border-radius:50%;background:#0ea5e9;border:3px solid #fff;box-shadow:0 0 0 6px rgba(14,165,233,.25)"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });
export const defaultCenter = (uniId) => getUniversity(uniId || CONFIG.defaultUniversityId).center;

/**
 * markers: [{ id, position: [lat,lng], title, subtitle, color }]. Uses OpenStreetMap tiles via Leaflet.
 */
export function MapView({ markers = [], center, zoom = 15, selectedId, onSelect, userPos, className, fit = true, interactive = true }) {
  const el = useRef(null); const map = useRef(null); const layer = useRef(null); const userLayer = useRef(null);
  const cb = useRef(onSelect); cb.current = onSelect;

  useEffect(() => {
    map.current = L.map(el.current, { center: center || defaultCenter(), zoom, zoomControl: interactive, dragging: interactive, scrollWheelZoom: false, attributionControl: true });
    L.tileLayer(TILES, { attribution: ATTR, maxZoom: 19 }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    userLayer.current = L.layerGroup().addTo(map.current);
    const t = setTimeout(() => map.current?.invalidateSize(), 150);
    return () => { clearTimeout(t); map.current.remove(); map.current = null; };
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    const pts = [];
    markers.filter((m) => m.position?.[0] != null).forEach((m) => {
      const mk = L.marker(m.position, { icon: pin(m.color, m.id === selectedId), title: m.title }).addTo(layer.current);
      const box = document.createElement('div');
      box.innerHTML = `<strong style="display:block;font-size:13px">${esc(m.title)}</strong>${m.subtitle ? `<span style="font-size:12px;opacity:.75">${esc(m.subtitle)}</span>` : ''}`;
      mk.bindPopup(box, { closeButton: false, offset: [0, -6] });
      mk.on('click', () => cb.current?.(m));
      pts.push(m.position);
    });
    if (fit && pts.length > 1) map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 17 });
    else if (pts.length === 1) map.current.setView(pts[0], zoom);
    else if (center) map.current.setView(center, zoom);
  }, [markers, selectedId]); // eslint-disable-line

  useEffect(() => {
    if (!map.current) return;
    userLayer.current.clearLayers();
    if (userPos) L.marker(userPos, { icon: dot, interactive: false }).addTo(userLayer.current);
  }, [userPos]);

  useEffect(() => {
    if (!map.current || !selectedId) return;
    const m = markers.find((x) => x.id === selectedId);
    if (m?.position) map.current.flyTo(m.position, Math.max(map.current.getZoom(), 16), { duration: 0.6 });
  }, [selectedId]); // eslint-disable-line

  return <div ref={el} className={clsx('z-0 h-80 w-full overflow-hidden rounded-2xl border border-line', className)} role="application" aria-label="Map" />;
}
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Click the map (or drag the pin) to choose coordinates. */
export function LocationPicker({ value, onChange, className, center }) {
  const el = useRef(null); const map = useRef(null); const marker = useRef(null);
  useEffect(() => {
    const start = value || center || defaultCenter();
    map.current = L.map(el.current, { center: start, zoom: 16 });
    L.tileLayer(TILES, { attribution: ATTR, maxZoom: 19 }).addTo(map.current);
    const place = (ll) => {
      if (!marker.current) {
        marker.current = L.marker(ll, { icon: pin('#f97316'), draggable: true }).addTo(map.current);
        marker.current.on('dragend', () => { const p = marker.current.getLatLng(); onChange([+p.lat.toFixed(6), +p.lng.toFixed(6)]); });
      } else marker.current.setLatLng(ll);
    };
    if (value) place(value);
    map.current.on('click', (e) => { place(e.latlng); onChange([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]); });
    map.current._place = place;
    const t = setTimeout(() => map.current?.invalidateSize(), 200);
    return () => { clearTimeout(t); map.current.remove(); marker.current = null; };
    // eslint-disable-next-line
  }, []);
  useEffect(() => { if (value && map.current) { map.current._place(value); } }, [value]);
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => { const ll = [+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)]; map.current.setView(ll, 17); map.current._place(ll); onChange(ll); });
  return (
    <div className="relative">
      <div ref={el} className={clsx('h-64 w-full overflow-hidden rounded-2xl border border-line', className)} />
      <button type="button" onClick={locate} className="absolute right-3 top-3 z-[400] flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold shadow-card hover:bg-surface-2"><LocateFixed size={14} />My location</button>
    </div>
  );
}
