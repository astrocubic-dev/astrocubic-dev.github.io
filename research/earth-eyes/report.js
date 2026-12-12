// Visibility estimates for one simulated 550 km circular orbit, 53° inclination.
// Rows follow the table: single site, seven sites, latitude belt, clusters, grid.
// Each entry gives total minutes/day, simultaneous minutes/day, % of days with access.
const visibility = {
  '10s_el20_sun-6': [[1.3438,0,36], [9.4307,0,50], [30.9956,15.034,51], [16.4326,11.2291,61], [35.1823,3.8025,81]],
  '10s_el15_sun-6': [[2.06,0,45], [14.2434,0,57], [41.7317,23.561,58], [23.5234,16.7351,69], [47.951,9.9508,89]],
  '10s_el30_sun-6': [[0.6337,0,25], [4.5163,0,40], [18.2691,4.3625,42], [9.0103,5.4961,49], [19.0839,0,73]],
  '10s_el20_sun-12': [[0.8505,0,28], [6.3003,0,43], [22.2031,8.839,44], [11.4334,7.5647,54], [23.4405,2.2713,81]]
};

const english = document.documentElement.lang === 'en';
const timeLabel = value => value.toFixed(1) + (english ? ' min' : '분');
const tableRows = document.querySelectorAll('#geometry tr');
const summary = document.querySelectorAll('#insight strong');
const stacked = document.querySelectorAll('#stack b');

function selectCondition(key) {
  const data = visibility[key];
  const [, elevation, sun] = key.match(/el(\d+)_sun(-\d+)/);
  document.getElementById('case-title').textContent = english
    ? `Satellite at least ${elevation}° above the horizon · Sun below ${sun}°`
    : `위성 고도 ${elevation}° 이상　·　태양 고도 ${sun}° 미만`;
  const longest = Math.max(...data.map(row => row[0]));
  tableRows.forEach((row, i) => {
    const [total, overlapping, days] = data[i];
    const bar = row.querySelector('.strip');
    bar.style.width = 100 * total / longest + '%';
    bar.firstElementChild.style.width = 100 * overlapping / total + '%';
    row.cells[2].textContent = timeLabel(total);
    row.cells[3].textContent = timeLabel(overlapping);
    row.cells[4].textContent = days + '%';
  });
  const [, , , clusters, grid] = data;
  document.getElementById('no-access').textContent = (100 - grid[2]) + '%';
  [grid[0], grid[1], clusters[1]].forEach((minutes, index) => {
    summary[index].textContent = timeLabel(minutes);
  });
}

function selectCount(count) {
  stacked[0].textContent = english ? count + ' × 15 min' : count + '대 × 15분';
  stacked[1].textContent = count * 15 + (english ? ' min' : '분');
  stacked[2].textContent = Number(Math.sqrt(count).toFixed(2)) + (english ? '×' : '배');
}

// The initial results and captions also work without JavaScript.
function enableControls(id, update) {
  const group = document.getElementById(id);
  const buttons = group.querySelectorAll('button');
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    update(button.dataset);
  }));
  group.hidden = false;
}

enableControls('conditions', data => selectCondition(data.case));
enableControls('instruments', data => selectCount(Number(data.n)));
