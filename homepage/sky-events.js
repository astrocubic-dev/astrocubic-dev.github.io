import {
  AngleBetween, Equator, Horizon, MakeTime, Observer, SearchAltitude, SearchRiseSet
} from './vendor/astronomy.js';

const targets = ['Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const sampleStep = 5 * 60 * 1000;

function position(body, time, observer) {
  // Topocentric coordinates of date, including lunar parallax.
  const { ra, dec, vec } = Equator(body, time, observer, true, true);
  const { altitude, azimuth } = Horizon(time, observer, ra, dec);
  return { altitude, azimuth, vec };
}

// The caller supplies the two local midnights as instants, even on DST changes.
export function skyEvents(start, end, latitude, longitude) {
  const observer = new Observer(latitude, longitude, 0);
  const events = [];

  function crossings(body, direction, type, twilight = false) {
    // Some days have no crossing, and a long local day can have two.
    let from = start;
    while (from < end) {
      const days = (end - from) / 86400000;
      const crossing = twilight
        ? SearchAltitude(body, observer, direction, from, days, -18)
        : SearchRiseSet(body, observer, direction, from, days);
      if (!crossing || crossing.date >= end) break;
      const { azimuth } = position(body, crossing, observer);
      events.push({ time: crossing.date, type, azimuth });
      from = new Date(crossing.date.getTime() + 1000);
    }
  }

  crossings('Sun', 1, 'dawn', true);
  crossings('Sun', 1, 'sunrise');
  crossings('Sun', -1, 'sunset');
  crossings('Sun', -1, 'dusk', true);
  crossings('Moon', 1, 'moonrise');
  crossings('Moon', -1, 'moonset');

  // Observing picks within the usable part of the night, not exact transits
  // or conjunctions. Both members of each pair must clear the horizon cutoff.
  const planets = new Map();
  const pairs = new Map();
  for (let ms = start.getTime(); ms < end; ms += sampleStep) {
    const time = new Date(ms);
    const instant = MakeTime(time);
    if (position('Sun', instant, observer).altitude > -6) continue;

    const visible = [];
    for (const body of targets) {
      const { altitude, azimuth, vec } = position(body, instant, observer);
      if (altitude < 10) continue;
      if (body !== 'Moon' && (!planets.has(body) || altitude > planets.get(body).altitude)) {
        planets.set(body, { time, type: 'planet', body, altitude, azimuth });
      }

      // Moon comes first in targets, so lunar pairs always use the 5° limit.
      for (const first of visible) {
        const separation = AngleBetween(first.vec, vec);
        if (separation > (first.body === 'Moon' ? 5 : 8)) continue;
        const key = first.body + body;
        if (!pairs.has(key) || separation < pairs.get(key).separation) {
          pairs.set(key, { time, type: 'pair', body: first.body, other: body, separation });
        }
      }
      visible.push({ body, vec });
    }
  }
  events.push(...planets.values(), ...pairs.values());
  return events.sort((a, b) => a.time - b.time);
}
