// The same simulation drives the offline game and the local room.
export const roles=[
 {name:'Рогатка',tip:'Натяни трос в следе друга и отпусти палец. Ты обгонишь всю стаю.',time:2.1},
 {name:'Таран',tip:'Отпусти палец и пробей путь сквозь астероиды. За каждый обломок получишь 40 м.',time:1.9},
 {name:'Фантом',tip:'Уходи в фазу. В ней можно лететь прямо сквозь камни за бонусные метры.',time:2.5},
 {name:'Буксир',tip:'Подхвати друга тросом и протащи через кольца. Особенно выгодно с Грузом.',time:2.8},
 {name:'Чёрная дыра',tip:'Закрути друзей на орбите и выстрели ими вперёд. Вихрь захватывает кольца.',time:2.6},
 {name:'Матрёшка',tip:'Спрячь друзей внутри корпуса. Через секунду выпусти обе ракеты залпом.',time:2.5},
 {name:'Паразит',tip:'Пристыкуйся к другу как второй двигатель. Разгони его и отстрелись вперёд.',time:2.4},
 {name:'Мёртвый груз',tip:'Ты тяжёлый и медленный. Зацепись за друга и удвой награду за общие кольца.',time:3}
]
export const combos=[
 {pair:[0,4],name:'Орбитальная пушка',text:'Вихрь разгоняет всю тройку'},
 {pair:[1,6],name:'Двойной форсаж',text:'Двойная награда за камни'},
 {pair:[2,5],name:'Флот призраков',text:'Сквозь скалы летят все трое'},
 {pair:[3,7],name:'Ценный груз',text:'Общие кольца стоят втрое дороже'}
]
export const match=r=>combos.findIndex(c=>c.pair.includes(r))
export function partner(r){
 const [a,b]=combos[match(r)].pair
 return r===a?b:a
}
export const duration=35,tail=.65
const gap=.465,first=.467
export const clampX=x=>Math.min(.93,Math.max(.07,x))
export const center=z=>.5+.195*Math.sin(z*3.35-.32)+.078*Math.sin(z*5.56+.61)
export const depth=(s,p)=>s.distance+tail-p.y
export const active=(s,r)=>s.pilots.find(p=>p.role===r&&p.until>s.age)
export const boost=(s,i)=>s.combo===i&&s.comboEnd>s.age
export function wake(s,z){
 const rock=s.events.find(r=>!r.gate&&Math.abs(z-r.z)<gap*.5)
 if(!rock||rock.gone)return center(z)
 const dodge=Math.max(0,.15-Math.abs(rock.offset))
 const bend=.5+.5*Math.cos(Math.PI*2*(z-rock.z)/gap)
 return clampX(center(z)-Math.sign(rock.offset)*dodge*bend)
}
export function createFlight(crew){
 const events=[]
 for(let i=0;i<60;i++){
   const z=first+i*gap
   events.push({z,x:center(z),gate:true,portal:i%6===4,seen:0,hits:0})
   const offset=[.155,-.054,-.168,.148,.037,-.14,.064][i%7]
   events.push({z:z+gap*.5,x:center(z+gap*.5)+offset,offset,seen:0})
 }
 const pilots=crew.map(({role,bot},id)=>{
   const y=tail-id*.175,x=center(tail-y)
   return {id,role,bot,x,y,to:x,tilt:0,charge:0,until:0,hits:0,uses:0,link:-1}
 })
 return {age:0,distance:0,meters:0,hearts:4,pairs:0,warps:0,chain:0,combo:-1,comboEnd:0,warp:0,
  msg:'Веди ракету по следу',msgEnd:1.6,flash:0,done:false,pilots,events,fx:[]}
}
function note(s,msg,len=1){
 s.msg=msg;s.msgEnd=s.age+len
}
function spark(s,x,y,tint){s.fx.push({x,y,tint,at:s.age})}
function smash(s,r){
 r.gone=true;s.meters+=boost(s,1)?80:40
 spark(s,r.x,tail+s.distance-r.z,'#ffb26a')
}
function fire(s,p,ally){
 p.charge=0;p.uses++;p.until=s.age+roles[p.role].time
 p.link=ally?.id??(p.id+1)%3
 spark(s,p.x,p.y,'#ffdb68')
}
export function launch(s,id){
 const p=s.pilots[id]
 if(s.done||p.charge<1||p.until>s.age)return false
 const mate=s.pilots.find(q=>q.role===partner(p.role))
 fire(s,p,mate)
 if(mate?.bot&&mate.charge===1)fire(s,mate,p)
 if(mate&&mate.until>s.age){
   s.combo=match(p.role);s.comboEnd=s.age+2.35;s.chain++;s.meters+=110
   note(s,combos[s.combo].name+'! +110 м',1.85)
 }else if(!p.bot)note(s,roles[p.role].name+'!',1)
 if(active(s,1)){
   for(const r of s.events){
     if(!r.gate&&!r.gone&&r.z>=s.distance&&r.z<s.distance+1.02)smash(s,r)
   }
 }
 return true
}
function contact(s,r,p){
 const bit=1<<p.id
 if(r.gone||(r.seen&bit)||r.z>depth(s,p))return
 r.seen|=bit
 const dx=Math.abs(p.x-r.x)
 const phase=p.role===2&&p.until>s.age||boost(s,2)
 if(r.gate){
   if(dx<.105||p.locked||boost(s,0)||boost(s,3)){
     p.hits++;r.hits++;spark(s,p.x,p.y,r.portal?'#ffcdff':'#ffe976')
   }
   if(r.seen===7){
     r.gone=true
     if(r.hits>=2){
       s.pairs++
       if(r.portal){
         s.warps++;s.warp=s.age+1;s.meters+=240;s.hearts=Math.min(4,s.hearts+1)
         note(s,'Червоточина! +240 м',1.2)
       }else{
         const n=(r.hits===3?60:24)*(boost(s,3)?3:active(s,7)?2:1)
         s.meters+=n
         if(s.age>s.msgEnd)note(s,(r.hits===3?'Втроём':'Вдвоём')+'! +'+n+' м',.65)
       }
     }
   }
   return
 }
 if(dx>.095)return
 if(active(s,1)){smash(s,r);return}
 if(phase){
   s.meters+=64;spark(s,p.x,p.y,'#dec1ff')
   if(s.age>s.msgEnd)note(s,'Сквозь камень! +64 м',.7)
   return
 }
 if(p.locked||p.role===0&&p.until>s.age)return
 r.gone=true;s.hearts--;s.flash=s.age+.29
 spark(s,p.x,p.y,'#ff634a')
 note(s,'Удар! −1 жизнь',.8)
}
// Powers alter the same formation. Carried ships still count at every gate.
function formation(s,dt){
 const hole=active(s,4),pod=active(s,5),tug=active(s,3),engine=active(s,6)
 const age=s.age
 for(const p of s.pilots){
   const on=p.until>age,remaining=p.until-age
   const x0=p.x
   let y=tail-p.id*.175,follow=null,offset=0
   p.locked=false;p.hidden=false
   if(p.role===0)y+=.055*p.charge
   if(on&&p.role===0)y-=.38*Math.min(1,remaining*2.7)
   if(on&&p.role===3)y=.43
   if(tug&&tug.link===p.id){
     y=.62;follow=tug; p.locked=true
   }
   if(on&&(p.role===6||p.role===7)){
     follow=s.pilots[p.link];p.locked=true
     y=Math.min(.77,tail-follow.id*.175+(p.role===6?.084:.165))
     if(p.role===6&&remaining<.7){follow=null;y=.22}
   }
   if(engine&&engine.link===p.id)y-=.065
   if(hole){
     y=.47;p.locked=true
     if(p!==hole){
       const angle=6.9*(2.6-(hole.until-age))+(p.id===(hole.id+1)%3?0:Math.PI)
       offset=.143*Math.cos(angle);y+=.136*Math.sin(angle)
       if(hole.until-age<.54){y=.21+.08*p.id;offset*=.4}
     }
   }
   if(pod){
     y=.47;p.locked=true
     if(p!==pod){
       p.hidden=pod.until-age>1.3
       if(!p.hidden){y=.257;offset=p.id===(pod.id+1)%3?.116:-.116}
     }
   }
   p.y+=(Math.max(.18,y)-p.y)*(1-Math.exp(-dt*12))
   const z=depth(s,p),curve=center(z),path=wake(s,z)
   let x=p.bot?path:p.to
   if(follow)x=follow.x*.48+path*.52
   if(hole||pod)x=curve+offset
   else if(on&&p.role===0&&!p.held)x=path
   const speed=p.locked?27:p.bot?32:p.role===7?4.8:p.role===2?31:16
   p.x+=(x-p.x)*(1-Math.exp(-dt*speed))
   p.x=Math.min(curve+.15,Math.max(curve-.15,p.x))
   p.tilt+=(Math.min(.53,Math.max(-.53,(p.x-x0)/dt*.37))-p.tilt)*(1-Math.exp(-dt*13))
   p.drafting=Math.abs(p.x-path)<.11
   if(!on&&(p.drafting||p.bot||p.role===7)){
     p.charge=Math.min(1,p.charge+dt*(p.bot?.84:.62))
   }
 }
}
export function advanceFlight(s,dt){
 if(s.done||dt<=0)return
 s.age+=dt
 const speed=(.268+s.age*.0036)*(boost(s,0)?2.23:active(s,0)?1.7:active(s,6)?1.5:s.age<s.warp?1.6:1)
 s.distance+=dt*speed;s.meters+=dt*speed*119
 formation(s,dt)
 for(const p of s.pilots){
   if(!p.bot||p.charge<1)continue
   const linked=s.pilots.some(q=>!q.bot&&q.role===partner(p.role))
   if(!linked&&s.age>4+p.id*1.1+p.uses*7)launch(s,p.id)
 }
 for(const r of s.events){
   const y=tail+s.distance-r.z
   if(y<.15)break
   if(y>.83||r.gone)continue
   for(const p of s.pilots)contact(s,r,p)
   if(s.hearts<1)break
 }
 s.fx=s.fx.filter(v=>s.age-v.at<.46)
 s.done=s.hearts<=0||s.age>=duration-1e-8
}

