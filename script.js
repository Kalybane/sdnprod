/* SDN · sdnprod.com */
(function(){
'use strict'
const $=(s,r=document)=>r.querySelector(s)
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s))
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
let paused=false
const pauseHooks=[]
function setPaused(v){
  paused=v
  $$('.motion-toggle').forEach(b=>b.setAttribute('aria-pressed',String(v)))
  pauseHooks.forEach(f=>f(v))
  document.body.classList.toggle('paused',v)
}
document.addEventListener('click',e=>{const b=e.target.closest('.motion-toggle');if(b)setPaused(!paused)})

/* ---------- language ---------- */
const LANGS=['en','fr','es']
let lang='en'
function applyLang(l){
  lang=LANGS.includes(l)?l:'en'
  document.documentElement.lang=lang
  $$('[data-en]').forEach(el=>{
    const v=el.getAttribute('data-'+lang)||el.getAttribute('data-en')
    if(el.closest('svg')) el.textContent=v
    else if(el.tagName==='OPTION') el.textContent=v
    else el.innerHTML=v
  })
  $$('[data-al-en]').forEach(el=>el.setAttribute('aria-label',el.getAttribute('data-al-'+lang)||el.getAttribute('data-al-en')))
  $$('[data-ph-en]').forEach(el=>el.setAttribute('placeholder',el.getAttribute('data-ph-'+lang)||el.getAttribute('data-ph-en')))
  $$('[data-alt-en]').forEach(el=>el.setAttribute('alt',el.getAttribute('data-alt-'+lang)||el.getAttribute('data-alt-en')))
  $$('.lang-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)))
  updatePlayLabel()
}
let saved=null
try{saved=localStorage.getItem('sdn-lang')}catch(e){}
$$('.lang-btn').forEach(b=>b.addEventListener('click',()=>{
  applyLang(b.dataset.lang)
  try{localStorage.setItem('sdn-lang',lang)}catch(e){}
}))

/* ---------- nav ---------- */
const nav=$('#nav')
const onScroll=()=>nav&&nav.classList.toggle('scrolled',window.scrollY>40)
window.addEventListener('scroll',onScroll,{passive:true});onScroll()

const menuBtn=$('#menu-btn'),menu=$('#mobile-menu')
function setMenu(open){
  if(!menuBtn||!menu)return
  menuBtn.setAttribute('aria-expanded',String(open))
  menu.hidden=!open
  document.body.style.overflow=open?'hidden':''
  ;['#main','.site-foot','.skip','.site-nav .brand'].forEach(sel=>{const el=$(sel);if(el)el.inert=open})
  if(open){const f=$('a',menu);if(f)f.focus()}
}
if(menuBtn){
  menuBtn.addEventListener('click',()=>setMenu(menuBtn.getAttribute('aria-expanded')!=='true'))
  $$('a',menu).forEach(a=>a.addEventListener('click',()=>setMenu(false)))
  window.addEventListener('resize',()=>{if(window.innerWidth>900)setMenu(false)})
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  if(menu&&!menu.hidden){setMenu(false);menuBtn.focus()}
  const g=$('#glossary');if(g&&!g.hidden)toggleGlossary(false)
})

