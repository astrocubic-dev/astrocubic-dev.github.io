// Shared by the game and the replay verifier. Times are integer milliseconds.
globalThis.OrbitRun = class OrbitRun {
  constructor(day) {
    this.seed = Number(day.replaceAll('-', '')) || 1;
    this.grid = Array.from({length:22},()=>Array(10).fill(null));
    this.bag = [];
    this.marks = [];
    this.trace = Array(91).fill(0);
    this.score = this.risk = this.chain = this.lines = this.time = this.turn = 0;
    this.lastDrop = -100;
    for (let y=21;y>=20;y--) {
      for(let x=0;x<10;x++) if(this.random()<.45) this.grid[y][x]='garbage';
      this.grid[y][Math.floor(this.random()*10)]=null;
    }
    this.next=this.draw();
    this.spawn();
  }
  random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  draw() {
    if(!this.bag.length){
      this.bag=[...'IJLOSTZ'];
      for(let i=6;i;i--){
        const j=Math.floor(this.random()*(i+1));
        [this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];
      }
    }
    return this.bag.pop();
  }
  spawn(){
    const type=this.next;
    const rows={I:['....','XXXX'],J:['X..','XXX'],L:['..X','XXX'],O:['XX','XX'],S:['.XX','XX.'],T:['.X.','XXX'],Z:['XX.','.XX']}[type];
    this.size=rows[0].length;
    this.shape=rows.flatMap((s,y)=>[...s].flatMap((c,x)=>c==='X'?[{x,y,type}]:[]));
    this.x=Math.floor((10-this.size)/2);
    this.y=1;
    this.next=this.draw();
    this.gravity=this.time+Math.max(280,810-70*Math.floor(this.time/15000));
    if(!this.fits(this.x,0)||!this.fits(this.x,1)) this.end(false);
  }
  fits(x,y,s=this.shape){
    return s.every(c=>this.grid[y+c.y]?.[x+c.x]===null);
  }
  bank(){
    this.score+=this.risk;
    this.risk=this.chain=0;
  }
  end(timeout){
    if(timeout) this.bank();
    this.risk=0;
    this.done=true;
    this.trace.fill(this.score,Math.ceil(this.time/1000));
  }
  advance(t,key=''){
    if(this.done)return;
    while(this.gravity<=t && this.gravity<90000){
      this.time=this.gravity;
      if(this.fits(this.x,this.y+1)){
        this.y++;
        this.gravity+=Math.max(280,810-70*Math.floor(this.time/15000));
      } else this.lock();
      if(this.done)return;
    }
    this.time=Math.min(t,90000);
    if(t>=90000)return this.end(true);
    if(key==='B')this.bank();
    if(key==='L'||key==='R'){
      const x=this.x+(key==='L'?-1:1);
      if(this.fits(x,this.y))this.x=x;
    }
    if(key==='U'){
      const s=this.shape.map(c=>({...c,x:this.size-1-c.y,y:c.x}));
      for(const d of [0,-1,1,-2,2])if(this.fits(this.x+d,this.y,s)){
        this.shape=s;this.x+=d;break;
      }
    }
    if(key==='D'){
      if(this.fits(this.x,this.y+1))this.y++;
      else this.lock();
    }
    if(key==='H' && t-this.lastDrop>=100){
      this.lastDrop=t;
      while(this.fits(this.x,this.y+1))this.y++;
      this.lock();
    }
    if(key)this.trace[Math.ceil(t/1000)]=this.score;
  }
  lock(){
    const g=this.grid, landed=this.shape.map(c=>[this.x+c.x,this.y+c.y]);
    const hits=this.marks.filter(m=>landed.some(([x,y])=>x===m.x&&y===m.y));
    for(const [x,y] of landed)g[y][x]=this.shape[0].type;
    this.hit=hits.length;
    const multiplier=this.time>=80000?2:1;
    if(hits.length){
      this.chain=Math.min(10,this.chain+1);
      for(const m of hits){
        this.risk+=150*this.chain*multiplier*(m.star?3:1);
        for(let y=Math.max(0,m.y-1);y<=Math.min(21,m.y+1);y++)
          for(let x=Math.max(0,m.x-1);x<=Math.min(9,m.x+1);x++)
            if(m.star||x===m.x||y===m.y)g[y][x]=null;
      }
      for(let x=0;x<10;x++){
        const stack=g.map(row=>row[x]).filter(Boolean);
        for(let y=21;y>=0;y--)g[y][x]=stack.pop()||null;
      }
    } else if(this.marks.length){
      this.risk=Math.floor(this.risk/2);
      this.chain=0;
    }
    const surface=x=>{const i=g.findIndex(row=>row[x]);return (i<0?22:i)-1;};
    const pending=this.marks.filter(m=>!hits.includes(m));
    for(const m of pending)if(--m.life===0){
      const y=surface(m.x);
      if(y<2)return this.end(false);
      g[y][m.x]='garbage';
    }
    this.grid=g.filter(row=>!row.every(Boolean));
    const n=22-this.grid.length;
    this.lines+=n;
    this.score+=100*n*n*multiplier;
    while(this.grid.length<22)this.grid.unshift(Array(10).fill(null));
    this.turn++;
    const shift=this.time>=30000?1:0;
    this.marks=[];
    const add=(x,life,star)=>{
      const top=this.grid.findIndex(row=>row[x]);
      const y=(top<0?22:top)-1;
      if(y>=2&&!this.marks.some(m=>m.x===x))this.marks.push({x,y,life,star});
    };
    const cols=[...new Set(landed.map(([x])=>(9-x+shift)%10))];
    add(cols[this.turn%cols.length],3,this.turn%(this.time>=60000?3:6)===0);
    if(this.time>=60000)add((cols[this.turn%cols.length]+5)%10,3,false);
    for(const m of pending)if(m.life)add((m.x+shift)%10,m.life,m.star);
    this.trace[Math.ceil(this.time/1000)]=this.score;
    this.spawn();
  }
  history(){
    return this.trace.map((v,i,a)=>v|| (a[i]=a[i-1]||0));
  }
};
