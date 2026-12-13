const assert=require('node:assert/strict');
require('../ascii-drop/orbit.js');
const day='2026-12-13';
const run=()=>new OrbitRun(day);
const a=run(),b=run();
assert.notDeepEqual(a.grid,new OrbitRun('2026-12-14').grid);
for(let i=0;i<70&&!a.done;i++){
  const t=i*370;
  for(const key of ['L','U','R','H','B']){
    a.advance(t,key);
    for(let j=b.time;j<t;j+=33)b.advance(j);
    b.advance(t,key);
  }
}
assert.deepEqual(a,b);
const timer=run();
timer.advance(89999);
assert(!timer.done);
timer.risk=123;
timer.advance(90000);
assert(timer.done);
assert.equal(timer.score,123);
assert.equal(timer.history()[90],123);
const miss=run();
miss.risk=500;miss.chain=3;
miss.marks=[{x:0,y:10,life:1}];
miss.advance(300,'H');
assert.equal(miss.risk,250);
assert.equal(miss.chain,0);
miss.advance(301,'B');
assert.equal(miss.score,250);
miss.risk=200;
miss.end(false);
assert.equal(miss.score,250);
const star=run();
star.grid.forEach(row=>row.fill(null));
const bottom=star.shape.reduce((a,b)=>a.y>b.y?a:b);
star.marks=[{x:star.x+bottom.x,y:21,life:3,star:true}];
star.chain=10;star.time=81000;star.gravity=81700;
star.advance(81000,'H');
assert.equal(star.risk,9000);
assert.equal(star.chain,10);
console.log('Orbit replay, day, clock, banking, misses, cap, star and overdrive passed');