/* ---------- hero background (same as before: red waves) ---------- */
const canvas=$('#hero-canvas')
if(canvas){
  const ctx=canvas.getContext('2d')
  let W,H,time=0,running=true,raf=0
  /* the wave behaves like a string: the mouse makes it ripple, with a red glow where it passes */
  const STEP=6;let U=new Float32Array(2),V=new Float32Array(2),lineY=0
  let mx=-1,my=-1,rawV=0,svy=0,lastY=null,lastT=0,gl=0,gx=0
  function resize(){const d=Math.min(window.devicePixelRatio||1,2);W=canvas.offsetWidth;H=canvas.offsetHeight;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);const n=Math.ceil(W/STEP)+2;U=new Float32Array(n);V=new Float32Array(n)}
  const heroSec=canvas.parentElement
  heroSec.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return
    const r=canvas.getBoundingClientRect(),y=e.clientY-r.top,t=performance.now()
    if(lastY!==null&&t>lastT)rawV=Math.max(-3,Math.min(3,(y-lastY)/(t-lastT)))
    if(mx<0)gx=e.clientX-r.left
    mx=e.clientX-r.left;my=y;lastY=y;lastT=t
  })
  heroSec.addEventListener('pointerleave',()=>{mx=-1;lastY=null;rawV=0})
  function interact(){
    svy+=(rawV-svy)*0.18;rawV*=0.85                      /* smoothed mouse speed */
    const dist=mx<0?1e9:Math.abs(my-lineY)
    gl+=((dist<150?1-dist/300:0)-gl)*0.06                 /* glow fades in and out */
    if(mx>=0)gx+=(mx-gx)*0.14
    if(dist>130)return
    const near=1-dist/130,c=mx/STEP
    for(let i=Math.max(1,Math.floor(c-26));i<Math.min(U.length-1,Math.ceil(c+26));i++){
      const g=Math.exp(-((i-c)*(i-c))/128)
      V[i]+=svy*0.7*g*near
    }
  }
  function simulate(){
    const n=U.length
    for(let i=1;i<n-1;i++)V[i]+=(U[i-1]+U[i+1]-2*U[i])*0.12-U[i]*0.0025
    for(let i=1;i<n-1;i++){V[i]*=0.982;U[i]+=V[i]}
  }
  function bend(x){const f=x/STEP,i=Math.floor(f),t=f-i,u=(U[i]||0)*(1-t)+(U[i+1]||0)*t;return 80*Math.tanh(u/80)}
  function frame(){
    ctx.clearRect(0,0,W,H)
    time+=0.008
    let centerY=H*0.72
    const hr=canvas.getBoundingClientRect(),cta=$('.hero-cta'),ses=$('#session')
    if(cta&&ses){const a=cta.getBoundingClientRect().bottom-hr.top,b=ses.getBoundingClientRect().top-hr.top;if(b-a>60)centerY=(a+b)/2}
    lineY=centerY;interact();simulate()
    if(gl>0.01){
      const halo=ctx.createRadialGradient(gx,centerY,0,gx,centerY,240)
      halo.addColorStop(0,`rgba(208,25,26,${0.06*gl})`);halo.addColorStop(1,'rgba(208,25,26,0)')
      ctx.fillStyle=halo;ctx.fillRect(gx-240,centerY-240,480,480)
    }
    for(let w=0;w<4;w++){
      const waveAmp=18+w*14,waveFreq=0.018-w*0.003,speed=0.6+w*0.2,alpha=0.18-w*0.035,yOffset=w*6
      ctx.beginPath()
      for(let x=0;x<=W;x+=2){
        const y1=Math.sin(x*waveFreq+time*speed)*waveAmp
        const y2=Math.sin(x*waveFreq*2.3+time*speed*1.4)*(waveAmp*0.3)
        const env=0.6+0.4*Math.sin(time*0.3+w*0.8)
        const y=centerY+yOffset+(y1+y2)*env+bend(x)*(1-w*0.18)
        if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
      }
      if(gl>0.01){
        const s=ctx.createRadialGradient(gx,centerY,0,gx,centerY,260)
        s.addColorStop(0,`rgba(240,52,46,${Math.min(1,alpha+0.32*gl)})`);s.addColorStop(1,`rgba(208,25,26,${alpha})`)
        ctx.strokeStyle=s;ctx.shadowColor=`rgba(255,40,36,${0.5*gl})`;ctx.shadowBlur=6*gl
      }else{ctx.strokeStyle=`rgba(208,25,26,${alpha})`;ctx.shadowBlur=0}
      ctx.lineWidth=1.2-w*0.2
      ctx.stroke()
    }
    ctx.shadowBlur=0
    ctx.beginPath();ctx.moveTo(0,centerY);ctx.lineTo(W,centerY)
    ctx.strokeStyle='rgba(208,25,26,0.06)';ctx.lineWidth=0.5;ctx.stroke()
  }
  function loop(){frame();if(running&&!paused&&!reduce.matches)raf=requestAnimationFrame(loop)}
  pauseHooks.push(v=>{cancelAnimationFrame(raf);if(!v&&running&&!reduce.matches)loop()})
  window.addEventListener('resize',()=>{resize();if(reduce.matches)frame()})
  resize();loop()
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{
      running=e.isIntersecting
      cancelAnimationFrame(raf)
      if(running&&!paused&&!reduce.matches)loop()
    }).observe(canvas)
  }
}

