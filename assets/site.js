(()=>{
'use strict'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const mix=(a,b,k)=>a+(b-a)*k, {sin,cos,PI}=Math
const html=document.documentElement
const motion=$('#motion'),audio=$('#audio'), language=$('#lang'), languages=$('#languages'), menu=$('#hamburger'),nav=$('nav'),info=$('#info')
function read(key){try{return localStorage.getItem('duskSite.'+key)}catch{return null}}
function store(key,val){try{ localStorage.setItem('duskSite.'+key,val) }catch{}}
const preference=matchMedia('(prefers-reduced-motion: reduce)')
let paused=read('motion')===null?preference.matches:read('motion')==='off'
let en=read('language')==='en',sound=false
const translate=(ru,eng)=>en?eng:ru
const type={win:'Windows-Setup.exe',portable:'Windows-Portable.zip',mac:'macOS-Universal.dmg',maczip:'macOS-Universal.zip',web:'Offline.zip'}
all('[data-version]').forEach(el=>el.textContent=window.DUSK_VERSION)
all('[data-file]').forEach(el=>el.href='./downloads/DuskGraph-'+window.DUSK_VERSION+'-'+type[el.dataset.file])
// Only choose an initial download. Never send OS hints to another service.
function platform(nav) {
 const ua=nav.userAgent||'', meta=nav.userAgentData||{}
 const family=meta.platform||nav.platform||''
 const mobile=meta.mobile||/iPhone|iPod|iPad|Android|Mobile|Windows Phone|CrOS/i.test(ua)||
   (/Mac/i.test(family)&&nav.maxTouchPoints>1)
 if(mobile)return ''
 if(/^win/i.test(family)||/Windows NT/i.test(ua)){
   if(/Windows NT [456]\./i.test(ua))return ''
   return 'win'
 }
 if(/^mac/i.test(family)||/Macintosh/i.test(ua))return 'mac'
 return ''
}
const detected=platform(navigator)
const recommended=detected&&document.querySelector('article [data-file="'+detected+'"]')
if(recommended){
 const main=$('.ctas .fill'),name=detected==='mac'?'macOS':'Windows'
 main.href=recommended.getAttribute('href')
 main.setAttribute('download','')
 main.querySelector('span').textContent='Скачать для '+name
 main.querySelector('span').dataset.en='Download for '+name
 main.dataset.os=detected
 const card=recommended.closest('article')
 card.classList.add('recommended')
 const tag=document.createElement('span')
 tag.className='tag';tag.dataset.en='Your OS';tag.textContent='Ваша ОС'
 card.append(tag)
}

$('#requirements').onclick=()=>info.showModal()
$('.close').onclick=()=>info.close()
info.onclick=e=>{if(e.target===info){const r=info.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)info.close()}}
const toggle=(b,on)=>b.setAttribute('aria-expanded',String(on))
function openLanguage(open){toggle(language,open);languages.hidden=!open}
function openNav(open){toggle(menu,open);nav.classList.toggle('open',open)}
language.addEventListener('click',()=>{openNav(false);openLanguage(languages.hidden)})
menu.addEventListener('click',()=>{openLanguage(false);openNav(!nav.classList.contains('open'))})
document.addEventListener('click',ev=>{
 if(!ev.target.closest('.language'))openLanguage(false)
 if(!ev.target.closest('#hamburger'))openNav(false)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
   if(!languages.hidden){openLanguage(false);language.focus()}
   if(nav.classList.contains('open')){openNav(false);menu.focus()}
 }
})
$('.language').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget))openLanguage(false)})
const phrases=all('[data-en]').map(el=>[el,el.innerHTML,el.dataset.en])
function labels(){
 audio.querySelector('[data-en]').textContent=sound?translate('Звук вкл.','Sound on'):translate('Звук выкл.','Sound off')
 const name=paused?translate('Включить анимацию','Play animation'):translate('Приостановить анимацию','Pause animation')
 motion.setAttribute('aria-label',name);motion.title=name
 audio.setAttribute('aria-pressed',String(sound))
 motion.setAttribute('aria-pressed',String(paused))
}
function localize(){
 html.lang=en?'en':'ru'
 document.title=translate('Dusk Graph — графы связей в 2D и 3D','Dusk Graph — map connections in 2D and 3D')
 language.querySelector('span').textContent=en?'EN':'RU'
 phrases.forEach(([el,ru,eg])=>el.innerHTML=translate(ru,eg))
 labels()
 updateGraphLanguage()
}
all('[data-lang]').forEach(b=>b.onclick=()=>{
 en=b.dataset.lang==='en';store('language',en?'en':'ru');openLanguage(false);localize();language.focus()
})
function effects(){
 html.classList.toggle('still',paused);html.classList.toggle('enabled',!paused)
 window.dispatchEvent(new CustomEvent('dg-motion',{detail:paused}))
 labels();render(true)
}
motion.onclick=()=>{paused=!paused;store('motion',paused?'off':'on');effects()}
preference.addEventListener('change',e=>{paused=e.matches;effects()})
// Original ambient pad. Web Audio starts only from the sound button.
let ac,master,suspend
function score(){
 ac=new (window.AudioContext||window.webkitAudioContext)()
 master=ac.createGain();master.gain.value=0;master.connect(ac.destination)
 const pad=[[110,.09,.032],[164.81,.073,.039],[220.3,.052,.069],[277.18,.046,.044],[329.63,.036,.076],[415.3,.019,.086],[493.88,.018,.054],[659.38,.013,.032]]
 pad.forEach(([hz,level,rate],i)=>{
   const voice=ac.createOscillator(),vol=ac.createGain(),lfo=ac.createOscillator(),depth=ac.createGain()
   voice.frequency.value=hz;vol.gain.value=level*.58;depth.gain.value=level*.41
   lfo.frequency.value=rate;lfo.connect(depth);depth.connect(vol.gain);voice.connect(vol);vol.connect(master)
   lfo.start();voice.start()
 })
 const noise=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate)
 let n=0; const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++) data[i]=n=n*.985+(Math.random()-.5)*.008
 const stream=ac.createBufferSource();stream.buffer=noise;stream.loop=true;stream.connect(master);stream.start()
}
audio.onclick=async()=>{
 try{
   if(!ac) score()
   sound=!sound;clearTimeout(suspend)
   if(sound)await ac.resume()
   master.gain.setTargetAtTime(sound?.56:0,ac.currentTime,sound?.44:.11)
   if(!sound)suspend=setTimeout(()=>{if(!sound)ac.suspend()},720)
   labels()
 }catch{sound=false;labels();audio.querySelector('span:last-child').textContent=translate('Звук недоступен','Audio unavailable')}
}
document.addEventListener('visibilitychange',()=>{if(ac&&sound){if(document.hidden)ac.suspend();else ac.resume()}})
window.addEventListener('pagehide',()=>{if(ac)ac.suspend()})
window.addEventListener('pageshow',()=>{if(ac&&sound)ac.resume()})
function svgIcon(icon){return '<svg aria-hidden="true" class="ic"><use href="#i-'+icon+'"></use></svg>'}

