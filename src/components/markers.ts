import L from 'leaflet';

// ── Spot age thresholds (minutes) ──────────────────────
const AGE_FRESH = 5;   // 0–5 min: green (fresh)
const AGE_WARM  = 10;  // 5–10 min: amber (aging)
                        // 10–15 min: orange-red (stale)

function spotColors(ageMinutes: number) {
  if (ageMinutes <= AGE_FRESH) {
    return {
      gradient: 'linear-gradient(135deg,#34d399,#10b981,#059669)',
      tip: '#059669',
      glow: 'rgba(16,185,129,0.45)',
      shadow: 'rgba(16,185,129,0.3)',
    };
  }
  if (ageMinutes <= AGE_WARM) {
    return {
      gradient: 'linear-gradient(135deg,#fbbf24,#f59e0b,#d97706)',
      tip: '#d97706',
      glow: 'rgba(245,158,11,0.45)',
      shadow: 'rgba(245,158,11,0.3)',
    };
  }
  return {
    gradient: 'linear-gradient(135deg,#fb923c,#f97316,#ea580c)',
    tip: '#ea580c',
    glow: 'rgba(249,115,22,0.45)',
    shadow: 'rgba(249,115,22,0.3)',
  };
}

export const userIcon = L.divIcon({
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `
    <div style="position:relative;width:28px;height:28px;">
      <div class="user-marker-pulse" style="
        position:absolute;inset:0;
        border-radius:50%;
        background:rgba(59,130,246,0.25);
      "></div>
      <div style="
        position:absolute;inset:5px;
        border-radius:50%;
        background:linear-gradient(135deg,#60a5fa,#3b82f6);
        border:3px solid #fff;
        box-shadow:0 0 16px rgba(59,130,246,0.5),0 2px 8px rgba(0,0,0,0.3);
      "></div>
    </div>
  `,
});

export const carIcon = L.divIcon({
  className: '',
  iconSize: [42, 48],
  iconAnchor: [21, 48],
  html: `
    <div style="
      display:flex;flex-direction:column;align-items:center;
      filter:drop-shadow(0 4px 12px rgba(0,0,0,0.4));
    ">
      <div style="
        width:36px;height:36px;
        background:linear-gradient(135deg,#fbbf24,#f59e0b,#d97706);
        border-radius:50%;
        display:flex;align-items:center;justify-content:center;
        border:3px solid rgba(255,255,255,0.95);
        box-shadow:0 0 20px rgba(245,158,11,0.35),inset 0 1px 0 rgba(255,255,255,0.2);
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2.7-3.4A1 1 0 0 0 14.5 6h-5a1 1 0 0 0-.8.4L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/>
          <circle cx="7" cy="17" r="2"/>
          <circle cx="17" cy="17" r="2"/>
        </svg>
      </div>
      <div style="
        width:0;height:0;
        border-left:7px solid transparent;
        border-right:7px solid transparent;
        border-top:7px solid #d97706;
        margin-top:-1px;
      "></div>
    </div>
  `,
});

export function createClusterIcon(count: number): L.DivIcon {
  const size = count >= 100 ? 56 : count >= 10 ? 50 : 44;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div style="
        position:relative;width:${size}px;height:${size}px;
        filter:drop-shadow(0 4px 16px rgba(16,185,129,0.45));
      ">
        <div class="cluster-marker-pulse" style="
          position:absolute;inset:-5px;
          border-radius:50%;
          background:rgba(16,185,129,0.15);
        "></div>
        <div style="
          position:absolute;inset:0;
          border-radius:50%;
          background:linear-gradient(135deg,#34d399 0%,#10b981 50%,#059669 100%);
          border:3px solid rgba(255,255,255,0.95);
          display:flex;align-items:center;justify-content:center;
          color:#fff;font-weight:800;font-size:${count >= 100 ? 14 : 15}px;
          letter-spacing:-0.02em;
          box-shadow:0 0 24px rgba(16,185,129,0.3),inset 0 1px 0 rgba(255,255,255,0.15);
        ">${count}</div>
      </div>
    `,
  });
}

/**
 * Free spot marker with a "P" icon.
 * Color shifts from green → amber → orange based on age.
 */
export function createFreeSpotIcon(opacity: number, ageMinutes = 0): L.DivIcon {
  const c = spotColors(ageMinutes);
  return L.divIcon({
    className: '',
    iconSize: [32, 38],
    iconAnchor: [16, 38],
    html: `
      <div style="
        display:flex;flex-direction:column;align-items:center;
        opacity:${opacity};
        filter:drop-shadow(0 3px 8px ${c.glow});
        transition:opacity 0.5s ease;
      ">
        <div style="
          width:30px;height:30px;
          background:${c.gradient};
          border-radius:50%;
          display:flex;align-items:center;justify-content:center;
          border:3px solid rgba(255,255,255,0.95);
          box-shadow:0 0 18px ${c.shadow},inset 0 1px 0 rgba(255,255,255,0.15);
        ">
          <span style="
            color:#fff;
            font-weight:900;
            font-size:15px;
            line-height:1;
            letter-spacing:-0.02em;
            font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',system-ui,sans-serif;
          ">P</span>
        </div>
        <div style="
          width:0;height:0;
          border-left:6px solid transparent;
          border-right:6px solid transparent;
          border-top:6px solid ${c.tip};
          margin-top:-1px;
        "></div>
      </div>
    `,
  });
}
