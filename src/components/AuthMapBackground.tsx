import { useEffect, useRef } from 'react';
import L from 'leaflet';

/**
 * Fake free-spot positions scattered around Oviedo's centre.
 * Enough to give a "busy city" feeling.
 */
const FAKE_SPOTS: [number, number][] = [
  [43.3623, -5.8468], [43.3610, -5.8505], [43.3640, -5.8520], [43.3598, -5.8480],
  [43.3632, -5.8445], [43.3585, -5.8535], [43.3650, -5.8490], [43.3605, -5.8430],
  [43.3618, -5.8555], [43.3575, -5.8475], [43.3645, -5.8560], [43.3590, -5.8415],
  [43.3628, -5.8580], [43.3660, -5.8440], [43.3570, -5.8510], [43.3635, -5.8395],
  [43.3612, -5.8600], [43.3580, -5.8390], [43.3655, -5.8530], [43.3595, -5.8570],
  [43.3668, -5.8470], [43.3558, -5.8500], [43.3642, -5.8350], [43.3600, -5.8620],
  [43.3625, -5.8310], [43.3565, -5.8550], [43.3672, -5.8380], [43.3588, -5.8340],
  [43.3648, -5.8610], [43.3615, -5.8290], [43.3555, -5.8460], [43.3638, -5.8640],
];

const SPOT_LETTER = `<span style="color:#fff;font-weight:900;font-size:14px;line-height:1;letter-spacing:-0.02em;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',system-ui,sans-serif;">P</span>`;

function createSpotMarkerHtml(opacity: number): string {
  return `
    <div style="
      display:flex;flex-direction:column;align-items:center;
      opacity:${opacity};
      filter:drop-shadow(0 2px 6px rgba(16,185,129,0.5));
    ">
      <div style="
        width:28px;height:28px;
        background:linear-gradient(135deg,#10b981,#059669);
        border-radius:50%;
        display:flex;align-items:center;justify-content:center;
        border:2.5px solid rgba(255,255,255,0.9);
      ">${SPOT_LETTER}</div>
      <div style="
        width:0;height:0;
        border-left:5px solid transparent;
        border-right:5px solid transparent;
        border-top:5px solid #059669;
        margin-top:-1px;
      "></div>
    </div>
  `;
}

/** A cluster icon for the background */
function createClusterHtml(count: number): string {
  return `
    <div style="
      position:relative;width:42px;height:42px;
      filter:drop-shadow(0 4px 12px rgba(16,185,129,0.5));
    ">
      <div class="cluster-marker-pulse" style="
        position:absolute;inset:-4px;
        border-radius:50%;
        background:rgba(16,185,129,0.2);
      "></div>
      <div style="
        position:absolute;inset:0;
        border-radius:50%;
        background:linear-gradient(135deg,#10b981 0%,#059669 100%);
        border:2.5px solid rgba(255,255,255,0.9);
        display:flex;align-items:center;justify-content:center;
        color:#fff;font-weight:800;font-size:15px;
        letter-spacing:-0.02em;
      ">${count}</div>
    </div>
  `;
}

/** A decorative car marker */
const CAR_HTML = `
  <div style="
    display:flex;flex-direction:column;align-items:center;
    filter:drop-shadow(0 2px 8px rgba(245,158,11,0.5));
  ">
    <div style="
      width:34px;height:34px;
      background:linear-gradient(135deg,#f59e0b,#d97706);
      border-radius:50%;
      display:flex;align-items:center;justify-content:center;
      border:2.5px solid rgba(255,255,255,0.9);
    ">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2.7-3.4A1 1 0 0 0 14.5 6h-5a1 1 0 0 0-.8.4L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/>
        <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
      </svg>
    </div>
    <div style="
      width:0;height:0;
      border-left:6px solid transparent;
      border-right:6px solid transparent;
      border-top:6px solid #d97706;
      margin-top:-1px;
    "></div>
  </div>
`;

/** User location pulsing dot */
const USER_HTML = `
  <div style="position:relative;width:26px;height:26px;">
    <div class="user-marker-pulse" style="
      position:absolute;inset:0;
      border-radius:50%;
      background:rgba(59,130,246,0.35);
    "></div>
    <div style="
      position:absolute;inset:5px;
      border-radius:50%;
      background:#3b82f6;
      border:2.5px solid #fff;
      box-shadow:0 0 10px rgba(59,130,246,0.6);
    "></div>
  </div>
`;

export default function AuthMapBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Restrict tiles to Spain bounding box to save bandwidth
    const spainBounds = L.latLngBounds(
      L.latLng(27.5, -18.5), // SW: Canarias
      L.latLng(43.9, 4.5),   // NE: Pirineos
    );

    const map = L.map(containerRef.current, {
      center: [43.3614, -5.8493],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      keyboard: false,
      boxZoom: false,
      maxBounds: spainBounds,
      maxBoundsViscosity: 1.0,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      bounds: spainBounds,
    }).addTo(map);

    // Add fake free-spot markers with varying opacity
    FAKE_SPOTS.forEach((pos, i) => {
      const opacity = 0.5 + Math.random() * 0.5;
      L.marker(pos, {
        icon: L.divIcon({
          className: '',
          iconSize: [28, 34],
          iconAnchor: [14, 34],
          html: createSpotMarkerHtml(opacity),
        }),
        interactive: false,
      }).addTo(map);
      // Stagger appearance with CSS
      void i;
    });

    // Add a couple of cluster icons
    L.marker([43.3630, -5.8500], {
      icon: L.divIcon({ className: '', iconSize: [42, 42], iconAnchor: [21, 21], html: createClusterHtml(5) }),
      interactive: false,
    }).addTo(map);

    L.marker([43.3580, -5.8450], {
      icon: L.divIcon({ className: '', iconSize: [42, 42], iconAnchor: [21, 21], html: createClusterHtml(3) }),
      interactive: false,
    }).addTo(map);

    // A parked car
    L.marker([43.3620, -5.8475], {
      icon: L.divIcon({ className: '', iconSize: [34, 42], iconAnchor: [17, 42], html: CAR_HTML }),
      interactive: false,
    }).addTo(map);

    // User location
    L.marker([43.3614, -5.8493], {
      icon: L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: USER_HTML }),
      interactive: false,
    }).addTo(map);

    mapRef.current = map;

    // Slow pan for a "living" feel
    let frame: number;
    let t = 0;
    const animate = () => {
      t += 0.0004;
      const lat = 43.3614 + Math.sin(t) * 0.002;
      const lng = -5.8493 + Math.cos(t * 0.7) * 0.002;
      map.setView([lat, lng], 15, { animate: false });
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div className="absolute inset-0" style={{ zIndex: 0 }}>
      <div ref={containerRef} className="h-full w-full" />
      {/* Dark gradient overlay — must sit above leaflet tiles (z-index 400+) */}
      <div className="absolute inset-0 bg-gradient-to-b from-gray-950/40 via-gray-950/75 to-gray-950/95" style={{ zIndex: 500 }} />
    </div>
  );
}
