import { useEffect, useId, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import { coimbatoreView } from './mockOutages.js';
import './OutageMap.css';

const heatGradient = { 0.2: '#2563eb', 0.45: '#0d9488', 0.65: '#facc15', 0.85: '#f97316', 1: '#dc2626' };

export default function OutageMap({ outages, onSelectLocation }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [mode, setMode] = useState('markers');
  const [selection, setSelection] = useState(null);
  useEffect(() => {
    if (selection) onSelectLocation?.({ latitude: selection.latlng.lat, longitude: selection.latlng.lng });
  }, [selection, onSelectLocation]);
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  const helpId = useId();
  const titleId = useId();

  useEffect(() => {
    const { center, zoom } = coimbatoreView;
    const container = containerRef.current;
    const map = L.map(container, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView(center, zoom);
    mapRef.current = map;
    map.createPane('outage-selection').style.zIndex = '450';

    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });

    let loadedAnyTile = false;
    tiles.on('tileload', () => {
      loadedAnyTile = true;
      setTilesUnavailable(false);
    });
    tiles.on('load', () => setTilesUnavailable(!loadedAnyTile));
    tiles.addTo(map);

    map.on('click', ({ latlng }) => {
      container.focus({ preventScroll: true });
      setSelection({ latlng });
    });

    // Let the page scroll normally until the user activates the map.
    const enableWheelZoom = () => map.scrollWheelZoom.enable();
    const disableWheelZoom = () => map.scrollWheelZoom.disable();
    container.addEventListener('focus', enableWheelZoom);
    container.addEventListener('blur', disableWheelZoom);

    const resize = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resize.observe(container);

    return () => {
      resize.disconnect();
      container.removeEventListener('focus', enableWheelZoom);
      container.removeEventListener('blur', disableWheelZoom);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (mode === 'heatmap') {
      const maxReports = Math.max(1, ...outages.map(({ reports }) => reports));
      const points = outages.map(({ latitude, longitude, reports }) => [
        latitude, longitude, reports / maxReports,
      ]);
      const heat = L.heatLayer(points, {
        radius: 32,
        blur: 22,
        maxZoom: coimbatoreView.zoom,
        minOpacity: 0.08,
        gradient: heatGradient,
      }).addTo(map);

      return () => heat.remove();
    }

    const markers = L.layerGroup().addTo(map);
    for (const outage of outages) {
      const latlng = L.latLng(outage.latitude, outage.longitude);
      const marker = L.marker(latlng, {
        icon: L.divIcon({ className: 'outage-map-marker', iconSize: [18, 18], iconAnchor: [9, 9] }),
        title: outage.name,
        bubblingMouseEvents: false,
      }).on('click', () => setSelection({ latlng, outage })).addTo(markers);
      marker.getElement().setAttribute('aria-label', `${outage.name}, ${outage.reports} mock reports`);
    }

    return () => markers.remove();
  }, [mode, outages]);

  useEffect(() => {
    if (!selection) return;

    const marker = L.circleMarker(selection.latlng, {
      pane: 'outage-selection',
      radius: 13,
      color: '#0f172a',
      fill: false,
      weight: 3,
      interactive: false,
    }).addTo(mapRef.current);

    return () => marker.remove();
  }, [selection]);

  function selectOutage(event) {
    const outage = outages.find(({ id }) => id === event.target.value);
    if (!outage) {
      setSelection(null);
      return;
    }

    const latlng = L.latLng(outage.latitude, outage.longitude);
    setSelection({ latlng, outage });
    mapRef.current.panTo(latlng);
  }

  return (
    <section className="outage-map" aria-labelledby={titleId}>
      <div className="map-toolbar">
        <div className="map-heading">
          <h2 id={titleId}>Outage map</h2>
          <p>Coimbatore · Mock reports</p>
        </div>
        <div className="map-modes" role="group" aria-label="Map view">
          <button type="button" aria-pressed={mode === 'markers'} onClick={() => setMode('markers')}>Outage points</button>
          <button type="button" aria-pressed={mode === 'heatmap'} onClick={() => setMode('heatmap')}>Heatmap</button>
        </div>
        <div className="map-location">
          <select aria-label="Select a location" value={selection?.outage?.id ?? ''} onChange={selectOutage}>
            <option value="">Choose a neighbourhood</option>
            {outages.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        <button type="button" onClick={() => {
          const { center, zoom } = coimbatoreView;
          mapRef.current.setView(center, zoom);
        }}>Reset view</button>
      </div>

      <div className="map-canvas" ref={containerRef} role="region" aria-label="Interactive map of Coimbatore" aria-describedby={helpId} />
      {tilesUnavailable && <p className="map-help" role="status">The basemap is unavailable. Mock outage points and the heatmap still work.</p>}
      <footer className="map-details">
        {mode === 'heatmap' && (
          <div className="heat-key">
            <strong>Relative report intensity</strong>
            <span>Lower</span><span className="heat-key-scale" aria-hidden="true" /><span>Higher</span>
          </div>
        )}
        <p aria-live="polite">
          {selection ? (
            selection.outage
              ? `${selection.outage.name} · ${selection.outage.reports} mock reports`
              : `Selected coordinates: ${selection.latlng.lat.toFixed(5)}, ${selection.latlng.lng.toFixed(5)}`
          ) : 'Select a point on the map to see details.'}
        </p>
        <p id={helpId}>Pinch or double-click to zoom. Click the map to enable scroll and keyboard zoom.</p>
      </footer>
    </section>
  );
}
