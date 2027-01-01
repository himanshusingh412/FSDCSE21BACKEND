import L from 'leaflet';
import { memo, useEffect, useMemo } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents, ZoomControl } from 'react-leaflet';
import { lockState, UNLOCK_RADIUS_M } from './capsule.js';
import { DEFAULT_SPOT } from './hooks.js';
import { stampSvg } from './Postmark.jsx';

const label = (className, text) => L.divIcon({ className, html: `<span>${text}</span>`, iconSize: [0, 0] });
const YOU = label('you-marker', 'You');
const PIN = label('pin-marker', 'New capsule');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function MapEvents({ focus, onPick }) {
  const map = useMap();
  useMapEvents({
    click: ({ latlng }) => {
      const { lat, lng } = latlng.wrap();
      onPick({ lat, lng });
    },
  });
  useEffect(() => {
    if (focus) map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), 17), { animate: !reducedMotion.matches, duration: 0.8 });
  }, [map, focus]);
  // Leaflet needs to be told when its box changes size
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

// Takes plain values so the clock ticking does not redraw every pin
const CapsuleMarker = memo(function CapsuleMarker({ id, title, lat, lng, inPlace, due, opened, ready, selected, onSelect }) {
  const icon = useMemo(
    () => L.divIcon({ className: 'stamp-marker', html: stampSvg({ inPlace, due, opened, ready }), iconSize: [36, 36] }),
    [inPlace, due, opened, ready]
  );
  const handlers = useMemo(() => ({ click: () => onSelect(id) }), [id, onSelect]);
  const colour = ready ? '#c4213a' : '#1a2b5f';
  return (
    <>
      <Circle
        center={[lat, lng]} radius={UNLOCK_RADIUS_M} interactive={false}
        pathOptions={{ color: colour, weight: selected ? 3 : 1.5, dashArray: inPlace ? null : '6 5', fillOpacity: selected ? 0.12 : 0.04 }}
      />
      {/* Leaflet reads the title only when it creates a marker, so a new title needs a new marker */}
      <Marker key={title} position={[lat, lng]} icon={icon} title={title} alt={title} eventHandlers={handlers} zIndexOffset={selected ? 500 : 0} />
    </>
  );
});

function DraggableLabel({ position, icon, title, draggable, onMove }) {
  const handlers = useMemo(() => ({
    dragend: ({ target }) => {
      const { lat, lng } = target.getLatLng().wrap();
      onMove({ lat, lng });
    },
  }), [onMove]);
  return <Marker position={[position.lat, position.lng]} icon={icon} title={title} alt={title} draggable={draggable} eventHandlers={handlers} zIndexOffset={1000} />;
}

export default function MapView({ capsules, now, me, focus, selectedId, pin, onPick, onSelect }) {
  return (
    <MapContainer center={[DEFAULT_SPOT.lat, DEFAULT_SPOT.lng]} zoom={16} zoomControl={false} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ZoomControl position="bottomright" />
      <MapEvents focus={focus} onPick={onPick} />
      {capsules.map((capsule) => {
        const { inPlace, due, opened, ready } = lockState(capsule, now);
        return (
          <CapsuleMarker
            key={capsule.id} id={capsule.id} title={capsule.title} lat={capsule.lat} lng={capsule.lng}
            {...{ inPlace, due, opened, ready }} selected={capsule.id === selectedId} onSelect={onSelect}
          />
        );
      })}
      {me.position && (
        <DraggableLabel key={String(me.simulating)} position={me.position} icon={YOU} title="You" draggable={me.simulating} onMove={me.moveTo} />
      )}
      {pin && <DraggableLabel position={pin} icon={PIN} title="New capsule" draggable onMove={onPick} />}
    </MapContainer>
  );
}
