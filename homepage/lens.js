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
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
let scheduled=false;
function update(){
 scheduled=false;
 const active=!reduced.matches&&!stage.hidden;
 document.documentElement.classList.toggle('optical',active);
 if(!active){for(const el of [stage,layer,lens,stars,title,cap])el.removeAttribute('style');return}
 const end=hero.getBoundingClientRect().height-parseFloat(getComputedStyle(stage).top);
 const t=Math.max(0,Math.min(1,scrollY/end));
 hero.style.visibility=t===1?'hidden':'visible';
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
 lens.style.setProperty('--reflection-angle', (t * 68) + 'deg');
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
new MutationObserver(schedule).observe(stage,{attributes:true,attributeFilter:['hidden']});
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',()=>{if(innerWidth>760&&head.classList.contains('open'))toggle(false);schedule()});
reduced.addEventListener('change',()=>location.reload());
update();
})();
