(()=>{
document.documentElement.classList.add("menus");
const get=s=>document.querySelector(s),menu=get('.menu'),head=get('.site-header');
function toggle(open){
 head.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',open);
 if(open)get('.nav a').focus();else menu.focus({preventScroll:true});
}
menu.onclick=()=>toggle(!head.classList.contains('open'));
get('.nav').onclick=()=>{if(head.classList.contains('open'))toggle(false)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('open'))toggle(false)});
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const lens=get('.lens'),stars=get('.stars'),stage=get('.journey-stage'),hero=get('.opening'),layer=get('.optics'),title=get('.headline'),cap=get('.credit');
function reflections(){
 const canvas=get('.lens canvas');
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false});
 if(!gl)return ()=>{};
 canvas.width=canvas.height=600;
 const prog=gl.createProgram();
 function shader(type,src){
  const obj=gl.createShader(type);gl.shaderSource(obj,src);gl.compileShader(obj);gl.attachShader(prog,obj);
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 pos;varying vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,0.,1.);}');
 shader(gl.FRAGMENT_SHADER,`precision mediump float;
 varying vec2 uv;uniform float phase;
 void main(){
 float r=length(uv);
 float arc=1.-smoothstep(.0,.06,abs(r-.708));
 float a=dot(uv,vec2(cos(phase*4.+1.),sin(phase*4.+1.)));
 float gleam=exp(-24.*abs(uv.x+.44*uv.y+.59-1.65*phase));
 gl_FragColor=vec4(.55,.82,1.,.28*arc*smoothstep(.41,.72,a)+.08*gleam*(1.-smoothstep(.4,.74,r)));
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return ()=>{};
 gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const i=gl.getAttribLocation(prog,'pos');gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,2,gl.FLOAT,false,0,0);
 gl.viewport(0,0,600,600);
 const time=gl.getUniformLocation(prog,'phase');
 return t=>{gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLES,0,3)};
}
const paint=reduced.matches||navigator.hardwareConcurrency<4?()=>{}:reflections();
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
let scheduled=false;
function update(){
 scheduled=false;
 const active=!reduced.matches&&!stage.hidden;
 document.documentElement.classList.toggle('optical',active);
 if(!active){for(const el of [stage,layer,lens,stars,title,cap])el.removeAttribute('style');return}
 const end=hero.offsetHeight-parseFloat(getComputedStyle(stage).top);
 const t=Math.max(0,Math.min(1,scrollY/end));
 hero.style.visibility=t===1?'hidden':'visible';
 const rise=Math.max(0,end-scrollY);
 stage.style.translate=rise?('0 '+(-rise)+'px'):'';
 stage.style.visibility=t<.52?'hidden':'';
 stage.style.pointerEvents=t<.76?'none':'';
 stage.style.opacity=ease((t-.52)/.41);
 stage.style.scale=.68+.32*ease((t-.5)/.5);
 if(t===1)return;
 title.style.opacity=cap.style.opacity=1-ease(t/.26);
 title.style.transform='translateY('+(-t*330)+'px)';
 title.style.visibility=t>.27?'hidden':'';
 layer.style.opacity=1-ease((t-.62)/.38);
 layer.style.setProperty("--shade",1-ease(t/.46));
 lens.style.transform='scale('+(1+3.6*t*t)+')';
 stars.style.transform='scale('+(1+1.85*t)+')';
 stars.style.opacity=.93+.07*ease(t/.47);
 paint(t);
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
new MutationObserver(schedule).observe(stage,{attributes:true,attributeFilter:['hidden']});
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',()=>{if(innerWidth>760&&head.classList.contains('open'))toggle(false);schedule()});
reduced.addEventListener('change',()=>location.reload());
update();
})();
