const dialog = document.querySelector('#sky-guide');
const openButton = document.querySelector('.sky-open');
const locationButton = dialog.querySelector('.sky-locate');
const locationLabel = locationButton.textContent;
const sites = dialog.querySelector('select');
const date = dialog.querySelector('.sky-date');
const list = dialog.querySelector('ol');
const status = dialog.querySelector('.sky-status');
const english = document.documentElement.lang === 'en';
const tr = (ko, en) => english ? en : ko;
const places = {
  seoul: [tr('서울', 'Seoul'), 37.5665, 126.9780, 'Asia/Seoul'],
  busan: [tr('부산', 'Busan'), 35.1796, 129.0756, 'Asia/Seoul'],
  jeju: [tr('제주', 'Jeju'), 33.4996, 126.5312, 'Asia/Seoul'],
  sydney: [tr('시드니', 'Sydney'), -33.8688, 151.2093, 'Australia/Sydney'],
  london: [tr('런던', 'London'), 51.5074, -0.1278, 'Europe/London'],
  newYork: [tr('뉴욕', 'New York'), 40.7128, -74.006, 'America/New_York'],
  losAngeles: [tr('로스앤젤레스', 'Los Angeles'), 34.0522, -118.2437, 'America/Los_Angeles']
};
for (const [key, [name]] of Object.entries(places)) sites.add(new Option(name, key));

const directions = english
  ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  : ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
const names = {
  dawn: tr('새벽 천문박명 시작', 'Astronomical dawn'),
  dusk: tr('저녁 천문박명 종료', 'Astronomical dusk'),
  sunrise: tr('일출', 'Sunrise'), sunset: tr('일몰', 'Sunset'),
  moonrise: tr('달 뜨는 시각', 'Moonrise'), moonset: tr('달 지는 시각', 'Moonset'),
  Moon: tr('달', 'Moon'), Mercury: tr('수성', 'Mercury'), Venus: tr('금성', 'Venus'),
  Mars: tr('화성', 'Mars'), Jupiter: tr('목성', 'Jupiter'), Saturn: tr('토성', 'Saturn')
};

// Find the actual boundaries of this civil date. A day can be 23 or 25 hours.
export function localDay(now, timeZone) {
  const calendar = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'short' });
  const today = calendar.format(now);
  const minute = Math.floor(now.getTime() / 60000);
  function boundary(direction) {
    let inside = minute;
    let outside = minute + direction * 26 * 60;
    while (Math.abs(outside - inside) > 1) {
      const mid = Math.floor((outside + inside) / 2);
      if (calendar.format(mid * 60000) === today) inside = mid;
      else outside = mid;
    }
    return new Date(Math.max(inside, outside) * 60000);
  }
  return [boundary(-1), boundary(1)];
}

function eventRow(event, clock, end) {
  const { time, type, body, other, altitude, azimuth, separation } = event;
  const item = document.createElement('li');
  item.dataset.kind = type;
  const when = document.createElement('time');
  when.dateTime = time.toISOString();
  when.textContent = clock.format(Math.min(time.getTime() + 30000, end - 1));
  const label = document.createElement('span');
  const detail = document.createElement('small');
  if (type === 'pair') {
    label.textContent = english ? names[body] + ' near ' + names[other] : names[body] + ' · ' + names[other] + ' 근접';
    detail.textContent = separation.toFixed(1) + '°';
  } else {
    label.textContent = type === 'planet' ? names[body] : names[type];
    detail.textContent = directions[Math.round(azimuth / 45) % 8];
    if (type === 'planet') detail.textContent += ' · ' + Math.round(altitude) + '°';
  }
  item.append(when, label, detail);
  return item;
}

let midnight;
let request = 0;
async function render() {
  clearTimeout(midnight);
  const site = sites.value;
  locationButton.textContent = site === 'here' ? tr('위치 갱신', 'Refresh location') : locationLabel;
  const [, latitude, longitude, timeZone] = places[site];
  const now = new Date();
  const [start, end] = localDay(now, timeZone);
  date.textContent = now.toLocaleDateString(tr('ko-KR', 'en-US'), {
    timeZone, month: 'short', day: 'numeric', weekday: tr('long', 'short')
  }) + tr(' · 현지 시각', ' · Local time');
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  list.replaceChildren();
  dialog.scrollTop = 0;
  status.textContent = tr('계산 중…', 'Calculating…');
  try {
    // Keep the ephemeris out of the homepage's initial load.
    const { skyEvents } = await import('./sky-events.js');
    if (!dialog.open || site !== sites.value) return;
    const events = skyEvents(start, end, latitude, longitude);
    list.replaceChildren(...events.map(event => eventRow(event, clock, end)));
    list.scrollTop = 0;
    status.textContent = events.length ? '' : tr('오늘 이 지역에 표시할 관측 일정이 없어요.', 'No events to show here today.');
    midnight = setTimeout(render, end - Date.now());
  } catch {
    status.textContent = tr('관측 일정을 불러오지 못했어요. 다시 열어 주세요.', 'Could not load the schedule. Please reopen it.');
  }
}

function cancelLocation() {
  request++;
  locationButton.disabled = false;
}

locationButton.addEventListener('click', () => {
  const id = ++request;
  locationButton.disabled = true;
  status.textContent = tr('위치 확인 중…', 'Finding your location…');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (request !== id) return;
    cancelLocation();
    const name = tr('현재 위치', 'My location');
    // Keep the fix in this page only. No reverse geocoding or persistent storage.
    if (!places.here) sites.add(new Option(name, 'here'));
    places.here = [name, coords.latitude, coords.longitude, Intl.DateTimeFormat().resolvedOptions().timeZone];
    sites.value = 'here';
    render();
  }, () => {
    if (request !== id) return;
    cancelLocation();
    status.textContent = tr('위치를 확인할 수 없어요. 도시를 선택해 주세요.', 'Location unavailable. Please choose a city.');
  }, { timeout: 10000, maximumAge: 300000 });
});

sites.addEventListener('change', () => {
  cancelLocation();
  render();
});
openButton.addEventListener('click', () => {
  dialog.showModal();
  render();
});
dialog.addEventListener('close', () => {
  cancelLocation();
  clearTimeout(midnight);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && dialog.open && !locationButton.disabled) render();
});
locationButton.hidden = !navigator.geolocation;
openButton.hidden = typeof dialog.showModal !== 'function';