/* ---------- montage session under Welcome ---------- */
const session=$('#session'),head=$('#session-head'),tc=$('#session-tc')
if(session&&head&&tc){
  const clips=$$('.clip',session).map(c=>({el:c,l:+c.dataset.l,w:+c.dataset.w}))
  const LOOP=16000,FPS=25,LABEL=66
  let start=performance.now(),visible=true
  function pad(n){return String(n).padStart(2,'0')}
  function draw(t){
    const p=((t-start)%LOOP)/LOOP
    const lane=session.clientWidth-LABEL
    head.style.transform=`translateX(${(p*lane).toFixed(1)}px)`
    const pc=p*100
    clips.forEach(c=>c.el.classList.toggle('on',pc>=c.l&&pc<=c.l+c.w))
    const secs=(t-start)/1000,f=Math.floor(secs*FPS)%FPS,s=Math.floor(secs)%60,m=Math.floor(secs/60)%60
    tc.textContent=`00:${pad(m)}:${pad(s)}:${pad(f)}`
  }
  let off=0,stoppedAt=0
  function tick(t){if(visible&&!paused&&!reduce.matches){draw(t-off);requestAnimationFrame(tick)}}
  pauseHooks.push(v=>{const n=performance.now();if(v)stoppedAt=n;else{off+=n-stoppedAt;if(visible&&!reduce.matches)requestAnimationFrame(tick)}})
  if(reduce.matches){draw(start+LOOP*0.38)}else requestAnimationFrame(tick)
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{
      const was=visible;visible=e.isIntersecting
      if(visible&&!was&&!paused&&!reduce.matches)requestAnimationFrame(tick)
    }).observe(session)
  }
}