// Illustrative data only. No records, IDs, addresses or personal images are loaded.
const journey=$('#features'), pinned=$('.pinned'), board=$('#board'), diagram=$('.diagram')
const edgeLayer=$('#edges'), expand=$('#expand'), hint=$('.drag-hint span')
const chapters=all('.chapter'),modes=all('[data-mode]')
const points=[
 [92,309,0,'user-round','Персона','Person','e9f0fc'],
 [282,133,169,'telegram','Telegram','Telegram','8dc7ff'],
 [282,309,-170,'building-2','Компания','Company','e0e8f3'],
 [282,485,100,'mail','Почта','Email','c3b9f4'],
 [494,80,-70,'radio','Канал','Channel','8dc7ff'],
 [494,225,170,'messages-square','Чат','Chat','8dc7ff'],
 [494,368,-20,'globe','Домен','Domain','a2dcca'],
 [494,510,-204,'file-text','Документ','Document','c3b9f4'],
 [701,140,-57,'at-sign','Аккаунт','Account','d3e5fc'],
 [701,309,93,'map-pin','Офис','Office','a2dcca'],
 [701,480,-102,'phone','Телефон','Phone','c3b9f4']
].map(([x,y,z,icon,ru,eng,tint],i)=>{
 const node=document.createElement('div')
 node.className='object'+(i===0?' main':'')
 node.style.setProperty('--accent','#'+tint)
 const redaction=['•••• •••••','@••••••','••• •••••','•••@•••.••','••••••••','•••• •••','••••••.••','•••-•••','@•••••••','•••• ••','+• ••• ••'][i]
 node.innerHTML='<div class="tile">'+svgIcon(icon)+'</div><div class="label"><span></span><div aria-hidden="true" class="redaction">'+redaction+'</div></div>'
 node.dataset.index=i
 $('#nodes').append(node)
 return {x,y,z,ru,eng,node,i}
})
const pairs=[[0,1],[0,2],[0,3],[1,4],[1,5],[2,5],[2,6],[3,6],[3,7],[4,8],[5,8],[5,9],[6,9],[6,10],[7,10]]
edgeLayer.innerHTML='<defs><marker id="end" viewBox="0 -5 10 10" refX="9" refY="0" markerWidth="5.4" markerHeight="5.4" orient="auto"><polygon points="0,-4 10,0 0,4 2,0" fill="#cddbee"/></marker></defs>'
const paths=pairs.map(([from,to],i)=>{
 const g=document.createElementNS('http://www.w3.org/2000/svg','g')
 g.innerHTML='<path class="wire" stroke="#9dafc7" marker-end="url(#end)"/><path class="flow" pathLength="200" style="animation-delay:-'+((i%4)*.61+from*.84)+'s"/>'
 edgeLayer.append(g)
 return {from,to,g,line:g.firstChild,flow:g.lastChild}
})
let chapter=0, angle=0, pitch=0, lift=0, grab=null,expanded=false,lastStep=0
let now=0, previous=0,focus=-1,interacting=false, px=0,py=0,xAim=0,yAim=0
function updateGraphLanguage(){
 for(const p of points)p.node.querySelector('.label span').textContent=translate(p.ru,p.eng)
 hint.textContent=chapter===1?translate('Потяните, чтобы вращать','Drag to rotate'):translate('Потяните за узел','Drag a node')
 const tag=expanded?translate('Свернуть граф','Exit full screen'):translate('Развернуть граф','Expand graph')
 expand.setAttribute('aria-label',tag);expand.title=tag
}
function setChapter(next){
 chapter=next
 chapters.forEach((c,i)=>{
   c.classList.toggle('active',i===next);toggle(c.querySelector('button'),i===next)
 })
 board.classList.toggle('shared',chapter===2)
 board.classList.toggle('rotating',chapter===1)
 modes.forEach(b=>{const selected=(b.dataset.mode==='1')===(chapter===1);b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))})
 updateGraphLanguage()
 if(paused){lift=chapter===1?1:0;paintGraph(0)}
}
chapters.forEach((c,i)=>c.querySelector('button').onclick=()=>setChapter(i))
modes.forEach(b=>b.onclick=()=>setChapter(Number(b.dataset.mode)))
function toggleExpanded(){
 expanded=!expanded
 html.classList.toggle('expanded',expanded)
 expand.setAttribute('aria-expanded',String(expanded))
 for(const el of [$('header'),$('.hero'),$('.chapters'),$('#download'),$('#faq'),$('footer')])el.inert=expanded
 updateGraphLanguage();render(true)
}
expand.onclick=toggleExpanded
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded)toggleExpanded()})
function highlight(index){
 if(focus===index)return
 focus=index
 const active=new Set([index])
 paths.forEach(({from,to,g})=>{
   const selected=from===index||to===index
   if(selected){active.add(from);active.add(to)}
   g.classList.toggle('focus',selected)
   g.classList.toggle('mute',index>=0&&!selected)
 })
 for(const p of points){
   p.node.classList.toggle('dim',index>=0&&!active.has(p.i))
   p.node.classList.toggle('hover',index===p.i)
 }
}
function paintGraph(dt){
 const target=chapter===1?1:0
 lift=paused?target:mix(lift,target,1-Math.exp(-dt*5.1))
 if(Math.abs(lift-target)<.001)lift=target
 const t=paused?0:now, spin=lift*(angle+.26+sin(t*.32)*.155+px*.085), tilt=lift*(pitch+.13+py*.095+cos(t*.28)*.107)
 const s=sin(spin),c=cos(spin),v=sin(tilt),u=cos(tilt)
 const mobile=board.clientWidth<500
 const world=points.map(p=>{
   const x=p.x-400,y=p.y-310
   const a=x*c+p.z*s,b=p.z*c-x*s,d=b*u+y*v
   return {x:a,y:y*u-b*v,d:d,scale:1500/(1500-d)}
 })
 let factor=1
 for(const p of world)factor=Math.min(factor,317/(Math.abs(p.x)*p.scale||1),222/(Math.abs(p.y)*p.scale||1))
 factor=mix(1,factor,lift)
 for(const p of points){
   const m=world[p.i], w=mix(1,m.scale,lift)
   const scale=mix(1,.89*w,lift)
   p.U=400+m.x*w*factor
   p.V=310+m.y*w*factor
   p.scale=scale
   p.r=scale*(p.i===0?66:mobile?34:27)
 }
 // Resolve projected label collisions in screen space as the graph rotates.
 // This step never changes the positions on the flat board.
 if(lift>.01) for(let pass=0;pass<8;pass++){
   for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
     const a=points[i],b=points[j]
     const dx=b.U-a.U,dy=b.V-a.V
     const sx=(mobile?125:116)*(a.scale+b.scale)*.5-Math.abs(dx)
     const sy=(mobile?145:129)*(a.scale+b.scale)*.5-Math.abs(dy)
     if(sx<=0||sy<=0)continue
     const pushX=sx<=sy?Math.sign(dx||1)*sx*lift*.51:0
     const pushY=sx>sy?Math.sign(dy||1)*sy*lift*.51:0
     a.U=clamp(a.U-pushX,78,722);b.U=clamp(b.U+pushX,78,722)
     a.V=clamp(a.V-pushY,85,512);b.V=clamp(b.V+pushY,85,512)
   }
 }
 for(const p of points){
   const m=world[p.i],scale=p.scale
   p.node.style.transform='translate(-50%,-50%) scale('+scale+')'
   p.node.style.left=(p.U/8)+'%';p.node.style.top=(p.V/6.2)+'%'
   p.node.style.zIndex=String(Math.round(500+m.d*lift))
 }
 for(const edge of paths){
   const p=points[edge.from],q=points[edge.to]
   const dx=q.U-p.U,dy=q.V-p.V,dist=Math.hypot(dx,dy)||1
   const directed=dx>p.r+q.r+18?1:clamp((dx-p.r-q.r)/18)
   const dir=mix(1-directed,1,lift)
   const ox=mix(1,dx/dist,dir),oy=dy/dist*dir
   const x=p.U+(p.r+3)*ox,y=p.V+(p.r+3)*oy
   const endX=q.U-(q.r+8)*ox,endY=q.V-(q.r+8)*oy
   const bend=(endX-x)*.5
   const d='M'+x+' '+y+' C'+mix(x+bend,x,dir)+' '+y+' '+mix(endX-bend,endX,dir)+' '+endY+' '+endX+' '+endY
   edge.g.style.visibility=dist<p.r+q.r+15?'hidden':'visible'
   edge.line.setAttribute('d',d);edge.flow.setAttribute('d',d)
 }
 if(chapter===2){
   $('.p1').style.transform='translate3d(0,0,0)'
   $('.p1').style.left=(24+sin(t*.72)*8)+'%';$('.p1').style.top=(30+cos(t*.58)*13)+'%'
   $('.p2').style.left=(69+cos(t*.57)*10)+'%';$('.p2').style.top=(63+sin(t*.61)*13)+'%'
 }
}
board.addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||!e.isPrimary||e.button!==0)return
 const hit=e.target.closest('.object')
 if(!hit&&chapter!==1)return
 const n=hit?points[Number(hit.dataset.index)]:null
 grab={x:e.clientX,y:e.clientY,ax:angle,ay:pitch,n,u:n?.x,v:n?.y,size:diagram.clientWidth}
 board.setPointerCapture(e.pointerId)
 if(n)highlight(n.i)
})
board.addEventListener('pointermove',e=>{
 if(!grab){
   const hit=e.target.closest('.object')
   highlight(hit?Number(hit.dataset.index):-1)
   return
 }
 const dx=(e.clientX-grab.x)*800/grab.size,dy=(e.clientY-grab.y)*800/grab.size
 if(chapter===1){
   angle=grab.ax+dx*.008;pitch=clamp(grab.ay-dy*.008,-1.2,1.2)
 }else if(grab.n){
   grab.n.x=clamp(grab.u+dx,80,720);grab.n.y=clamp(grab.v+dy,72,515)
 }
 paintGraph(0)
})
board.addEventListener('pointerleave',()=>{if(!grab)highlight(-1)})
board.addEventListener('lostpointercapture',()=>{grab=null;highlight(-1)})

