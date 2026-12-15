(() => {
  const photos = [
    ['M45', '플레이아데스 성단', 'Pleiades'],
    ['M42', '오리온 대성운', 'Orion Nebula'],
    ['M51', '소용돌이은하', 'Whirlpool Galaxy'],
    ['M3', '사냥개자리 구상성단', 'Globular Cluster'],
    ['B33', '말머리성운', 'Horsehead Nebula'],
    ['M1', '게성운', 'Crab Nebula'],
    ['M27', '아령성운', 'Dumbbell Nebula'],
    ['NGC 2237', '장미성운', 'Rosette Nebula'],
    ['NGC 6888', '초승달성운', 'Crescent Nebula'],
    ['NGC 6960', '서쪽 베일성운', 'Western Veil']
  ];
  const ids = photos.map(([id]) => id);
  const key = 'astro.skyPhoto.v1';
  let history = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) history = [...new Set(saved.filter(id => ids.includes(id)))];
  } catch { /* Private browsing can disable storage. */ }
  const last = history.at(-1);
  if (history.length === photos.length) history = [];
  const pool = photos.filter(([id]) => !history.includes(id) && id !== last);
  const [id, ko, en] = pool[Math.floor(Math.random() * pool.length)];
  const root = document.documentElement;
  const file = id.toLowerCase().replace(' ', '');
  const photo = new Image();
  photo.fetchPriority = 'high';
  let failed = false;
  let restoreCredit;
  photo.onerror = () => {
    failed = true;
    root.style.removeProperty('--sky-photo');
    restoreCredit?.();
  };
  photo.src = '/homepage/assets/sky-photos/' + file + '.webp';
  root.style.setProperty('--sky-photo', 'url("' + photo.src + '")');
  document.addEventListener('DOMContentLoaded', () => {
    if (failed) return;
    const credit = document.querySelector('.credit span');
    const original = credit.textContent;
    restoreCredit = () => { credit.textContent = original; };
    credit.textContent = id + '　/　' + (root.lang === 'ko' ? ko : en);
    try { localStorage.setItem(key, JSON.stringify([...history, id])); } catch {}
  });
})();