/* ---------- screening room ---------- */
const player=$('#player'),poster=$('#player-poster'),start=$('#player-start'),flag=$('#player-flag')
const pTitle=$('#player-title'),pRole=$('#player-role')
const items=$$('.pl-item')
const ROLES={}
let current=$('.pl-item.is-current')
function embed(src){
  if(src.startsWith('yt:'))return `https://www.youtube-nocookie.com/embed/${src.slice(3)}?autoplay=1&rel=0&modestbranding=1`
  if(src.startsWith('pl:'))return `https://www.youtube-nocookie.com/embed/videoseries?list=${src.slice(3).split('|')[0]}&autoplay=1&rel=0`
  if(src.startsWith('vimeo:'))return `https://player.vimeo.com/video/${src.slice(6)}?autoplay=1&dnt=1`
  return ''
}
function updatePlayLabel(){
  if(!start||!current)return
  const words={en:'Play',fr:'Lire',es:'Reproducir'}[lang]||'Play'
  start.setAttribute('aria-label',words+' '+$('.pl-title',current).textContent)
}
function select(li,{play=false,scroll=false,flagKey=null}={}){
  if(!li||!player)return
  const btn=$('.pl-btn',li)
  if(current)current.classList.remove('is-current')
  current=li;li.classList.add('is-current')
  const old=$('iframe',player);if(old)old.remove()
  poster.src=btn.dataset.big
  poster.onerror=()=>{poster.onerror=null;poster.src=$('img',li).src}
  poster.hidden=false;start.hidden=false
  pTitle.textContent=$('.pl-title',li).textContent
  const r=$('.pl-role',li)
  LANGS.forEach(l=>pRole.setAttribute('data-'+l,r.getAttribute('data-'+l)))
  pRole.innerHTML=r.getAttribute('data-'+lang)||r.getAttribute('data-en')
  const s=$('.pl-show',li),pShow=$('#player-show')
  if(s&&pShow){LANGS.forEach(l=>pShow.setAttribute('data-'+l,s.getAttribute('data-'+l)||s.textContent));pShow.innerHTML=s.getAttribute('data-'+lang)||s.textContent}
  const cl=$('#cat-label-text')
  if(cl){const latest=$('.pl-btn',li).dataset.src==='yt:HiV4mL3h-eg'
    const L=latest?{en:'Latest work',fr:'Dernier travail',es:'Último trabajo'}:{en:'Now playing',fr:'En lecture',es:'Reproduciendo'}
    LANGS.forEach(l=>cl.setAttribute('data-'+l,L[l]));cl.textContent=L[lang]}
  updatePlayLabel()
  if(scroll)player.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'center'})
  if(play)playCurrent()
}
function playCurrent(){
  if(!current||!player)return
  const src=$('.pl-btn',current).dataset.src
  const f=document.createElement('iframe')
  f.src=embed(src)
  f.title=$('.pl-title',current).textContent
  f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
  f.allowFullscreen=true
  player.appendChild(f)
  poster.hidden=true;start.hidden=true;if(flag)flag.hidden=true
  playing=true;updateLights()
  f.focus()
}
if(start)start.addEventListener('click',playCurrent)
items.forEach(li=>$('.pl-btn',li).addEventListener('click',()=>{
  const inView=(()=>{const r=player.getBoundingClientRect();return r.top>=-r.height*0.3&&r.bottom<=window.innerHeight+r.height*0.3})()
  select(li,{play:true,scroll:!inView})
}))
const reelBtn=$('#play-reel')
if(reelBtn)reelBtn.addEventListener('click',()=>{
  const reel=items.find(li=>$('.pl-btn',li).dataset.src==='yt:Cs5U4noLgGo')
  setFilter('all',null)
  select(reel,{play:true,scroll:true})
})

/* filters */
const filterBtns=$$('.filter:not(.filter-series)'),note=$('#resound-note')
const postersBtns=$$('.filter-series')
const LIMIT=15,moreWrap=$('#more'),moreBtn=$('#more-btn')
let expanded=false
function moreLabel(){
  if(!moreBtn)return
  const n=items.length
  const L=expanded?{en:'Show less',fr:'Afficher moins',es:'Ver menos'}:{en:'Show everything ('+n+')',fr:'Tout afficher ('+n+')',es:'Ver todo ('+n+')'}
  LANGS.forEach(l=>moreBtn.setAttribute('data-'+l,L[l]));moreBtn.textContent=L[lang]
  moreBtn.setAttribute('aria-expanded',String(expanded))
}
if(moreBtn)moreBtn.addEventListener('click',()=>{
  expanded=!expanded;setFilter('all',null);moreLabel()
  if(expanded){const nxt=items[LIMIT];if(nxt)$('.pl-btn',nxt).focus({preventScroll:true})}
  else{const first=items[0];if(first)first.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'center'})}
})
moreLabel()
function setFilter(cat,group,name){
  filterBtns.forEach(b=>b.setAttribute('aria-pressed',String(!group&&b.dataset.filter===cat)))
  postersBtns.forEach(b=>b.setAttribute('aria-pressed',String(!!group&&b.dataset.group===group)))
  const limited=!group&&cat==='all'&&!expanded
  items.forEach((li,i)=>{
    const ok=group?li.dataset.group===group:(cat==='all'||li.dataset.cat===cat)
    li.hidden=!ok||(limited&&i>=LIMIT&&!li.classList.contains('is-current'))
  })
  if(moreWrap)moreWrap.hidden=!(!group&&cat==='all'&&items.length>LIMIT)
  if(note)note.hidden=!(cat==='resound'&&!group)
}
filterBtns.forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter,null)))
postersBtns.forEach(b=>b.addEventListener('click',()=>{
  if(b.getAttribute('aria-pressed')==='true'){setFilter('all',null);return}
  setFilter('all',b.dataset.group)
}))

