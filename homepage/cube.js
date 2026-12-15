import { createObservation } from './earth-eyes.js';

(() => {
  const section = document.querySelector('.cube-journey');
  const track = section.querySelector('.journey-track');
  const stage = track.querySelector('.journey-stage');
  const view = stage.querySelector('.cube-view');
  const cube = stage.querySelector('.cube-object');
  const assetRoot = new URL("assets/", import.meta.url);

  const controls = stage.querySelector('.journey-controls');
  const picks = [...controls.querySelectorAll('[data-go]')];
  const steps = [...controls.querySelectorAll('[data-step]')];
  const summaries = stage.querySelectorAll('[data-summary]');
  const moon = stage.querySelector('.today-moon');
  const summaryPanel = stage.querySelector('.journey-summary');
  const staticIntro = section.querySelector('.journey-fallback article:first-of-type > div');
  const scene = section.querySelector('.eyes-scene');
  const staticScene = scene.parentElement;
  const telescopeFace = cube.querySelector('.face-eyes');
  const textPanels = [...stage.querySelectorAll('[data-copy]')];
  const faces = [...cube.querySelectorAll('[data-face]')].map(node => ({
    node,
    canvas:node.querySelector('.cube-visual canvas'),
    sheets:new Map(),
    desired:-1,
    frame:-1
  }));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const shortScreen = matchMedia('(max-height: 540px)');
  const poses = [[0,0],[0,-90],[0,-180],[0,-270],[-90,-360],[90,-360]];
  const clamp = (value,min=0,max=1) => Math.min(max,Math.max(min,value));
  const ease = t => t*t*(3-2*t);
  const turnEnd = .36;
  let optical; let active = 0;
  let scheduled = false;
  let enabled = false;
  let drag;
  const chapterPosition = index => index===0 ? 0 : index+turnEnd;

  // Ink each face once. Its drawing stays attached to the same plane as the app.
  function inkFace({node}, index) {
    const paper = document.createElement('canvas');
    paper.className = 'cube-ink';
    paper.width = paper.height = 1020;
    const pen = paper.getContext('2d');
    if (!pen) return;
    pen.setTransform(3,0,0,3,30,30);
    pen.lineCap = pen.lineJoin = 'round';
    const ink = getComputedStyle(node).getPropertyValue('--face-tone');
    // Closed brush silhouettes give each edge a slightly different pressure.
    const edges = [
      'M-2 2 Q-4 -1 2 -1 C68 -3 118 1 173 0 S267 -2 320 0 Q324 1 321 2 C251 1 206 3 152 3 S52 1 -2 2Z',
      'M-3 1 Q-4 3 0 3 C52 2 90 4 151 2 S281 3 320 2 Q323 1 320 0 C269 -2 209 0 153 -1 S40 0 -3 1Z',
      'M-1 0 C54 -2 116 2 181 0 S260 1 319 -1 Q325 -1 322 2 C258 4 229 2 179 3 S50 1 -1 3 Q-4 2 -1 0Z',
      'M-3 1 Q-4 -1 1 -1 C79 1 97 -2 160 0 S263 -2 321 1 Q324 2 320 3 C251 1 221 5 157 3 S59 4 -3 1Z'
    ];
    pen.save();
    pen.fillStyle = ink;
    for (let side=0; side<4; side++) {
      pen.fill(new Path2D(edges[(side+index)%4]));
      pen.translate(320,0);
      pen.rotate(Math.PI/2);
    }
    pen.restore();
    pen.strokeStyle = ink;
    pen.lineWidth = 1.05;
    pen.stroke(new Path2D('M9 5 Q27 3 64 5 M315 258 Q317 285 314 304'));
    node.append(paper);
  }
  faces.forEach(inkFace);

  const drawObservatories = createObservation(scene);

  function loadSheet(face, index) {
    if (face.sheets.has(index)) return face.sheets.get(index);
    const identifier = face.node.dataset.frames;
    const image = new Image();
    const ready = new Promise(resolve => {
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = new URL(`${identifier}/${identifier}-${String(index).padStart(2,'0')}.webp`, assetRoot).href;
    });
    face.sheets.set(index,ready);
    return ready;
  }

  async function drawFrame(face, progress) {
    const {count,cropX,cropY} = face.node.dataset;
    const frame = Math.round(progress * (Number(count)-1));
    if (face.desired === frame) return;
    face.desired = frame;
    const page = Math.floor(frame/6);
    const image = await loadSheet(face,page);
    if (!image || !enabled || face.desired !== frame) return;
    const slot = frame%6;
    const x = (slot%3)*360+Number(cropX);
    const y = Math.floor(slot/3)*782+Number(cropY);
    const {width,height} = face.canvas;
    face.canvas.getContext('2d').drawImage(image,x,y,width,height,0,0,width,height);
    face.canvas.classList.add('drawn-frame');
    face.frame = frame; if (optical) schedule();
    face.node.dataset.renderedFrame = frame;
    for (const nearby of face.sheets.keys()) {
      if (Math.abs(nearby-page)>1) face.sheets.delete(nearby);
    }
    if (page > 0) loadSheet(face,page-1);
    if ((page+1)*6 < Number(count)) loadSheet(face,page+1);
  }

  function metrics() {
    const pinned = parseFloat(getComputedStyle(stage).top);
    return {
      start:scrollY+track.getBoundingClientRect().top-pinned,
      chapter:(track.offsetHeight-stage.offsetHeight)/faces.length
    };
  }

  function select(index) {
    active = index;
    stage.dataset.activeFace = faces[index].node.dataset.face;
    textPanels.forEach((panel,i) => { panel.hidden = i!==index; });
    summaries.forEach(summary => {
      summary.classList.toggle('selected', summary.dataset.summary === stage.dataset.activeFace);
    });
    picks.forEach((pick,i) => pick.setAttribute('aria-pressed',String(i===index)));
    steps[0].disabled = index===0;
    steps[1].disabled = index===faces.length-1;
  }

  function render() {
    scheduled = false;
    if (!enabled) return;
    const bounds = track.getBoundingClientRect();
    if (bounds.bottom < -30 || bounds.top > innerHeight+120) return;
    const {start,chapter} = metrics();
    if (chapter<=0) return;
    const position = clamp(drag?.position ?? (scrollY-start)/chapter,0,faces.length);
    const index = Math.min(Math.floor(position),faces.length-1);
    const part = position-index;
    const turn = index === 0 ? 1 : ease(clamp(part/turnEnd));
    const [x0,y0] = poses[Math.max(0,index-1)];
    const [x1,y1] = poses[index];
    const inTurn = Math.sin(Math.PI*turn);
    const scale = 1.18-inTurn*.27;
    const x = x0+(x1-x0)*turn;
    const y = y0+(y1-y0)*turn;
    cube.style.transform = `translateZ(calc(var(--side) / -2)) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)}) rotateX(${(-6*inTurn).toFixed(2)}deg) rotateY(${(-8*inTurn).toFixed(2)}deg) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg) rotateZ(${(2*inTurn).toFixed(2)}deg)`;
    const nextActive = index>0 && part<turnEnd/2 ? index-1 : index;
    if (nextActive!==active || !stage.dataset.activeFace) select(nextActive);
    const progress = index===0 ? 0 : clamp((part-turnEnd)/(1-turnEnd));
    const face = faces[index];
    if (face.canvas) drawFrame(face,progress);
    if (index===4) face.node.style.setProperty('--editor-y',`${42+progress*39}%`);
    if (face.node===telescopeFace) drawObservatories(progress);
    else if (index===4 && optical) drawObservatories(0);
    if (faces[index+1]?.canvas) loadSheet(faces[index+1],0);
    optical?.(x,y,inTurn,scale,index,progress,clamp(1+(scrollY-start)/(innerHeight*.65)),active);
  }

  function schedule() {
    if (!enabled || scheduled) return;
    scheduled = true;
    requestAnimationFrame(render);
  }

  function goTo(position) {
    if (!enabled) return;
    const index = clamp(position,0,faces.length-1);
    const {start,chapter} = metrics();
    scrollTo({top:Math.max(0,start+chapter*chapterPosition(index)),behavior:'smooth'});
  }

  view.addEventListener('pointerdown', event => {
    if (!enabled || drag || !event.isPrimary || event.button!==0) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,origin:active};
    view.setPointerCapture(event.pointerId);
  });

  view.addEventListener('pointermove', event => {
    if (event.pointerId!==drag?.id) return;
    const dx = event.clientX-drag.x;
    const dy = event.clientY-drag.y;
    if (drag.position===undefined && (Math.abs(dx)<8 || Math.abs(dx)<=Math.abs(dy))) return;
    const next = clamp(drag.origin-Math.sign(dx),0,faces.length-1);
    const fraction = clamp(Math.abs(dx)/(view.offsetWidth*.55));
    const origin = chapterPosition(drag.origin);
    const turnStart = Math.max(next,drag.origin);
    drag.position = next===drag.origin ? origin :
      dx<0 ? turnStart+fraction*turnEnd : turnStart+(1-fraction)*turnEnd;
    drag.target = fraction>=.5 ? next : drag.origin;
    view.classList.add('is-dragging');
    schedule();
  });

  function finishDrag(event) {
    if (event.pointerId!==drag?.id) return;
    const {origin,target,position} = drag;
    drag = undefined;
    view.classList.remove('is-dragging');
    if (position===undefined) return;
    const {start,chapter} = metrics();
    scrollTo({top:Math.max(0,start+chapter*position),behavior:'instant'});
    goTo(event.type==='pointerup' ? target : origin);
    schedule();
  }

  view.addEventListener('pointerup',finishDrag);
  view.addEventListener('pointercancel',finishDrag);
  view.addEventListener('lostpointercapture',finishDrag);
  view.addEventListener('dragstart',event => event.preventDefault());

  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-go')) goTo(Number(button.dataset.go));
    if (button.hasAttribute('data-step')) goTo(active+Number(button.dataset.step));
  });
  controls.addEventListener('keydown', event => {
    if (event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
    event.preventDefault();
    const next = clamp(active+(event.key==='ArrowLeft'?-1:1),0,faces.length-1);
    picks[next].focus({preventScroll:true});
    goTo(next);
  });

  function localizeControls() {
    const english = document.documentElement.lang === 'en';
    controls.setAttribute('aria-label',english?'Choose a cube face':'큐브 면 선택');
    steps[0].setAttribute('aria-label',english?'Previous face':'이전 면');
    steps[1].setAttribute('aria-label',english?'Next face':'다음 면');
    section.setAttribute('aria-label',english?'Explore AstroCubic':'AstroCubic 탐색');
  }
  new MutationObserver(localizeControls).observe(document.documentElement,{attributeFilter:['lang']});

  function syncPreference() {
    enabled = !motion.matches && !shortScreen.matches && CSS.supports('transform-style','preserve-3d');
    document.documentElement.classList.toggle('cube-ready',enabled);
    stage.hidden = !enabled;
    const moonParent = enabled ? summaryPanel : staticIntro;
    if (moon.parentElement !== moonParent) moonParent.append(moon);
    const sceneParent = enabled ? telescopeFace : staticScene;
    if (scene.parentElement !== sceneParent) sceneParent.prepend(scene);
    drawObservatories(enabled ? 0 : 1);
    schedule();
  }

  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  motion.addEventListener('change',syncPreference);
  shortScreen.addEventListener('change',syncPreference);
  localizeControls();
  syncPreference();
  import("./optic.js").then(({create})=>{ optical=create(view,faces,schedule); schedule(); }).catch(console.warn);
})();
