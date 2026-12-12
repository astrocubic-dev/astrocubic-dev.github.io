// The telescope grid and the observer share the same drawing coordinates.
// Everything follows scroll position so a reverse scroll retraces the observation.
export function createObservation(scene) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 960;
  const pen = sheet.getContext('2d');
  if (!pen) return () => {};

  const ink = '#ecf7ff', blue = '#90c5ff', active = '#72f4ff';
  const guide = '#75abe1', paper = '#0d3266';
  pen.setTransform(3,0,0,3,0,0);
  pen.lineCap = pen.lineJoin = 'round';

  function line(d, color=ink, width=1.8, fill) {
    const path = new Path2D(d);
    if (fill) {
      pen.fillStyle = fill;
      pen.fill(path);
    }
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke(path);
  }

  function dot(x,y,r,color) {
    pen.beginPath();
    pen.arc(x,y,r,0,2*Math.PI);
    pen.fillStyle = color;
    pen.fill();
  }

  function galaxy(x,y,size) {
    pen.save();
    pen.translate(x,y);
    pen.scale(size,size);
    pen.rotate(-.45);
    for (let arm=0; arm<2; arm++) {
      line('M-5 0 C-6 -10 17 -11 20 -1 S3 20 -18 13',ink,2.1);
      line('M-12 -14 C8 -24 33 -14 28 2 Q26 9 19 13',blue,1.4);
      pen.rotate(Math.PI);
    }
    dot(0,0,3.8,ink);
    pen.restore();
  }

  function brackets(x,y,r,arm,opacity) {
    pen.save();
    pen.translate(x,y);
    pen.globalAlpha = opacity;
    for (let corner=0; corner<4; corner++) {
      line(`M${r-arm} ${r} h${arm} v-${arm}`,active,1.6);
      pen.rotate(Math.PI/2);
    }
    pen.restore();
  }

  // Schematic positions on a curved grid, not real sites or live status.
  // Each telescope joins a parallel midway between two meridians. Keeping the
  // vertical links between instruments makes the full mesh visible on a phone.
  const point = (row,col) => {
    const x = 160 + (col-3)*(36 + 1.7*row);
    const y = row < 0 ? 64 + (x-160)**2/540
      : 94 + 25*row + 1.4*row**2 + (col-3)**2*(3.35-.24*row);
    return {x,y,hop:4-row+Math.abs(col-3)};
  };
  const network = Array.from({length:5}, (_,row) =>
    Array.from({length:7}, (_,col) => ({
      ...point(row,col), size: .72 + row*.065, row, col
    }))
  );
  const target = {x:160,y:35};
  const origin = {x:160,y:244};
  // Two observers share one target. Their individual frames meet at the laptop.
  const routes = [-1,1].map(side => {
    const end = network[0][3+2*side];
    end.participating = true;
    const near = 3+.5*side, far = 3+1.5*side;
    return [origin,network[4][3],point(4,near),point(3,near),point(2,near),
      network[2][3+side],point(2,far),point(1,far),point(0,far),end];
  });
  const edges = [];
  const cell = ({row,col}) => [
    point(row-1,col-.5),point(row-1,col),point(row-1,col+.5),
    point(row,col+.5),point(row,col),point(row,col-.5)
  ];
  for (const row of network) {
    for (const site of row) {
      const [nw,n,ne,se,s,sw] = cell(site);
      edges.push([sw,s],[s,se],[ne,se]);
      if (site.col===0) edges.push([nw,sw]);
      if (site.row===0) edges.push([nw,n],[n,ne]);
      site.tile = new Path2D();
      for (const p of [nw,n,ne,se,s,sw]) site.tile.lineTo(p.x,p.y);
      site.tile.closePath();
    }
  }

  function telescope(site,aim,pulse) {
    const {x,y,col} = site;
    const tracking = site.participating;
    const size = tracking ? 1.02 : site.size;
    const color = tracking ? active : ink;
    pen.save();
    pen.translate(x,y);
    pen.scale(col>3 ? -size : size,size);
    pen.translate(0,-3);
    line('M-6 -2 L0 -12 L6 -2 M0 -12 V-3',color,1.55);
    pen.translate(0,-12);
    const bearing = Math.atan2(y-15*size-target.y,Math.abs(x-target.x));
    pen.rotate(tracking ? -.47 + (.47-bearing)*aim : -.55);
    line('M-7 0 H-3 M-4 -1.8 L10 -3.2 V3.2 L-4 1.8 Z M10 -4 H12 V4 H10 Z',color,1.6,paper);
    if (tracking) {
      pen.setLineDash([3,4]);
      line('M17 0 H53',active,1.2);
    }
    pen.restore();
    dot(x,y,tracking ? 4 : 2.2,tracking ? active : blue);
    if (pulse>0) {
      pen.globalAlpha = pulse;
      dot(x,y,3.4,active);
      pen.globalAlpha = 1;
    }
  }

  function link(a,b,color,width) {
    pen.beginPath();
    pen.moveTo(a.x,a.y);
    pen.lineTo(b.x,b.y);
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke();
  }

  let previous;
  function draw(progress) {
    if (progress === previous) return;
    previous = progress;
    const phase = (start,end) => {
      const t = Math.max(0,Math.min(1,(progress-start)/(end-start)));
      return t*t*(3-2*t);
    };
    const aim = phase(.34,.58), exposure = phase(.78,.98);
    pen.clearRect(0,0,320,320);
    line('M10 15 H20 M15 10 V20 M300 15 H310 M305 10 V20 M10 305 H20 M15 300 V310 M300 305 H310 M305 300 V310',blue,1);
    for (const [x,y] of [[58,23],[116,43],[207,15],[240,41],[282,65],[34,84],[113,18],[296,35]]) {
      dot(x,y,1.25,blue);
    }
    galaxy(target.x,target.y,.84);
    brackets(target.x,target.y,25-4*aim,7,.5+.5*aim);
    line('M38 57 A7 7 0 1 1 41 44 A11 11 0 0 1 62 45 A6 6 0 1 1 64 57 Z',blue,1.5);
    for (let i=0;i<3;i++) {
      const drop = (i*.5+progress*3)%1;
      line(`M${44+8*i-2*drop} ${61+6*drop} l-3 6`,blue,1.6);
    }

    // Query the grid from the bottom centre, then bring both exposures back.
    const wave = -1+10*phase(0,.5);
    const pulse = hop => Math.max(0,1-Math.abs(hop-wave));
    pen.fillStyle = active;
    for (const row of network) {
      for (const site of row) {
        pen.globalAlpha = site.participating ? .16+.08*aim : .2*pulse(site.hop);
        if (pen.globalAlpha>0) pen.fill(site.tile);
      }
    }
    pen.globalAlpha = 1;
    for (const [a,b] of edges) {
      const lit = pulse((a.hop+b.hop)/2);
      link(a,b,guide,1.05);
      if (lit>0) {
        pen.globalAlpha = lit;
        link(a,b,active,1.8);
        pen.globalAlpha = 1;
      }
    }
    link({x:160,y:252},origin,active,2.5);
    for (const route of routes) {
      for (let i=1;i<route.length;i++) link(route[i-1],route[i],active,2.5);
    }
    for (const row of network) {
      for (const site of row) telescope(site,aim,pulse(site.hop));
    }
    for (const route of routes) {
      const position = (route.length-1)*(phase(0,.47)-phase(.59,.93));
      const step = Math.min(Math.floor(position),route.length-2);
      const a = route[step], b = route[step+1];
      const x = a.x + (b.x-a.x)*(position-step);
      const y = a.y + (b.y-a.y)*(position-step);
      dot(x,y,5.4,paper);
      dot(x,y,3.8,active);
    }

    // Observer's screen and two line samples, labelled by the localized HTML.
    line('M123 294 V256 Q123 252 127 252 H193 Q197 252 197 256 V294 M123 294 H197 L205 300 Q205 303 201 303 H119 Q115 303 115 300 Z',ink,1.8,paper);
    line('M129 258 H191 V289 H129 Z M152 298 H168',blue,1.1);
    pen.globalAlpha = .12+.88*exposure;
    galaxy(160,273,.58);
    pen.globalAlpha = 1;
    brackets(160,273,12,4,1-exposure);
    line('M48 269 H80',blue,1.3);
    dot(64,269,2.5,blue);
    line('M240 269 H272',active,2.5);
    dot(256,269,3.8,active);
  }
  draw(1);
  scene.querySelector('img').replaceWith(sheet);
  return draw;
}