/* lights down while a video plays in view */
let playing=false,screenVisible=false
function updateLights(){document.body.classList.toggle('lights',playing&&screenVisible)}
const screening=$('#player')
if(screening&&'IntersectionObserver' in window){
  new IntersectionObserver(([e])=>{screenVisible=e.intersectionRatio>0.6;if(!screenVisible)playing=playing&&!!$('iframe',player);updateLights()},{threshold:[0,0.6,0.8]}).observe(screening)
}


/* ---------- pipeline: arrows that grow from box to box ---------- */
const pipe=$('.pipeline')
if(pipe){
  const mods={};$$('.pm',pipe).forEach(g=>mods[g.dataset.mod]=g)
  const ars={}
  $$('.ar',pipe).forEach(g=>{
    const f=$('.ar-fill',g),h=$('.ar-h',g),L=f.getTotalLength()
    f.style.strokeDasharray=L+' '+L
    ars[g.dataset.ar]={f,h,L,last:-1}
  })
  const CYCLE=14000
  const ACT=[['brief',0,.08],['sd',.15,.36],['mix',.43,.6],['app',.67,.79],['del',.86,1]]
  const FILL=[['tl',.01,.07],['m0',.08,.15],['in-a',.18,.24],['m1',.36,.43],['in-b',.46,.52],['fb-l',.53,.6],['fb-r',.53,.6],['m2',.6,.67],['m3',.79,.86]]
  const ease=x=>(1-Math.cos(Math.PI*x))/2
  function place(a,q){
    if(q===a.last)return;a.last=q
    const l=a.L*q
    a.f.style.strokeDashoffset=(a.L-l).toFixed(2)
    if(q<=0){a.h.style.opacity=0;return}
    const p1=a.f.getPointAtLength(l),p0=a.f.getPointAtLength(Math.max(0,l-1))
    const ang=Math.atan2(p1.y-p0.y,p1.x-p0.x)*180/Math.PI
    a.h.setAttribute('transform',`translate(${p1.x.toFixed(2)} ${p1.y.toFixed(2)}) rotate(${ang.toFixed(1)})`)
    a.h.style.opacity=a.ho=Math.min(1,q*4)
  }
  function frame(now){
    const p=(now%CYCLE)/CYCLE
    const fade=p>.95?Math.max(0,1-(p-.95)/.04):1
    ACT.forEach(([k,s,e])=>mods[k].classList.toggle('on',p>=s&&p<e))
    mods.app.classList.toggle('done',p>.73&&p<.98)
    FILL.forEach(([k,s,e])=>{
      const a=ars[k];if(!a)return
      const q=p>=.99?0:ease(Math.max(0,Math.min(1,(p-s)/(e-s))))
      place(a,q)
      a.f.style.opacity=fade;if(q>0)a.h.style.opacity=(a.ho||1)*fade
    })
  }
  let run=false
  let pOff=0,pStop=0
  function loop(now){if(!run||paused)return;frame(now-pOff);requestAnimationFrame(loop)}
  pauseHooks.push(v=>{const n=performance.now();if(v)pStop=n;else{pOff+=n-pStop;if(run&&!reduce.matches)requestAnimationFrame(loop)}})
  if(reduce.matches){pipe.classList.add('still');Object.values(ars).forEach(a=>{a.f.style.strokeDashoffset=0})}
  else if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{const was=run;run=e.isIntersecting;if(run&&!was&&!paused)requestAnimationFrame(loop)}).observe(pipe)
  }else{run=true;requestAnimationFrame(loop)}
}

/* ---------- glossary ---------- */
const gBtn=$('#glossary-btn'),gPanel=$('#glossary'),gClose=$('#glossary-close')
function toggleGlossary(open){
  if(!gPanel)return
  gPanel.hidden=!open
  gBtn.setAttribute('aria-expanded',String(open))
  if(open)gClose.focus();else gBtn.focus()
}
if(gBtn)gBtn.addEventListener('click',()=>toggleGlossary(gPanel.hidden))
if(gClose)gClose.addEventListener('click',()=>toggleGlossary(false))

