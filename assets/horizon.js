// Dusk Graph · procedural, deterministic sky and two projected wire surfaces.
(()=>{
const $=s=>document.querySelector(s), hero=$('.hero'), sky=$('#sky'), surface=$('#surface'), links=$('#links'), sun=$('.moon'), light=$('.light'), intro=$('.intro'),title=$('h1'),badge=$('.release')
const ctx=canvas=>canvas.getContext('2d',{alpha:true})
const TAU=2*Math.PI, {cos,sin,pow,min,max,abs}=Math
const rng=seed=>()=> (seed=seed*16807%2147483647)/2147483647
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const mix=(a,b,f)=>a+(b-a)*f
const cold=a=>'rgba(209,225,245,'+a+')'
const disc=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU)}
function size(el,w,h,d=1) {
  const g=ctx(el); el.width=Math.round(w*d);el.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0);return g
}
function glow(g,x,y,r,a){
  const c=g.createRadialGradient(x,y,0,x,y,r)
  c.addColorStop(0,cold(a));c.addColorStop(.25,cold(a*.36));c.addColorStop(1,cold(0))
  g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)
}
function star(g,x,y,r,a,flare){
  g.fillStyle=cold(a);disc(g,x,y,r);g.fill()
  if(flare){
    glow(g,x,y,10*r,a*.4)
    g.fillStyle=cold(.75*a);g.beginPath()
    g.moveTo(x,y-5*r);g.quadraticCurveTo(x,y,x+r*3.4,y)
    g.quadraticCurveTo(x,y,x,y+5*r);g.quadraticCurveTo(x,y,x-r*3.4,y)
    g.quadraticCurveTo(x,y,x,y-5*r);g.fill()
  }
}
let W,H,SH,base,sY,D,dpi,mobile,particles=[]
const grain=document.createElement('canvas')
sun.append(grain)
function texture(){
  const g=size(grain,640,640),random=rng(847)
  const data=g.createImageData(640,640)
  for(let i=0;i<data.data.length;i+=4){
    const v=random()*255
    data.data[i]=data.data[i+1]=data.data[i+2]=v
    data.data[i+3]=random()*110
  }
  g.putImageData(data,0,0)
  for(let i=0;i<7500;i++){
    g.fillStyle='rgba(31,42,63,'+random()*.76+')'
    const s=1+random()*1.8
    g.fillRect(random()*640,random()*640,s,s)
  }
}
texture()
function stars(){
  const random=rng(731),g=size(sky,W,H,dpi)
  particles=[]
  for(let i=0;i<W*H/690;i++){
    let x=random()*W,y=random()*H,a=.17+random()*.66,r=.24+random()**3*.81
    a *= clamp((abs(x/W-.5)-.1)*5+y/H*.7,.21,1)
    const spark=i%61===0
    if(i%6===0||spark)particles.push({x,y,r:r*(spark?1.35:1),a,phase:random()*TAU,dist:random(),spark})
    else star(g,x,y,r,a,false)
  }
}
const nodes=[
 [-.041,.47,2,1],[.057,.358,4.1,1],[.141,.467,2.4,.85],[.22,.35,1.8,.39],[.27,.549,4.6,.96],
 [.105,.625,2.5,.68],[.336,.651,2.2,.77],[-.04,.562,1,.4],[.023,.267,1.3,.52],
 [.672,.598,2.1,.71],[.74,.512,4.4,.93],[.836,.396,2.7,.9],[.922,.45,4.2,.97],[1.04,.284,2.1,.58],[.965,.626,2.4,.92],
 [.796,.658,2.1,.63],[.924,.273,1.9,.55],[1.024,.472,2.3,.7]
]
const pairs=[
 [0,1],[1,2],[2,3],[2,4],[3,4],[4,6],[1,5],[2,5],[5,7],[5,6],[1,8],[0,8],
 [9,10],[10,11],[10,12],[11,12],[11,16],[16,13],[12,13],[12,14],[14,15],[10,15],[9,15],[11,15],[12,17]
]
function network(g,t,mx,my,q){
  g.clearRect(0,0,W,H)
  particles.forEach(p=>{
    const f=sin(p.phase+t*(.37+p.dist*.5))
    star(g,p.x+mx*p.dist*17+f*1.4,p.y+my*p.dist*12+q*H*p.dist*.18+cos(t*.3+p.phase)*2,p.r,p.a*(.78+.22*f),p.spark)
  })
  const p=nodes.map(([u,v,r,a],i)=>{
    const d=r/4,m=mobile?.45:1,sh=(base-.56)*.67
    if(mobile){u=u<.5?u*.82:1-(1-u)*.82;v=v*.78+.18}
    const x=u*W+m*(sin(i*4+t*.23)*10+mx*(15+19*d))
    const y=(v+sh)*H+m*(cos(i*3+t*.32)*10+my*(14+17*d))+q*H*(.24-.16*d)
    return [x,y,r*(mobile?.68:1),a]
  })
  for(let k=0;k<pairs.length;k++){
    const [a,b]=pairs[k], [x,y,,s]=p[a], [X,Y,,v]=p[b]
    const strength=s*v*(mobile?.39:1)
    g.lineWidth=mobile?.62:.9;g.strokeStyle=cold(.48*strength)
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    const f=(t*.088+k*.357)%2.6
    if(f<1 && k%2===0){
      const tr=g.createLinearGradient(x,y,X,Y)
      tr.addColorStop(max(0,f-.18),cold(0));tr.addColorStop(f,cold(.9*strength));tr.addColorStop(min(1,f+.02),cold(0))
      g.strokeStyle=tr;g.lineWidth=1.2;g.stroke()
      star(g,mix(x,X,f),mix(y,Y,f),1.35,strength,false)
    }
  }
  p.forEach(([x,y,r,a],i)=>{
    const major=r>(mobile?2.6:3.7)
    if(major){
      glow(g,x,y,r*6,.27);disc(g,x,y,r*(2.38+.16*sin(t*1.1+i)))
      g.strokeStyle=cold(.42);g.lineWidth=1;g.stroke()
    }
    disc(g,x,y,r);g.fillStyle=cold(.96*a);g.fill()
  })
  // A brief streak crosses the far layer every few seconds.
  const pass=t/9.2%1,dir=Math.floor(t/9.2)%2
  if(pass<.17){
    const f=pass/.17,x=W*((dir?.935:.23)-f*.154),y=H*(.106+.173*f)
    const tr=g.createLinearGradient(x,y,x+88,y-52)
    tr.addColorStop(0,cold(.68*sin(f*Math.PI)));tr.addColorStop(1,cold(0))
    g.strokeStyle=tr;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+88,y-52);g.stroke()
  }
}
const back=document.createElement('canvas'),near=document.createElement('canvas')
surface.before(back);surface.after(near);surface.hidden=true
const layers=[]
// Rows move in world space. Perspective widens the grid near the camera.
// Cache the horizontal harmonics, then phase shift them for every depth slice.
function mesh(canvas,index){
  let w=W*1.18, h=SH, cols=Math.ceil(w/(mobile?6.2:7.8)), rows=mobile?48:59
  const stride=cols+1,N=(rows+1)*stride, x=new Float32Array(N), y=new Float32Array(N)
  canvas.style.cssText='inset:auto auto 0 -9%;width:118%;height:66%;will-change:transform'
  const g=size(canvas,w,h,min(2,dpi))
  const harmonics=[1.13,2.45,4.73,7.32,12.5]
  const phases=[.025,-.95,1.35,2.5,.3]
  const A=harmonics.map(k=>Array.from({length:stride},(_,i)=>cos((i/cols-.5)*1.18*TAU*k)))
  const B=harmonics.map(k=>Array.from({length:stride},(_,i)=>sin((i/cols-.5)*1.18*TAU*k)))
  const alpha=(a)=>'rgba('+(index?'196,216,238,':'210,225,243,')+a+')'
  const gradient=(a,b,c)=>{const q=g.createLinearGradient(0,h*(index?.53:.26),0,h);q.addColorStop(0,alpha(a));q.addColorStop(.58,alpha(b));q.addColorStop(1,alpha(c));return q}
  const lin=gradient(.5,.33,.04), pts=gradient(1,.69,.11), vert=gradient(.56,.27,.06)
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,index?'#07090e':'#090d12')
  shade.addColorStop(.66,index?'#07090bed':'#0a0d11');shade.addColorStop(1,'#070809')
  const envelope=Array.from({length:stride},(_,i)=>clamp(abs((i/cols-.5)*1.18)*3.6))
  const coeff=[0,0,0,0,0],sine=coeff.slice()
  const draw=(t,mx,my)=>{
    const heightFactor=mobile?.57:1
    const speeds=[.17,-.23,.25,-.17,.21]
    const amp=index?[-.051,.039,.021,.009,.004]:[.121,.035,.017,.011,.0045]
    const depth=[2.6,-3.4,4.2,2.9,-3.8]
    const dr=(base-.56)*.83
    for(let j=0;j<=rows;j++){
      const z=j/rows, start=stride*j
      const vertical=(index?.847:mobile?.676:.661)+(index?.29:.415)*z+dr
      const stretch=(1+(index?.25:.18)*z),cx=w*.5+(index?-1:1)*mx*z*W*.029
      for(let l=0;l<5;l++){
        const v=phases[l]+(index?l*.94+.42:0)+depth[l]*z+sin(t*speeds[l]+l*2+.3)*(l===0?.095:.46)
        coeff[l]=amp[l]*cos(v);sine[l]=amp[l]*sin(v)
      }
      for(let i=0;i<=cols;i++){
        const o=start+i
        x[o]=cx+w*(i/cols-.5)*stretch
        const a=coeff[0]*A[0][i]-sine[0]*B[0][i]
        const detail=coeff[1]*A[1][i]-sine[1]*B[1][i]+coeff[2]*A[2][i]-sine[2]*B[2][i]+coeff[3]*A[3][i]-sine[3]*B[3][i]+coeff[4]*A[4][i]-sine[4]*B[4][i]
        const f=envelope[i]
        const offset=(a+detail*(index?1:.16+.84*f)*(mobile?.63:1))*heightFactor
        y[o]=H*(vertical+offset-.34+my*z*.024)
      }
    }
    g.clearRect(0,0,w,h)
    g.beginPath();g.moveTo(0,h)
    for(let i=0;i<=cols;i++)g.lineTo(x[i],y[i])
    g.lineTo(w,h);g.fillStyle=shade;g.fill()
    g.strokeStyle=vert;g.lineWidth=.65
    g.beginPath()
    for(let i=0;i<=cols;i++){
      g.moveTo(x[i],y[i]);for(let o=i+stride;o<N;o+=stride)g.lineTo(x[o],y[o])
    }
    g.stroke()
    for(let j=0;j<=rows;j++){
      const a=j*stride,z=j/rows
      g.globalAlpha=(index?.82:1)*(.75+.25*sin(z*16+.4))
      g.strokeStyle=j?lin:alpha(.86);g.lineWidth=j?.68:1.05
      g.beginPath();g.moveTo(x[a],y[a]);for(let o=a+1;o<a+stride;o++)g.lineTo(x[o],y[o])
      g.stroke()
    }
    g.globalAlpha=index?.67:.9;g.fillStyle=pts
    g.beginPath()
    for(let j=0;j<=rows;j++){
      const s=j%2===0?1.38:1.05
      for(let k=j*stride;k<(j+1)*stride;k++)if(y[k]<h&&x[k]>=0&&x[k]<=w)g.rect(x[k]-.56,y[k]-.56,s,s)
    }
    g.fill();g.globalAlpha=1
  }
  return {canvas,draw}
}
let elapsed=4.4,mouseX=0,mouseY=0,aimX=0,aimY=0,scroll=0,paused=false,last=0,updated=-1000,prevPaint=-1000,visible=true,raf=0
function resize(){
  W=hero.clientWidth;H=hero.clientHeight;if(!W||!H)return
  mobile=W<700;SH=H*.66;dpi=clamp(devicePixelRatio||1,1.45,2)
  base=clamp((intro.offsetTop+intro.offsetHeight)/H+.061,.525,.69)
  D=min(W*(mobile?.52:.238),H*.35)
  sY=base*H+D*.5
  hero.style.setProperty('--sun',D+'px');hero.style.setProperty('--sun-y',sY+'px')
  size(links,W,H,dpi);stars()
  layers.splice(0,2,mesh(back,0),mesh(near,1))
  updated=-9999;draw(0,true)
}
const trans=(el,x,y,s=1)=>el.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+s+')'
function draw(ts,reset=false){
  if(!W||!H)return
  const dt=last?clamp((ts-last)/1000,0,.08):0
  last=ts
  if(!paused&&!reset)elapsed+=dt
  const q=paused?0:clamp(window.scrollY/H)
  const follow=1-Math.exp(-dt*5)
  mouseX=paused?0:mix(mouseX,aimX,follow);mouseY=paused?0:mix(mouseY,aimY,follow)
  const mx=mouseX,my=mouseY,t=elapsed
  scroll=q
  trans(sky,mx*8,my*6+q*H*.44,1.03)
  const sunY=my*10+q*H*.34+3*sin(t*.32)
  for(const [el,f] of [[sun,1],[light,.74]])el.style.transform='translate(-50%,-50%) translate3d('+mx*17*f+'px,'+sunY*f+'px,0) scale('+(1+q*.26)+')'
  trans(intro,0,q*H*.13,1-q*.065)
  // Keep the title centered while changing the focal plane as the camera pans.
  title.style.transform='perspective(1100px) translate3d('+mx*9+'px,'+(my*5-min(q*H*.09,28))+'px,0) rotateX('+(-my*5+q*14)+'deg) rotateY('+(mx*4.4)+'deg) scale('+(1+q*.16)+')'
  title.style.backgroundPosition=(50-mx*40)+'% '+(50+my*28)+'%'
  trans(badge,mx*2.5,my*2-min(q*H*.17,50))

  intro.style.opacity=String(clamp(1-(q-.08)*2.4))
  trans(back,mx*-29+7*sin(t*.27),my*-12+q*H*.114+3*sin(t*.35),1+q*.06)
  trans(near,mx*-57+15*sin(t*.33),my*-23-q*H*.135+6*cos(t*.4),1+q*.17)
  if(reset || ts-prevPaint>(lightweight?96:33)){
    network(ctx(links),t,mx,my,q)
    prevPaint=ts
  }
  if(reset || (!lightweight && ts-updated>(mobile?91:62))){
    for(const layer of layers)layer.draw(t,mx,my)
    updated=ts
  }
}
let lightweight=false, slow=0
function tick(stamp){
  raf=0
  if(paused||document.hidden||!visible)return
  if(last && stamp-last>72 && stamp-last<1200 && ++slow>=4) lightweight=true
  draw(stamp)
  raf=requestAnimationFrame(tick)
}
function refresh(){if(!raf&&!paused&&visible)raf=requestAnimationFrame(tick)}
hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){aimX=e.clientX/W*2-1;aimY=(e.clientY+scrollY)/H*2-1}})
hero.addEventListener('pointerleave',()=>{aimX=aimY=0})
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(hero)
const watch=new ResizeObserver(resize); watch.observe(hero);watch.observe(intro)
document.addEventListener('visibilitychange',refresh)
window.addEventListener('dg-motion',({detail})=>{paused=detail;draw(0,true);refresh()})
refresh()
})()
