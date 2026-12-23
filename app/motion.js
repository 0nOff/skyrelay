// Visual feedback is local, independent of the room's simulation clock.
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
const engineTrail=[]
let pressedAt=-1
function resetMotion(){
 engineTrail.length=0;pressedAt=-1
 $('pad').classList.remove('pressed')
 $('game').classList.remove('boosting')
}
function touchGlow(e,start=false){
 const pad=$('pad'),rect=pad.getBoundingClientRect()
 if(start){pressedAt=clock;pad.classList.add('pressed')}
 pad.style.setProperty('--touch',clip(e.clientX-rect.left,0,rect.width)+'px')
}
function turboHud(s){
 const boost=s.turbo
 if(!boost)return
 const active=s.age<boost.until,bar=$('turbo')
 if(active&&!bar.classList.contains('active')&&tg?.isVersionAtLeast?.('6.1'))
   tg.HapticFeedback?.impactOccurred?.('light')
 $('game').classList.toggle('boosting',active)
 bar.classList.toggle('active',active)
 numText('boostLabel',active?'Скорость +30%':'Форсаж')
 for(let j=0;j<3;j++)bar.children[j+1].classList.toggle('lit',active||j<boost.gems)
 if(active)bar.style.setProperty('--left',100*(boost.until-s.age)/boostSeconds+'%')
}
function speedLines(power){
 if(power<=0||reducedMotion?.matches)return
 g.save()
 for(let j=0;j<30;j++){
   const x=(j%2?1:-1)*(.32+.24*(j*.618%1))*w
   const y=((j*.387+clock*(1.15+.19*(j%4)))%1)*(h+120)-50
   const len=18+j%6*12
   g.globalAlpha=power*(.15+.14*(j%4))
   line([w*.5+x,y,w*.5+x*.957,y-len],j%3?'#d8fbff':'#ffe067',1+j%2)
 }
 g.restore()
}
function flightMotion(s,p,k,home){
 if(home){speedLines(.32+.16*sin(clock*2.7));return}
 const held=drag!==null
 $('pad').classList.toggle('pressed',held)
 const left=s.turbo?.until-s.age,boost=left>0
 const x=px(p.x),y=p.y*h
 if(held)glow(x,y,48*k,'#7bfff667')
 if(reducedMotion?.matches)return
 if(boost)speedLines(clip(left*3))
 else if(s.burst>s.age||s.teams[1].until>s.age)speedLines(.38)
 const tap=(clock-pressedAt)/.26
 if(tap<1){
   g.save();g.globalAlpha=1-tap
   ball(x,y,(16+tap*32)*k,null,'#d7ffff',2.6)
   g.restore()
 }
 // Keep the trail in world coordinates, so it bends with the pilot's last turn.
 if(!engineTrail.length||clock-engineTrail.at(-1).time>.011)
   engineTrail.push({x:p.x,y:p.y,d:s.distance,time:clock})
 while(engineTrail.length&&clock-engineTrail[0].time>.22)engineTrail.shift()
 let u=x,v=y+17*k
 g.save()
 for(let j=engineTrail.length-1;j>=0;j--){
   const a=engineTrail[j],t=(clock-a.time)/.22,fade=1-t
   const xx=px(a.x),yy=(a.y+s.distance-a.d)*h+(17+t*(boost?89:held?37:16))*k
   g.globalAlpha=.66*fade
   line([u,v,xx,yy],boost?'#ff8b21':held?'#45f0ee':'#a2e8ff',k*fade*(boost?24:13))
   line([u,v,xx,yy],boost?'#fff39d':'#d6fffc',k*6*fade)
   u=xx;v=yy
 }
 g.restore()
 if(boost){
   glow(x,y+33*k,62*k,'#ffb81e92')
   for(const side of [-1,1]){
     push(x+side*17*k,y+16*k,k,p.tilt)
     path([-4,0,0,40+8*sin(clock*38),4,0],'#ffaf31')
     path([-2,0,0,27,2,0],'#fff9d6')
     pop()
   }
 }
 if(s.age<p.skim+.46){
   const f=(s.age-p.skim)/.46
   push(x+p.skimSide*25*k,y,k)
   g.globalAlpha=1-f
   for(let j=0;j<5;j++){
     const u=p.skimSide*j*4,v=f*(28+14*j)
     line([u,v,u+2,v+15],'#ffec87',2.4)
   }
   pop()
 }
 const spark=p.spark
 if(spark&&s.age-spark.t<.4){
   const f=(s.age-spark.t)/.4,travel=clip(f*2.7)
   const a=px(spark.x)*(1-travel)+x*travel,b=spark.y*h*(1-travel)+y*travel
   if(travel<1)shard(a,b,k*(1-travel),0)
   g.save();g.globalAlpha=1-f
   for(let j=0;j<9;j++){
     const angle=j*turn/9+f*.42,dist=(10+f*(30+j%3*12))*k
     star(a+cos(angle)*dist,b+sin(angle)*dist,(j%2?5:8)*k,j%3?'#88fff1':'#fff79d')
   }
   g.restore()
 }
}