// Each ring has a different inclination. The platform orbit is projected
// separately from the background stars and central mark.
const field=$('.orbits'), orbit=$('#orbit'), night=$('#night'),footer=$('.footer-art')
const badges=['mac','win','globe'].map(key=>{
 const badge=document.createElement('div')
 badge.className='orbital-icon'
 badge.innerHTML=svgIcon(key)
 field.append(badge)
 return badge
})
const platformCards=all('.platforms article')
platformCards.forEach(card=>{
 card.onpointermove=e=>{
   if(paused)return
   const rect=card.getBoundingClientRect()
   card.style.setProperty('--x',(e.clientX-rect.left)+'px')
   card.style.setProperty('--y',(e.clientY-rect.top)+'px')
 }
})
let dots=[]
let seed=458
const random=()=> (seed=seed*16807%2147483647)/2147483647
for(let i=0;i<350;i++)dots.push([random(),random(),random(),random()])
function context(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight
 const ratio=Math.min(2,devicePixelRatio||1)
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 }
 const g=canvas.getContext('2d')
 g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h)
 return [g,w,h]
}
function drawRings(progress){
 const [g,w,h]=context(orbit)
 const span=Math.min(w*.36,540)
 const t=paused?0:now*.11
 for(const [x,y,r,d] of dots){
    const a=Math.max(0,1-Math.hypot((x-.5)*2.7,(y-.5)*1.9))
    g.fillStyle='rgba(205,225,248,'+a*d*.9+')'
    g.fillRect(x*w+px*34*r,y*h+progress*r*100,r*1.8,r*1.8)
 }
 const cx=w/2+px*11,cy=h/2+py*9
 for(let i=0;i<3;i++){
   const a=span*(.53+i*.22),b=h*(.21+i*.039)
   const incline=(i-1)*.162-.03+progress*.19+py*.087
   g.beginPath();g.ellipse(cx,cy,a,b,incline,0,PI*2)
   g.strokeStyle='rgba(184,209,240,'+(.31-.068*i)+')'
   g.lineWidth=1;g.stroke()
   function at(rad){
     const x=a*cos(rad),y=b*sin(rad)
     return [cx+x*cos(incline)-y*sin(incline),cy+y*cos(incline)+x*sin(incline)]
   }
   const angle=t*(1.2-i*.15)+1.2+i*PI*2/3+progress*(1.85-i*.35)
   for(let n=1;n<=7;n++){
     const [x,y]=at(angle+n*PI/4)
     g.beginPath();g.arc(x,y,n===5?3.25:1.85,0,Math.PI*2);g.fillStyle=n===5?'#eef5ff':'#91a4bb';g.fill()
   }
   const [x,y]=at(angle)
   const badge=badges[i]
   badge.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) scale('+(1+sin(angle)*.17)+')'
   badge.style.zIndex=sin(angle)<0?'0':'3'
 }
}
function drawEnd(progress){
 const [g,w,h]=context(night)
 $('.footer-art div').style.transform='translate3d('+px*12+'px,'+(progress-.4)*h*.27+'px,0) scale('+(1.04-progress*.085)+')'
 const curve=x=>h*(.65+.15*sin(x/w*5.2+1.84)+progress*.23)
 let X=-20,Y=curve(X)
 for(const [x,y,r,d] of dots){
   g.fillStyle='rgba(219,231,247,'+d*.55+')'
   g.fillRect(x*w+px*32*d,y*h-progress*72*r,r*2,r*2)
 }
 for(let n=0;n<15;n++){
   const x=(n+.28)*w/14+sin(now*.4+n)*w*.011,y=curve(x)+h*.052*cos(n*2+now*.3)
   g.beginPath();g.moveTo(X,Y);g.lineTo(x,y);g.lineWidth=.85;g.strokeStyle='#c0cde255';g.stroke()
   g.beginPath();g.arc(x,y,n%3===0?4:2,0,2*PI);g.fillStyle='#c0cde2c9';g.fill()
   if(n%3===0){g.beginPath();g.arc(x,y,10,0,2*PI);g.stroke()}
   X=x;Y=y
 }
}
const platformGroup=$('.platforms'), dotfield=$('.dotfield'), orbMark=$('.orbits .ic-logo')
let running=0,lastGraph=-500,lastOrbit=-500
function render(force=false){
 const stamp=performance.now()
 const dt=clamp((stamp-previous)/1000,0,.08)
 previous=stamp
 if(!paused)now+=dt
 const speed=1-Math.exp(-dt*5)
 px=paused?0:mix(px,xAim,speed);py=paused?0:mix(py,yAim,speed)
 const height=window.innerHeight
 const rect=journey.getBoundingClientRect(),oh=field.getBoundingClientRect(),fh=footer.getBoundingClientRect()
 const cards=platformGroup.getBoundingClientRect()
 const inBoard=expanded||rect.top<height&&rect.bottom>0
 const inRings=oh.top<height&&oh.bottom>0
 const inFooter=fh.top<height&&fh.bottom>0
 const sticky=!(paused||expanded)&&getComputedStyle(pinned).position==='sticky'
 if(sticky&&inBoard){
   const f=clamp(-rect.top/Math.max(rect.height-pinned.offsetHeight,1))
   const step=f<.27?0:f<.73?1:2
   if(lastStep!==step&&!grab){lastStep=step;setChapter(step)}
 }
 if(inBoard||force){
   const q=paused||expanded?0:clamp(rect.top/height,0,1)
   const exit=paused||expanded?0:clamp((height-rect.bottom)/height)
   const dz=clamp((height-rect.top)/(height+rect.height))
   board.style.transform=paused||expanded?'none':'translate3d(0,'+(q*54-exit*36)+'px,0) rotateX('+(grab?0:q*14-py*2-exit*6)+'deg) rotateY('+(grab?0:px*2-q*7)+'deg) scale('+(1-q*.1)+')'
   dotfield.style.transform=paused?'none':'translate3d('+px*11+'px,'+(py*11+dz*33)+'px,0) rotate('+lift*10+'deg)'
   if(force || (stamp-lastGraph>22&&(chapter!==0||lift!==0))){paintGraph(clamp((stamp-lastGraph)/1000,0,.08));lastGraph=stamp}
 }
 if(inRings||force){
   const q=paused?0:(oh.top+oh.height*.5-height*.43)/height
   orbMark.style.transform='translate3d('+(-px*13)+'px,'+(-py*13+q*58)+'px,0) scale('+(1+q*.12)+')'
   if(stamp-lastOrbit>32||force){drawRings(q);lastOrbit=stamp}
 }
 if(cards.top<height||force)platformCards.forEach((el,i)=>{
   const p=paused?0:clamp((cards.top-height*.57)/(height*.44))
   el.style.transform=paused?'none':'translateY('+(p*(35+i*48))+'px) rotateX('+(p*6)+'deg)'
 })
 if(inFooter||force)drawEnd(paused?0:clamp((height-fh.top)/height))
 if(!paused && (inBoard||inRings||inFooter)&&!document.hidden)request()
}
function request(){
 if(!running)running=requestAnimationFrame(()=>{running=0;render()})
}
window.addEventListener('scroll',request,{passive:true})
window.addEventListener('resize',()=>render(true))
window.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){xAim=2*e.clientX/innerWidth-1;yAim=2*e.clientY/innerHeight-1}},{passive:true})
document.addEventListener('visibilitychange',request)
document.addEventListener('pointerleave',()=>{xAim=yAim=0})
localize()
effects()
paintGraph(0)
})()
