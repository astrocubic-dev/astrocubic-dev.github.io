(() => {
  const sky = document.querySelector('#texture');
  const brush = sky.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const effects = document.querySelector('#effects');
  let sparse = false;
  let slow = 0;
  let previous = 0;
  let painted = 0;
  let stars = [];
  let width, height;
  const palette = ['#677dff','#a292ff','#72ddff','#74ffd6','#fff3cf'];

  function resize() {
    width = sky.clientWidth;
    height = sky.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    sky.width = width * scale;
    sky.height = height * scale;
    brush.setTransform(scale,0,0,scale,0,0);
    let seed = 12345;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    stars = Array.from({length: Math.min(4800,Math.max(1800,width*height/220))}, (_,i) => {
      const r = random() ** 1.35;
      const theta = i%3 * Math.PI*2/3 + 5*r + (random()-.5)*(.6+r);
      return {r, theta, z:random()-.5, x:random(),y:random(), glyph:'..:+*#@'[Math.floor(random()*7)]};
    });
    draw(performance.now());
  }

  function draw(now) {
    const time = motion.matches ? 0 : now/1000;
    const ready = document.body.dataset.mode === 'ready';
    const radius = Math.min(width*.59,height*.52);
    const center = ready ? Math.min(height*.34,330) : height*.48;
    brush.clearRect(0,0,width,height);
    const haze = brush.createRadialGradient(width/2,center,0,width/2,center,radius);
    haze.addColorStop(0,'#46488a');
    haze.addColorStop(.36,'#1b2057');
    haze.addColorStop(1,'#040714');
    brush.fillStyle = haze;
    brush.globalAlpha = ready ? .85 : .36;
    brush.fillRect(0,0,width,height);
    brush.font = '10px monospace';
    for (let i=0;i<stars.length;i+=sparse?2:1) {
      const s=stars[i];
      const a=s.theta+time*.095;
      const x=Math.cos(a)*s.r*radius;
      const y=(Math.sin(a)*s.r*.42+s.z*.13)*radius;
      const dust=i%5===0;
      brush.fillStyle=dust ? '#bedbff' : palette[Math.floor((1-s.r)*4.99)];
      brush.globalAlpha=(ready?1:.42)*(.38+.22*Math.sin(time*1.6+i))*(dust?.65:1);
      Display.dust(brush,s.glyph,dust?s.x*width:width/2+x*.93+y*.36,dust?s.y*height:center+y*.93-x*.36);
    }
    if (!motion.matches) {
      const phase=(time%6)/1.2;
      if (phase<1) {
        brush.globalAlpha=1-phase;
        brush.fillStyle='#c3eeff';
        Display.dust(brush,'..--*',width*phase,height*(.08+phase*.23));
      }
    }
  }
  function tick(now) {
    if (previous && now-previous>28 && now-previous<150 && ++slow>15) sparse=true;
    previous=now;
    if (!motion.matches && now-painted>(sparse?150:65)) {
      draw(now);
      painted=now;
    }
    requestAnimationFrame(tick);
  }
  window.addEventListener('resize',resize);
  motion.addEventListener('change',resize);
  resize();
  requestAnimationFrame(tick);

  function scatter(from,to,count,color) {
    if (motion.matches || !from || !to || effects.childElementCount >= (sparse ? 24 : 96)) return;
    const start=from.getBoundingClientRect();
    const end=to.getBoundingClientRect();
    for (let i=0;i<Math.min(sparse?12:48,count);i++) {
      const mark=document.createElement('i');
      mark.textContent='*+:#'[i%4];
      mark.style.setProperty('--spark',color);
      effects.append(mark);
      const x=start.x+Math.random()*start.width;
      const y=start.y+Math.random()*start.height;
      const dx=end.x+Math.random()*end.width;
      const dy=end.y+Math.random()*end.height;
      const point=(a,b)=>'translate('+a+'px,'+b+'px)';
      const flight=mark.animate([{transform:point(x,y)}, {transform:point((x+dx)/2,(y+dy)/2-60)}, {transform:point(dx,dy),opacity:0}],{duration:480+i*7,easing:'ease-out'});
      flight.onfinish=()=>mark.remove();
    }
  }
  const title=document.querySelector('.ascii-title');
  if (!motion.matches) {
    const letters=Array.from(title.textContent, char=>{
      if (char!=='#') return document.createTextNode(char);
      const span=document.createElement('span');
      span.textContent=char;
      span.style.display='inline-block';
      span.animate([{opacity:0,transform:'translate('+(Math.random()-.5)*180+'px,90px)'},{opacity:1,transform:'none'}],{duration:450+Math.random()*500});
      return span;
    });
    title.replaceChildren(...letters);
  }
  window.arenaFX = {
    jump() {
      if (!motion.matches) sky.animate([{transform:'scale(1)'},{transform:'scale(2.2)',opacity:.2},{transform:'scale(1)'}],530);
    },
    fall(from,to) {
      scatter(from,to,9,'#a6ffec');
      if (to && !motion.matches) to.animate([{boxShadow:'0 0 22px #b3fff5'}, {boxShadow:'none'}],240);
    },
    clear(source,target,rows) {
      if (!motion.matches && source.id !== 'rival-board') source.animate([{filter:'brightness(1.8)'},{filter:'none'}],140);
      for (const row of rows) {
        const first=source.children[Math.max(0,row)*10];
        if (!first) continue;
        const strip=Array.from(source.children).slice(row*10,row*10+10);
        for (const cell of strip) {
          if (!motion.matches && source.id !== 'rival-board') cell.animate([{background:'#d0fdff'},{background:'transparent'}],240);
          scatter(cell,target,rows.length+1,source.id==='board'?'#79ffda':'#ffac78');
        }
      }
    },
    victory() {
      const rival=document.querySelector('#rival-board');
      const status=document.querySelector('#status');
      scatter(rival,status,48,'#afffe1');
      if (!motion.matches) {
        rival.animate([{opacity:1},{opacity:0,transform:'scale(.25)'}],650);
        status.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],800);
      }
    }
  };
})();
