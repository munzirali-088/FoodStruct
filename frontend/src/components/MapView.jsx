import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

// Leaflet + OpenStreetMap live map.
// Restaurants, riders aur delivery routes dikhata hai.
// Note: demo mein rider locations simulated GPS hain, asal GPS nahi.

function markerIcon(color, label) {
  return L.divIcon({
    className: '',
    html: `<div class="fs-marker" style="background:${color}">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export default function MapView({
  restaurants = [],
  riders = [],
  deliveries = [],
  height = 360,
  title = 'Live Map',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    map.setView([30.3753, 69.3451], 6);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const points = [];

    restaurants.forEach((restaurant) => {
      if (restaurant.lat == null || restaurant.lng == null) return;
      const point = [restaurant.lat, restaurant.lng];
      points.push(point);
      L.marker(point, { icon: markerIcon('#C8102E', 'R') })
        .bindPopup(
          `<strong>${restaurant.name}</strong><br/>${restaurant.area || ''}<br/>Restaurant`,
        )
        .addTo(layer);
    });

    riders.forEach((rider) => {
      if (rider.lat == null || rider.lng == null) return;
      const point = [rider.lat, rider.lng];
      points.push(point);
      const busy = rider.order_id || String(rider.status || '').toLowerCase() === 'busy';
      L.marker(point, { icon: markerIcon(busy ? '#f59e0b' : '#34d399', 'D') })
        .bindPopup(
          `<strong>${rider.name}</strong><br/>Status: ${rider.status || (busy ? 'Busy' : 'Available')}` +
            (rider.order_id ? `<br/>Order: ${rider.order_id}` : ''),
        )
        .addTo(layer);
    });

    deliveries.forEach((delivery) => {
      const route = (delivery.route || []).filter(
        (point) => Array.isArray(point) && point.length === 2,
      );
      if (route.length < 2) return;
      route.forEach((point) => points.push(point));
      L.polyline(route, { color: '#C8102E', weight: 4, opacity: 0.9 })
        .bindPopup(
          `<strong>Order ${delivery.order_id}</strong><br/>Status: ${delivery.status || ''}`,
        )
        .addTo(layer);
      L.marker(route[0], { icon: markerIcon('#a78bfa', 'P') })
        .bindPopup(`Pickup — Order ${delivery.order_id}`)
        .addTo(layer);
      L.marker(route[route.length - 1], { icon: markerIcon('#fb7185', 'C') })
        .bindPopup(`Customer destination — Order ${delivery.order_id}`)
        .addTo(layer);
    });

    if (points.length) {
      map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 15 });
    }
  }, [restaurants, riders, deliveries]);

  const hasData = restaurants.length || riders.length || deliveries.length;

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-neutral-900">{title}</h3>
        <div className="flex flex-wrap gap-2 text-xs text-neutral-600">
          <span className="chip">R = Restaurant</span>
          <span className="chip">D = Rider</span>
          <span className="chip">P = Pickup</span>
          <span className="chip">C = Customer</span>
        </div>
      </div>
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full overflow-hidden rounded-2xl border border-neutral-200"
      />
      {!hasData ? (
        <p className="text-sm text-neutral-500">
          Map data abhi nahi mila. Backend chalao to restaurants aur riders yahan live dikhenge.
        </p>
      ) : null}
      <p className="text-xs text-slate-500">
        Note: University demo ke liye rider locations <strong>simulated GPS</strong> hain,
        asal GPS nahi. Map tiles OpenStreetMap se aati hain.
      </p>
    </section>
  );
}
