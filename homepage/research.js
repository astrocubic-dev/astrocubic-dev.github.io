// Illustrations only. The text of every topic is present before enhancement.
const section = document.querySelector('#research');
const topics = section.querySelector('.research-topics');
const panels = Array.from(topics.children);
const sheet = document.createElement('canvas');
sheet.width = 960;
sheet.height = 480;
sheet.setAttribute('aria-hidden', 'true');
const pen = sheet.getContext('2d');
const ink = '#ecf7ff', blue = '#90c5ff', cyan = '#72f4ff', paper = '#0d3266';
const turn = Math.PI * 2;

function stroke(color, width, points) {
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke();
}

function dot(x, y, radius, color) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, turn);
  pen.fillStyle = color;
  pen.fill();
}

function frame(x, y, size) {
  for (const dx of [-size, size]) {
    for (const dy of [-size, size]) {
      stroke(blue, 1.5, [[x + dx, y + dy * .77], [x + dx, y + dy], [x + dx * .77, y + dy]]);
    }
  }
}

function galaxy(x, y, stacked) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(-.38);
  pen.scale(1, .64);
  for (let arm = 0; arm < 2; arm++) {
    const points = [];
    for (let i = 0; i < 96; i++) {
      const a = i * .09 - 2.1;
      const r = 2.65 * Math.exp(i * .029);
      points.push([r * Math.cos(a), r * Math.sin(a)]);
      if (stacked && i > 50 && i % 3 === 0) {
        dot((r + 5) * Math.cos(a), (r + 5) * Math.sin(a), .9, blue);
      }
    }
    stroke(stacked ? cyan : '#90c5ff66', 2.1, points);
    stroke(ink, 2.1, points.slice(0, 70));
    pen.rotate(Math.PI);
  }
  dot(0, 0, 5, ink);
  pen.restore();
}

function imaging() {
  // Same image scale on both sides. Stacking reveals the fainter outer arms.
  for (const offset of [-12, 0, 12]) {
    pen.fillStyle = paper;
    pen.fillRect(26 + offset, 33 + offset, 94, 94);
    pen.strokeStyle = offset === 12 ? ink : blue;
    pen.lineWidth = 1.6;
    pen.strokeRect(26 + offset, 33 + offset, 94, 94);
  }
  galaxy(85, 92, false);
  stroke(cyan, 2, [[146, 80], [181, 80]]);
  stroke(cyan, 2, [[174, 73], [181, 80], [174, 87]]);
  frame(246, 80, 53);
  galaxy(246, 80, true);
  for (const [dx, dy] of [[-32,-26], [30,-35], [36,29], [-12,36], [12,-30]]) {
    dot(85 + dx, 92 + dy, 1.3, blue);
    dot(246 + dx, 80 + dy, 1.3, blue);
  }
}

function tracking() {
  // Two lines of sight from different observatories.
  pen.beginPath();
  pen.arc(160, 338, 228, -2.21, -.93);
  pen.lineWidth = 1.5;
  pen.strokeStyle = blue;
  pen.stroke();
  pen.setLineDash([4, 5]);
  pen.beginPath();
  pen.moveTo(20, 84);
  pen.quadraticCurveTo(144, -4, 300, 54);
  pen.stroke();
  for (const x of [62, 258]) {
    const direction = x < 160 ? 1 : -1;
    pen.save();
    pen.translate(x, 124);
    pen.setLineDash([4, 4]);
    stroke(cyan, 1.6, [[0, 0], [direction * 78, -75]]);
    pen.setLineDash([]);
    stroke(ink, 1.8, [[-7, 8], [0, -8], [7, 8]]);
    pen.translate(0, -8);
    pen.rotate(-direction * .73);
    pen.fillStyle = paper;
    pen.fillRect(-11, -4, 22, 8);
    pen.strokeStyle = ink;
    pen.strokeRect(-11, -4, 22, 8);
    pen.restore();
  }
  pen.setLineDash([]);
  pen.save();
  pen.translate(160, 31);
  pen.rotate(.32);
  stroke(cyan, 1.8, [[-23, 0], [23, 0]]);
  pen.fillStyle = paper;
  for (const x of [-24, 10]) {
    pen.fillRect(x, -5, 14, 10);
    pen.strokeStyle = cyan;
    pen.strokeRect(x, -5, 14, 10);
    stroke(cyan, 1, [[x + 7, -5], [x + 7, 5]]);
  }
  pen.fillStyle = ink;
  pen.fillRect(-6, -7, 12, 14);
  pen.restore();
  // Clock face between the two sites.
  clock(160, 132);
}

function reentry() {
  // Optical image, radar and atmosphere feed an uncertain time interval.
  for (const y of [32, 80, 128]) {
    stroke(blue, 1.4, [[62, y], [83, y], [111, 80], [134, 80]]);
  }
  frame(36, 32, 13);
  dot(36, 32, 3, cyan);
  for (const radius of [8, 14]) {
    pen.beginPath();
    pen.arc(36, 80, radius, 0, turn);
    pen.strokeStyle = blue;
    pen.lineWidth = 1.4;
    pen.stroke();
  }
  stroke(cyan, 2, [[36, 80], [47, 70]]);
  dot(43, 74, 2.6, cyan);
  for (const y of [121, 129, 137]) {
    pen.beginPath();
    pen.moveTo(21, y);
    pen.bezierCurveTo(30, y - 8, 42, y + 8, 51, y);
    pen.strokeStyle = ink;
    pen.stroke();
  }
  dot(111, 80, 3.5, cyan);
  stroke(ink, 1.7, [[134, 80], [296, 80]]);
  stroke(ink, 1.7, [[290, 74], [296, 80], [290, 86]]);
  pen.fillStyle = '#72f4ff35';
  pen.fillRect(164, 56, 96, 48);
  for (const x of [164, 260]) stroke(cyan, 2, [[x, 56], [x, 104]]);
  for (let x = 140; x <= 284; x += 12) stroke(blue, 1.3, [[x, 80], [x, 85]]);
  clock(212, 32);
}

function clock(x, y) {
  dot(x, y, 13, blue);
  dot(x, y, 11.4, paper);
  stroke(ink, 1.7, [[x, y - 7], [x, y], [x + 6, y + 3]]);
}

if (pen) {
  pen.scale(3, 3);
  pen.lineCap = pen.lineJoin = 'round';
  const diagrams = [imaging, tracking, reentry];
  const list = document.createElement('div');
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-labelledby', 'research-title');
  function select(index) {
    panels.forEach((panel, i) => {
      list.children[i].setAttribute('aria-selected', i === index);
      list.children[i].tabIndex = i === index ? 0 : -1;
      panel.setAttribute('aria-hidden', i !== index);
    });
    pen.clearRect(0, 0, 320, 160);
    diagrams[index]();
  }
  panels.forEach((panel, i) => {
    const heading = panel.querySelector('h3');
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = panel.id + '-tab';
    tab.textContent = heading.textContent;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const n = panels.length;
      const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      list.children[next].focus();
    });
    list.append(tab);
    heading.hidden = true;
    panel.tabIndex = 0;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
  });
  topics.before(list, sheet);
  select(0);
}
