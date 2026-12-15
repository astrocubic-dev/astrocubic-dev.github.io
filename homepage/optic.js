import * as T from './three/three.module.min.js';
import {RoundedBoxGeometry} from './three/RoundedBoxGeometry.js';

const vertexShader = `
varying vec2 st;
varying vec3 N,V;
void main(){
  st=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);
  N=normalMatrix*normal;
  V=-p.xyz;
  gl_Position=projectionMatrix*p;
}`;
const lighting = `
varying vec2 st;
varying vec3 N,V;
uniform vec3 tint;
float beam(float x,float w){return exp(-x*x/(w*w));}
vec3 alloy(vec3 r){
  float h=r.y+.37*r.x;
  return vec3(.055,.078,.11)+vec3(.52,.63,.74)*
    (.42*beam(h-.55,.41)+.93*beam(h-.67,.078)+.52*beam(h+.81,.16)+.33*beam(r.x+.72,.08))
    +.26*tint*beam(h+.32,.25);
}`;
const glass = lighting+`
uniform sampler2D screen;
uniform float turn;
void main(){
  vec3 v=normalize(V),n=normalize(N),r=reflect(-v,n);
  vec2 p=st-.5;
  vec2 q=abs(p)-.453;
  float d=.044-length(max(q,0.))-min(max(q.x,q.y),0.);
  if(d<0.)discard;
  vec2 edge=normalize(max(q+.03,0.)*sign(p)+.00001);
  float h=r.x+.56*r.y;
  float glint=beam(h+.12,.11)+.78*beam(h-.58,.06);
  vec3 metal=alloy(reflect(-v,normalize(n+vec3(edge*.38,0.))));
  float fres=pow(1.-max(0.,dot(n,v)),2.);
  vec2 uv=(st-.5)/.928+.5;
  uv-=p*.036*beam(d-.038,.022)*turn;
  vec3 c=texture2D(screen,uv).rgb;
  c*=smoothstep(.027,.057,d)*.47+.53;
  c+=vec3(.67,.81,1.)*(.22*fres+.085*glint*turn);
  c+=tint*(.14+.18*glint)*beam(d-.038,.011);
  if(d<.036){
    c=vec3(.016,.035,.07)+tint*(.11+.29*glint+.47*beam(d-.015,.003));
    c+=vec3(.68,.83,1.)*(.56*beam(d-.032,.0016)+.3*glint)*(.4+glint);
    if(d<.011)c=metal*(.46+.62*beam(d-.004,.003))+.39*beam(d-.002,.0016);
    if(d>.019 && d<.026){
      float a=max(abs(p.x),abs(p.y))==abs(p.x)?p.y:p.x;
      if(abs(a)<.11 && fract(a*80.+.08)<.16)c+=.33;
    }
  }
  gl_FragColor=vec4(c,1.);
}`;

export function create(view,faces,schedule){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  const el=renderer.domElement;
  el.className='optic';
  el.setAttribute('aria-hidden','true');
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(31.6,1,.1,10);
  camera.position.z=3.05;
  const tint={value:new T.Vector3(.32,.58,1)};
  const body=new T.Mesh(new RoundedBoxGeometry(1,1,1,4,.049),
    new T.ShaderMaterial({vertexShader,uniforms:{tint},fragmentShader:lighting+`
      void main(){gl_FragColor=vec4(alloy(reflect(-normalize(V),normalize(N))),1.);}`}));
  scene.add(body);
  const colors=[[.39,.64,1],[.26,.86,.84],[1,.62,.29],[.46,.92,.7],[.72,.51,1],[.3,.66,1]];
  const turn={value:0};
  const plane=new T.PlaneGeometry(.984,.984);
  const paint=faces.map(({node},i)=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=720;
    const ctx=canvas.getContext('2d');
    const texture=new T.CanvasTexture(canvas);
    texture.generateMipmaps=false;
    texture.minFilter=T.LinearFilter;
    const material=new T.ShaderMaterial({vertexShader,fragmentShader:glass,
      uniforms:{screen:{value:texture},turn,tint:{value:new T.Vector3(...colors[i])}}});
    const panel=new T.Mesh(plane,material);
    if(i<4)panel.rotation.y=i*Math.PI/2;
    else panel.rotation.x=i===4?-Math.PI/2:Math.PI/2;
    panel.translateZ(.501);
    body.add(panel);
    const img=node.querySelector('.cube-visual img'),icon=node.querySelector('.cube-icon');
    let last;
    for(const asset of [img,icon])if(asset)asset.addEventListener('load',()=>{last=null;schedule()});
    return (progress,intro)=>{
      const key=i===0?intro:i===4?progress:i===5?NaN:faces[i].frame;
      if(last===key)return;
      last=key;
      const bg=ctx.createLinearGradient(0,0,720,690);
      bg.addColorStop(0,i===5?'#114280':'#192d46');
      bg.addColorStop(.48,'#070f1c');
      bg.addColorStop(1,'#141b32');
      ctx.fillStyle=bg;ctx.fillRect(0,0,720,720);
      const src=i===5?node.querySelector('canvas'):faces[i].frame>=0?faces[i].canvas:img;
      if(src instanceof HTMLCanvasElement || src?.naturalWidth){
        const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;
        if(!i){
          ctx.globalAlpha=Math.min(1,intro*1.5);
          ctx.drawImage(src,44,44,632,632);
          ctx.globalAlpha=1;
        }else if(i===5)ctx.drawImage(src,0,0,720,720);
        else{
          const k=Math.max(720/w,720/h);
          ctx.drawImage(src,(720-w*k)/2,(720-h*k)*(i===4?.42+.39*progress:.5),w*k,h*k);
        }
      }
      if(icon?.naturalWidth){
        const fade=ctx.createLinearGradient(0,580,0,720);
        fade.addColorStop(0,'transparent');fade.addColorStop(1,'#020713f5');
        ctx.fillStyle=fade;ctx.fillRect(0,580,720,140);
        ctx.save();ctx.beginPath();ctx.roundRect(42,622,56,56,13);ctx.clip();
        ctx.drawImage(icon,42,622,56,56);ctx.restore();
        ctx.font='600 28px system-ui';ctx.fillStyle='white';
        ctx.fillText(node.querySelector('.cube-face-note')?.textContent.trim()||'',116,659,555);
      }
      texture.needsUpdate=true;
    };
  });
  view.append(el);
  el.addEventListener('webglcontextlost',()=>view.classList.remove('is-gl'));
  el.addEventListener('webglcontextrestored',schedule);
  let size=0;
  return (x,y,t,scale,index,progress,intro,active)=>{
    if(renderer.getContext().isContextLost())return;
    const px=Math.round(view.offsetWidth*1.7*Math.min(devicePixelRatio,2));
    if(size!==px){size=px;renderer.setSize(px,px,false)}
    turn.value=t;
    tint.value.fromArray(colors[active]);
    const angle=Math.PI/180;
    body.rotation.set((-x+6*t+13*(1-intro))*angle,(y-8*t-24*(1-intro))*angle,-2*t*angle);
    body.scale.setScalar(scale*.91);
    paint.forEach((draw,i)=>draw(i===index?progress:i<index?1:0,intro));
    renderer.render(scene,camera);
    view.classList.add('is-gl');
  };
}
