(() => {
 const words=window.pineapplePageCopy||{};
 const message=(key,fallback)=>typeof words[key]==='string'?words[key]:fallback;
 const hero=document.querySelector('.poster'), ready=document.querySelector('#hero-tilt-toggle'), info=document.querySelector('#hero-tilt-status');
 const prompt=document.querySelector('#tilt-permission-prompt'), allow=document.querySelector('#tilt-allow'), skip=document.querySelector('#tilt-skip');
 if(!hero||!ready||!info||!prompt||!allow||!skip)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'), touch=matchMedia('(pointer: coarse)');
 const Sensor=window.DeviceOrientationEvent;
 if(!window.isSecureContext||!Sensor||!touch.matches)return;
 const key='pineapple-tilt-choice-v1';
 const asks=typeof Sensor.requestPermission==='function';
 const saved=()=>{try{return sessionStorage.getItem(key)}catch{return null}};
 const remember=value=>{try{sessionStorage.setItem(key,value)}catch{}};
 function closePrompt(){prompt.hidden=true}
 function showPrompt(){if(!reduce.matches)prompt.hidden=false}
 let enabled=false,active=false,visible=true,hidden=document.hidden,seen=false,base=null,angle=null,x=0,y=0,tx=0,ty=0,frame=0,timer=0;
 const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
 const delta=(a,b)=>((a-b+540)%360)-180;
 function paint(){
  frame=0;
  x+=(tx-x)*.18;y+=(ty-y)*.18;
  if(Math.abs(tx-x)<.07)x=tx;if(Math.abs(ty-y)<.07)y=ty;
  hero.style.setProperty('--tilt-x',x.toFixed(2)+'px');hero.style.setProperty('--tilt-y',y.toFixed(2)+'px');
  if(x!==tx||y!==ty)schedule();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 function reset(){base=null;angle=null;tx=ty=0;schedule()}
 function sense(e){
  if(!active||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  if(!seen){seen=true;clearTimeout(timer);info.textContent=message('tiltTry','轻轻倾斜手机即可预览');}
  const current=Number(screen.orientation?.angle??window.orientation??0);
  if(!base||angle!==current){base={b:e.beta,g:e.gamma};angle=current;tx=ty=0;schedule();return;}
  const u=clamp(delta(e.gamma,base.g),26),v=clamp(delta(e.beta,base.b),26);
  const r=current*Math.PI/180;
  tx=clamp((u*Math.cos(r)+v*Math.sin(r))*.64,15);
  ty=clamp((v*Math.cos(r)-u*Math.sin(r))*.48,11);
  schedule();
 }
 function connect(){
  const next=enabled&&visible&&!hidden&&!reduce.matches;
  if(next===active)return;
  active=next;reset();
  if(active){
   window.addEventListener('deviceorientation',sense,{passive:true});
   if(!seen)timer=setTimeout(()=>{if(enabled&&!seen&&visible&&!hidden)disable(!ready.hidden?message('tiltNoData','浏览器未提供感应数据，仍可滚动预览'):'');},3000);
  }else{window.removeEventListener('deviceorientation',sense);clearTimeout(timer);}
 }
 function disable(message){
  enabled=false;seen=false;clearTimeout(timer);connect();ready.setAttribute('aria-pressed','false');ready.textContent=message('tiltOn','开启倾斜效果');info.textContent=message;
 }
 function start(showControl){
  if(reduce.matches)return;
  closePrompt();enabled=true;seen=false;ready.hidden=!showControl;
  ready.setAttribute('aria-pressed','true');ready.textContent=message('tiltOff','关闭倾斜效果');
  info.textContent=showControl?message('tiltTry','轻轻倾斜手机即可预览'):'';
  connect();
 }
 function postpone(){closePrompt();remember('skip');ready.hidden=false;info.textContent=''}
 async function ask(){
  if(enabled){remember('skip');disable(message('tiltDisabled','已关闭，滚动视差仍可用'));return;}
  closePrompt();ready.hidden=false;ready.disabled=true;allow.disabled=true;
  try{
   if(asks&&await Sensor.requestPermission()!=='granted'){remember('skip');disable(message('tiltDenied','未开启感应权限，仍可滚动预览'));return;}
   if(!reduce.matches){remember('allow');start(true);}
  }catch{remember('skip');disable(message('tiltUnavailable','此浏览器无法开启感应，仍可滚动预览'));}
  finally{ready.disabled=false;allow.disabled=false;}
 }
 function init(){
  if(reduce.matches)return;
  if(saved()==='skip'){ready.hidden=false;return;}
  if(!asks){start(false);return;}
  if(saved()!=='allow'){showPrompt();return;}
  // Reuse an existing browser grant; this cannot display the native prompt without a click.
  try{Promise.resolve(Sensor.requestPermission()).then(v=>{if(reduce.matches)return;if(v==='granted')start(true);else showPrompt();},showPrompt);}catch{showPrompt();}
 }
 ready.addEventListener('click',ask);
 allow.addEventListener('click',ask);
 skip.addEventListener('click',postpone);
 prompt.addEventListener('keydown',e=>{if(e.key==='Escape'){postpone();ready.focus();}});
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;connect();},{threshold:0}).observe(hero);
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;connect();});
 reduce.addEventListener?.('change',()=>{if(reduce.matches){closePrompt();disable('');ready.hidden=true;}else init();});
 init();
})();