/* ---------- inspiration shelves ---------- */
$$('.shelf').forEach(sh=>{
  const row=$('.shelf-row',sh)
  $$('[data-shelf]',sh).forEach(b=>b.addEventListener('click',()=>{
    row.scrollBy({left:+b.dataset.shelf*row.clientWidth*0.8,behavior:reduce.matches?'auto':'smooth'})
  }))
})

/* ---------- contact form ---------- */
const form=$('#contact-form')
if(form){
  const status=$('#form-status'),btn=$('#form-submit')
  const T={
    sending:{en:'Sending',fr:'Envoi',es:'Enviando'},
    ok:{en:"Message sent. I'll get back to you shortly.",fr:'Message envoyé. Je vous réponds rapidement.',es:'Mensaje enviado. Te responderé en breve.'},
    err:{en:'Something went wrong. Please try again, or write to sdnprod.contact@gmail.com.',fr:"L'envoi a échoué. Réessayez, ou écrivez à sdnprod.contact@gmail.com.",es:'Algo ha fallado. Inténtalo de nuevo o escribe a sdnprod.contact@gmail.com.'},
    missing:{en:'Please fill in your name, email and message.',fr:'Merci de remplir votre nom, votre email et votre message.',es:'Rellena tu nombre, tu email y tu mensaje.'},
    bademail:{en:'Please check your email address, it looks incomplete.',fr:'Vérifiez votre adresse email, elle semble incomplète.',es:'Revisa tu dirección de email, parece incompleta.'}
  }
  function mark(i){const bad=!i.checkValidity();i.classList.toggle('invalid',bad);if(bad)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid')}
  $$('input[required],textarea[required]',form).forEach(i=>{
    i.addEventListener('blur',()=>mark(i))
    i.addEventListener('input',()=>{if(i.checkValidity())mark(i)})
  })
  form.addEventListener('submit',async e=>{
    e.preventDefault()
    if(!form.checkValidity()){
      const fields=$$('input[required],textarea[required]',form);fields.forEach(mark)
      const em=$('#f-email',form),onlyEmail=em&&em.validity.typeMismatch&&fields.every(i=>i===em||i.checkValidity())
      status.textContent=onlyEmail?T.bademail[lang]:T.missing[lang]
      const first=fields.find(i=>!i.checkValidity());if(first)first.focus()
      return
    }
    btn.disabled=true;status.textContent=T.sending[lang]
    try{
      const res=await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}})
      if(res.ok){form.reset();$$('[aria-invalid]',form).forEach(i=>i.removeAttribute('aria-invalid'));status.textContent=T.ok[lang]}
      else status.textContent=T.err[lang]
    }catch(err){status.textContent=T.err[lang]}
    btn.disabled=false
  })
}

if(items.length)setFilter('all',null)
if(reduce.matches)$$('.motion-toggle').forEach(b=>b.hidden=true)
const browserLang=(navigator.language||'').slice(0,2).toLowerCase()
applyLang(saved||(LANGS.includes(browserLang)?browserLang:'en'))
})()

/* nav: underline the section in view */
const navLinks=[...document.querySelectorAll('.nav-links a[href^="#"]')]
const spyIds=['works','about','services','process','contact','inspirations']
const spyMap={}
function updateNav(){
  const line=innerHeight*0.4;let cur=null
  spyIds.forEach(id=>{const el=document.getElementById(id);if(el&&el.getBoundingClientRect().top<=line)cur=id})
  const target='#'+(spyMap[cur]||cur)
  navLinks.forEach(a=>{if(a.getAttribute('href')===target)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})
}
let navTick=false
addEventListener('scroll',()=>{if(!navTick){navTick=true;requestAnimationFrame(()=>{navTick=false;updateNav()})}},{passive:true})
addEventListener('resize',updateNav)
updateNav()

/* inspirations: on touch screens, a tap on a row pauses it, another tap restarts it */
document.querySelectorAll('.shelf-view').forEach(v=>v.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')v.classList.toggle('held')}))
