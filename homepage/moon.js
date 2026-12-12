// Orbit Now • Astronomy.swift (SkyCalculator and MoonPhase).
// Angles are degrees. Distance cancels out in the direction of each orbit.
const rad = Math.PI / 180;
const sin = angle => Math.sin(angle * rad);
const cos = angle => Math.cos(angle * rad);
const degrees = angle => (angle % 360 + 360) % 360;

function trueAnomaly(mean, eccentricity) {
  const eccentric = mean + eccentricity / rad * sin(mean) * (1 + eccentricity * cos(mean));
  const x = cos(eccentric) - eccentricity;
  const y = Math.sqrt(1 - eccentricity ** 2) * sin(eccentric);
  return Math.atan2(y, x) / rad;
}

export function moonPhase(date) {
  const days = date.getTime() / 86400000 + 2440587.5 - 2451543.5;
  const solarMean = degrees(356.0470 + 0.9856002585 * days);
  const solarPeriapsis = degrees(282.9404 + 0.0000470935 * days);
  const sun = trueAnomaly(solarMean, 0.016709 - 0.000000001151 * days) + solarPeriapsis;

  const node = degrees(125.1228 - 0.0529538083 * days);
  const inclination = 5.1454;
  const periapsis = degrees(318.0634 + 0.1643573223 * days);
  const mean = degrees(115.3654 + 13.0649929509 * days);
  const argument = trueAnomaly(mean, 0.0549) + periapsis;
  const x = cos(node) * cos(argument) - sin(node) * sin(argument) * cos(inclination);
  const y = sin(node) * cos(argument) + cos(node) * sin(argument) * cos(inclination);
  const z = sin(argument) * sin(inclination);

  // Periodic corrections use mean longitudes, not the apparent Sun above.
  const elongation = degrees(mean + periapsis + node - solarMean - solarPeriapsis);
  const latitudeArg = degrees(mean + periapsis);
  const longitude = Math.atan2(y, x) / rad
    - 1.274 * sin(mean - 2 * elongation)
    + 0.658 * sin(2 * elongation)
    - 0.186 * sin(solarMean)
    - 0.059 * sin(2 * mean - 2 * elongation)
    - 0.057 * sin(mean - 2 * elongation + solarMean)
    + 0.053 * sin(mean + 2 * elongation)
    + 0.046 * sin(2 * elongation - solarMean)
    + 0.041 * sin(mean - solarMean)
    - 0.035 * sin(elongation)
    - 0.031 * sin(mean + solarMean)
    - 0.015 * sin(2 * latitudeArg - 2 * elongation)
    + 0.011 * sin(mean - 4 * elongation);
  const latitude = Math.atan2(z, Math.hypot(x, y)) / rad
    - 0.173 * sin(latitudeArg - 2 * elongation)
    - 0.055 * sin(mean - latitudeArg - 2 * elongation)
    - 0.046 * sin(mean + latitudeArg - 2 * elongation)
    + 0.033 * sin(latitudeArg + 2 * elongation)
    + 0.017 * sin(2 * mean + latitudeArg);

  const delta = degrees(longitude - sun);
  return {
    illumination: (1 - cos(latitude) * cos(delta)) / 2,
    isWaxing: delta < 180,
    phaseIndex: Math.round(delta / 45) % 8
  };
}

const moon = document.querySelector('.today-moon');
const canvas = moon.querySelector('canvas');
const phaseName = moon.querySelector('strong');
const time = moon.querySelector('time');
const painting = new Image();
const english = document.documentElement.lang === 'en';
const names = english
  ? ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
     'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']
  : ['새달', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'];

function paintPhase({illumination, isWaxing}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  // The painted disc is slightly off-centre within the transparent 192px PNG.
  if (painting.naturalWidth) {
    ctx.drawImage(painting, 0, 0);
  } else {
    ctx.fillStyle = '#f6efdb';
    ctx.beginPath();
    ctx.ellipse(95.5, 94, 89.5, 91, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The projected terminator is half an ellipse. Mirror the shadow only,
  // keeping the lunar features in the same orientation throughout the month.
  const curve = 1 - 2 * illumination;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.translate(95.5, 94);
  ctx.scale(isWaxing ? 1 : -1, 1);
  ctx.beginPath();
  ctx.moveTo(-100, -100);
  ctx.lineTo(0, -100);
  ctx.ellipse(0, 0, 89.5 * Math.abs(curve), 91, 0, -Math.PI / 2, Math.PI / 2, curve < 0);
  ctx.lineTo(0, 100);
  ctx.lineTo(-100, 100);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8, 17, 43, .83)';
  ctx.fill();
  ctx.restore();
}

let timer;
function refresh() {
  clearTimeout(timer);
  if (document.hidden) return;
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-');
  if (time.dateTime !== date) {
    time.dateTime = date;
    time.textContent = now.toLocaleDateString(english ? 'en-US' : 'ko-KR', {
      month: 'short', day: 'numeric', weekday: english ? 'short' : 'long'
    });
  }
  const phase = moonPhase(now);
  const name = names[phase.phaseIndex];
  if (phaseName.textContent !== name) phaseName.textContent = name;
  paintPhase(phase);
  // Align to the visitor's clock, including local midnight.
  const nextHour = new Date(now);
  nextHour.setHours(now.getHours() + 1, 0, 0, 0);
  timer = setTimeout(refresh, nextHour - now);
}

painting.onload = refresh;
painting.src = new URL('assets/widget-oil-moon.png', import.meta.url);
document.addEventListener('visibilitychange', refresh);
window.addEventListener('pageshow', refresh);
refresh();
