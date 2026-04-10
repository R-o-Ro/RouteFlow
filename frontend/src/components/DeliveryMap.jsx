import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons broken by webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const priorityColors = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };

const createIcon = (color) => L.divIcon({
  className: '',
  html: `<div style="
    width:14px;height:14px;border-radius:50%;
    background:${color};border:2px solid white;
    box-shadow:0 0 4px rgba(0,0,0,0.4)">
  </div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

// Auto-fit map to all markers
function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      map.fitBounds(positions, { padding: [40, 40] });
    }
  }, [positions]);
  return null;
}

export default function DeliveryMap({ deliveries, routePoints = [] }) {
  const positioned = deliveries.filter(d => d.coordinates?.lat && d.coordinates?.lng);
  const positions = positioned.map(d => [d.coordinates.lat, d.coordinates.lng]);
  const center = positions.length > 0 ? positions[0] : [26.9124, 75.7873]; // Jaipur default

  return (
    <MapContainer
      center={center}
      zoom={12}
      style={{ height: '420px', width: '100%', borderRadius: '12px' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {positioned.map(d => (
        <Marker
          key={d._id}
          position={[d.coordinates.lat, d.coordinates.lng]}
          icon={createIcon(priorityColors[d.priority] || '#3b82f6')}
        >
          <Popup>
            <div style={{ minWidth: '160px' }}>
              <p style={{ fontWeight: 600, marginBottom: 4 }}>{d.address}</p>
              <p style={{ fontSize: 12, color: '#6b7280' }}>
                Priority: <strong>{d.priority}</strong>
              </p>
              <p style={{ fontSize: 12, color: '#6b7280' }}>
                Status: <strong>{d.status.replace('_', ' ')}</strong>
              </p>
              {d.assignedAgent && (
                <p style={{ fontSize: 12, color: '#6b7280' }}>
                  Agent: <strong>{d.assignedAgent.name}</strong>
                </p>
              )}
            </div>
          </Popup>
        </Marker>
      ))}

      {routePoints.length > 1 && (
        <Polyline positions={routePoints} color="#3b82f6" weight={3} dashArray="6 4" />
      )}

      {positions.length > 0 && <FitBounds positions={positions} />}
    </MapContainer>
  );
}