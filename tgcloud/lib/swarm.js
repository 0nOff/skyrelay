import {roles,partner,clampX} from './flight.js'
import {inZone,linkZones,sharePrize,touches,aspect,beamRadius,coreRadius,dangerRadius,prizes,buff} from './zones.js'

export const runTime=180
export const mutations=[
 {name:'Поле',need:5,color:'#70fff0',effect:'Кристаллы тянутся ко всем'},
 {name:'Форсаж',need:4,color:'#ff9360',effect:'Стая летит быстрее'},
 {name:'Цепь',need:6,color:'#ffdb5c',effect:'Опыт передаётся по цепи'},
 {name:'Портал',need:3,color:'#dab0ff',effect:'Прыжок на 250 м и двойной урон'},
 {name:'Купол',need:5,color:'#8ec9ff',effect:'Защита всей стаи от камней'}
]
export const evolutions=[
 {name:'Минное поле',ids:[0,3,7],effect:'Камни взрываются при сборе кристаллов'},
 {name:'Огненная стая',ids:[1,5],effect:'Клоны сжигают камни и бьют босса'},
 {name:'Живая сеть',ids:[2,6],effect:'Тросы проводят двойной заряд'},
 {name:'Общий магнит',ids:[0,8],effect:'Магнит помогает всем пилотам'}
]
export const mods=[
 ['Магнит','Подбирай кристаллы издалека',0],
 ['Плазма','Сжигай камни в полёте',1],
 ['Молния','Бей босса и заряжай соседа',2],
 ['Орбита','Лови камни на орбиту для атаки',3],
 ['Пузырь','Щит от удара с восстановлением',4],
 ['Деление','Клоны собирают кристаллы',3],
 ['Трос','Тяни за собой ещё одного пилота',2],
 ['Детонация','Взрывай камни за сбор кристаллов',1],
 ['Симбиоз','Делись магнитом с соседями',0],
 ['Отражение','Повтори умение друга',4]
]
export const course=z=>.5+.14*Math.sin(z*3.1)+.055*Math.sin(z*5.7)
const limit=(v,min,max)=>Math.max(min,Math.min(v,max))
export const clampY=y=>limit(y,.25,.81)
export const laneX=(x,cx)=>limit(x,cx-.273,cx+.273)
export const fieldX=.183,fieldY=.134
export const repairMeters=80
export const boostSeconds=2.5
export const skimMeters=25
// A flick gets a short impulse. Fine adjustments still converge without overshoot.
export function response(p){
 const far=Math.abs(p.to-p.x)>.12||Math.abs(p.toY-p.y)>.12
 return (far?49:31)*(p.role===2?1.32:p.role===7?.79:1)
}
export const fieldDistance=(p,q)=>((p.x-q.x)/fieldX)**2+((p.y-q.y)/fieldY)**2
const seedRand=s=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296)
function addRow(s){
 const z=s.next,n=s.row++,cx=course(z),side=n%2===0?1:-1
 const slot=n%12
 if(s.zones&&n>=5){
   if(slot===4||n===9){
     const item=Math.floor(n/12)%prizes.length
     s.events.push({z,x:cx+(Math.sin(n*.87)>0?-.165:.165),item,mask:0,id:n})
   }
   if(slot===2||slot===7||slot===11){
     const gate=slot===11
     const offset=gate?(Math.floor(n/12)%2?-.106:.106):0
     s.events.push({z,x:cx+offset,gate,mine:!gate,mask:0,id:n,through:0})
     s.next+=.165
     return
   }
 }
 const rock=s.zones?n===4||n>6&&(slot===0||slot===5):n>6&&n%3===1
 const x=s.zones&&n<3?.50+n*.096:s.zones&&n===4?.5:rock?cx+side*(.04+seedRand(s)*.13):cx+.12*Math.sin(n*.87)
 s.events.push({z,x,rock,mask:0,id:n})
 s.next+=.165
}
export function createFlock(crew,seed=Math.floor(Math.random()*4294967296),cover=false){
 const pilots=crew.map(({role,bot},id)=>{
   const formation=bot||(cover&&id!==0)
   const y=formation?.29+((id-1)%5)*.113:.655
   const x=course(.65-y)+(formation?(Math.floor((id-1)/5)-1.5)*.105:0)
   return {id,role,bot,x,y,to:x,tilt:0,charge:.16,until:0,hits:0,uses:0,level:0,xp:0,need:6,
    items:Array(10).fill(0),evo:0,offer:null,nextPick:0,last:-1,dmg:0,shield:0,stones:0,stun:0,link:-1,guard:0,blink:0,nextCast:3.3+id*.43,flame:0}
 })
 const s={pilots,cover,zones:cover==='zones',events:[],teams:mutations.map(()=>({count:0,until:0,times:0})),row:0,next:.15,age:0,meters:0,
   distance:0,hearts:100,done:false,seed,crystals:0,boss:null,bosses:0,stage:0,chain:0,burst:0,flash:0,fx:[],msg:'Собирай кристаллы',msgEnd:3}
 if(cover){
   for(const p of pilots)Object.assign(p,{toY:p.y,hp:1,repairs:0,helper:-1})
   if(s.zones){
     s.formations=0;s.bossDamage=0
     s.turbo={gems:0,until:0,runs:0}
     for(const p of pilots)Object.assign(p,{bonuses:0,members:0,buffs:0,leech:-1,taken:0})
   }
   const first=pilots.find(p=>p.bot)
   if(first){
     s.sos=first.id
     Object.assign(first,{x:s.zones?.67:.47,y:s.zones?.44:.36,hp:.25})
   }
 }
 while(s.next<1.15)addRow(s)
 return s
}
function note(s,msg,len=1.6){
 s.msg=msg;s.msgEnd=s.age+len
}
function fx(s,p,color){s.fx.push({x:p.x,y:p.y,t:s.age,c:color})}
// Overlapping fields use one helper, so a packed formation cannot multiply the bonus.
function linkCircles(s){
 const helpers=s.pilots.filter(p=>!p.bot)
 for(const q of s.pilots){
   let best=1,helper=null
   for(const p of helpers){
     if(p===q)continue
     const d=fieldDistance(p,q)
     if(d<=best){best=d;helper=p}
   }
   // A wounded solo pilot can also drift into the formation to get repairs.
   if(!helper&&!q.bot&&q.hp<1)helper=s.pilots.find(p=>p.bot&&p.hp===1&&fieldDistance(p,q)<=1)
   q.helper=helper?.id??-1
 }
}
export function support(s,dt,regen=.055){
 if(s.zones)linkZones(s)
 else linkCircles(s)
 for(const q of s.pilots){
   if(q.hp>=1)continue
   const helper=s.pilots[q.helper]
   q.hp=Math.min(1,q.hp+dt*(q.buffs&buff.repair?2.04:helper?.68:regen))
   if(q.hp<1)continue
   if(s.sos===q.id)s.sos=null
   if(!helper)continue
   helper.repairs++
   s.meters+=repairMeters
   helper.rescued=q.id;helper.repaired=s.age
   helper.xp=Math.min(helper.need+1,helper.xp+3)
   q.stun=0
   fx(s,q,'#87ffc2')
 }
}
function hurt(s,p,n){
 if(!s.boss)return
 const boost=p.helper>=0&&p.hp===1?2:1
 const damage=Math.min(Math.max(0,s.boss.hp-(s.boss.locks>0?s.boss.max*.35:0)),n*(p.bot?.26:1)*(s.teams[3].until>s.age?2:1)*boost)
 p.dmg+=damage;s.boss.hp-=damage
 if(!s.boss.hp){
   s.boss=null;s.bosses++;s.meters+=550;s.hearts=Math.min(100,s.hearts+15)
   s.burst=s.age+1.5;note(s,'Босс повержен! +550 м',2.4)
 }
}
function offer(s,p){
 const first=p.level===0&&!p.bot
 const a=first?0:Math.floor(seedRand(s)*mods.length)
 let b=first?1:Math.floor(seedRand(s)*(mods.length-1))
 if(!first&&b>=a)b++
 p.offer={a,b,end:s.age+(p.bot?.7+seedRand(s)*3.3:3.4)}
}
export function pickModule(s,id,side){
 const p=s.pilots[id],o=p.offer
 if(!o||s.done||(side!==0&&side!==1))return false
 const item=side?o.b:o.a,group=mods[item][2],team=s.teams[group],type=mutations[group]
 p.offer=null;p.xp=Math.max(0,p.xp-p.need);p.level++;p.items[item]++
 p.need=Math.min(17,9+Math.floor(p.level/3));p.nextPick=s.age+8.1
 p.last=item;p.changed=s.age
 for(const [i,e] of evolutions.entries()){
   if(!(p.evo&1<<i)&&e.ids.every(j=>p.items[j])){
     p.evo|=1<<i;p.evolved=i;p.unlocked=s.age
     if(i===3)s.magnet=true
   }
 }
 if(item===4)p.shield=1
 if(item===8)for(const j of [1,19])s.pilots[(id+j)%20].aura=s.age+16
 team.count++
 if(team.count>=type.need){
   team.count-=type.need;team.times++;team.until=s.age+[6,4.5,6,3,5][group]
   s.chain++;s.lastGroup=group;s.lastPilot=id;s.mutated=s.age
   if(group===3){s.meters+=250;s.burst=s.age+1}
 }
 return true
}
function collect(s,p,e){
 if(s.zones&&!p.bot){
   p.spark={t:s.age,x:e.x,y:.65+s.distance-e.z}
   // Each crystal fuels the shared engine once. Everyone can still earn XP.
   const boost=s.turbo
   if(!e.used){
     e.used=true
     if(s.age>=boost.until&&++boost.gems===3){
       boost.gems=0;boost.runs++;boost.until=s.age+boostSeconds;boost.pilot=p.id
     }
   }
 }
 const star=p.star>s.age?2:1
 p.hits++;s.crystals++;p.xp=Math.min(p.need+1,p.xp+star*(p.buffs&buff.xp?2:1))
 if(p.leech>=0){
   const q=s.pilots[p.leech]
   q.xp=Math.min(q.need+1,q.xp+.35)
 }
 const a=p.items
 s.meters+=(p.bot?.32:6)*(p.role===7&&p.until>s.age?2:1)*star*(p.buffs&buff.meters?3:1)
 if(a[2]||a[6]||s.teams[2].until>s.age){
   for(let j=1;j<=Math.min(1+a[6],4);j++){
     const q=s.pilots[(p.id+j)%20]
     q.xp=Math.min(q.need+1,q.xp+.12+.06*a[2]);q.charge=Math.min(1,q.charge+(p.evo&4?.036:.018))
   }
 }
 if((p.evo&1)&&p.stones){
   s.meters+=p.stones*9;hurt(s,p,p.stones*9);p.stones=0;p.boom=s.age+.4
 }
 if(a[7]&&p.hits%Math.max(2,6-a[7])===0){
   const r=s.events.find(e=>e.rock&&!e.gone&&e.z>s.distance+.65-p.y&&e.z<s.distance+1.05)
   if(r){if(!p.bot)r.gone=true;else r.mask|=1<<p.id;s.meters+=p.bot?1:14;p.boom=s.age+.4}
 }
 hurt(s,p,1+a[2]+Math.min(3,a[5]))
 if(!p.bot){fx(s,p,'#77fff0');p.blink=s.age+.14}
}
function collide(s,p,r){
 const a=p.items,live=p.until>s.age
 if(p.buffs&(r.gate?buff.phase:buff.armor))return r.gate?'Крылья Фантома':'Щит Тарана'
 if((p.evo&1)&&r.rock){p.stones++;return 'Минное поле'}
 if(live&&p.role===2){s.meters+=30;hurt(s,p,5);return 'Фаза +30 м'}
 if(!r.gate&&(live&&p.role===1||r.rock&&a[1]&&p.flame<=s.age)){
   if(!p.bot)r.gone=true;p.flame=s.age+5/Math.max(1,a[1]);s.meters+=p.bot?1:18;hurt(s,p,p.evo&2?9:3);return live&&p.role===1?'Таран +18 м':'Плазма +18 м'
 }
 if(r.rock&&a[3]&&p.stones<a[3]*2){p.stones++;return 'Захват на орбиту'}
 if(r.rock&&s.teams[4].until>s.age)return 'Купол стаи'
 if(r.rock&&live)return 'Защита умения'
 if(p.guard>s.age)return 'Щит союзника'
 if(p.stun>s.age)return 'Защита после удара'
 if(p.bubble){p.bubble=false;return 'Щит Матрёшки'}
 if(r.rock&&p.shield){p.shield=0;p.refill=s.age+15/Math.max(1,a[4]);return 'Пузырь'}
 p.stun=s.age+1.1;p.damage=s.age;p.charge*=r.mine?0:.45
 if(s.cover&&(!p.bot||!r.damagedBot)){
   p.hp=.35
   if(p.bot){r.damagedBot=true;p.fallBack=r.id%2===0}
 }
 const damage=p.bot?(r.gate?.066:r.mine?.14:.18):s.zones?3/Math.sqrt(s.players):3
 loseHull(s,damage,p.id)
 return ''
}
function loseHull(s,amount,source){
 const before=s.hearts
 s.hearts=Math.max(0,s.hearts-amount)
 if(!s.zones)return
 if(source<0)s.bossDamage+=before-s.hearts
 else s.pilots[source].taken+=before-s.hearts
 const loss=Math.ceil(before)-Math.ceil(s.hearts)
 if(loss){
   if(source>=0&&s.pilots[source].bot){
     const prev=s.botLoss
     s.botLoss={loss:loss+(prev&&s.age-prev.t<1.4?prev.loss:0),t:s.age}
   }else s.hull={loss,source,t:s.age}
 }
}
function zoneContact(s,p,e,d,fromX,fromD){
 const hit=touches(e,fromX-(e.oldX??e.x),fromD,p.x-e.x,d)
 if(!hit){
   if(e.rock&&!p.bot&&!(e.rewarded&1<<p.id)){
     // Wait until the entire cabin clears the rock. Never mark it as hit.
     const bit=1<<p.id,clear=(coreRadius+dangerRadius(e))/aspect
     if(touches(e,fromX-e.x,fromD,p.x-e.x,d,.026))e.near|=bit
     if(d>clear)e.near&=~bit
     if((e.near&bit)&&fromD>=-clear&&d< -clear){
       e.rewarded|=bit;s.meters+=skimMeters
       p.skim=s.age;p.skimSide=e.x>p.x?1:-1
     }
   }
   if(!e.gate||d>-(coreRadius+beamRadius)/aspect)return
   if(fromD<-.095||d>fromD)return
   passGate(s,p,e)
 }
 e.mask|=1<<p.id
 const before=s.hearts,charge=p.charge
 const reason=hit?collide(s,p,e):'Чистый проход'
 if(p.bot)return
 const kind=e.gate?'Лазер':e.mine?'Мина':'Камень'
 p.contact={t:s.age,kind,reason,loss:Math.round((before-s.hearts)*10)/10,px:p.x,py:p.y,
   from:Math.round(charge*100),to:Math.round(p.charge*100),x:e.x-p.x,d,gate:!!e.gate,mine:!!e.mine}
 if(hit&&!reason)p.lastHit=p.contact
}
export const gateTarget=14,gateBonus=140
function passGate(s,p,e){
 e.through++
 if(!p.bot){s.meters+=25;p.passed=s.age;e.player=true}
 if(e.player&&e.through>=gateTarget&&!e.paid){
   e.paid=true
   s.formations++
   s.meters+=gateBonus;s.formationTime=s.age
   fx(s,p,'#ffe784')
 }
}
export function castFlock(s,id){
 const p=s.pilots[id]
 if(s.done||p.charge<1||p.until>s.age||p.offer)return false
 p.charge=0;p.until=s.age+roles[p.role].time;p.uses++
 if(s.cover&&!p.bot){
   p.saved=0
   for(const ally of s.pilots)if(ally!==p&&(s.zones?inZone(p,ally,s.age):fieldDistance(p,ally)<=1)){
     ally.guard=Math.max(ally.guard,s.age+3)
     p.saved++
   }
   p.pulse=s.age
 }
 const q=s.pilots.find(v=>v.role===partner(p.role))||s.pilots[(id+1)%20]
 p.link=q.id
 if(!p.bot&&q.bot&&q.charge===1&&!q.offer){q.charge=0;q.until=s.age+roles[q.role].time;q.uses++;q.link=id}
 const paired=q.until>s.age&&q.role===partner(p.role)
 if(paired){s.meters+=20;p.combo=s.age+1.05}
 if(p.role===1&&(!s.zones||!p.bot))for(const r of s.events){
   if(r.rock&&!r.gone&&r.z>s.distance&&r.z<s.distance+.68){r.gone=true;s.meters+=22}
 }
 if([3,5,7].includes(p.role))q.guard=Math.max(q.guard,p.until)
 if(p.role===6)q.charge=Math.min(1,q.charge+.55)
 if(p.role===4){p.pull=p.until;q.pull=p.until}
 if(s.boss&&!p.bot&&s.boss.locks>0){
   s.boss.locks--;s.boss.crack=s.age+.35
   note(s,s.boss.locks?'Броня треснула!':'Броня сбита!',1.2)
 }
 if(p.role===5)p.volley=s.age+1.1
 if(p.items[9]){p.copy=q.role;p.guard=Math.max(p.guard,p.until);q.xp+=p.items[9];if(q.role===4||q.role===3)p.pull=p.until;if(q.role===0||q.role===6)s.burst=s.age+.9;if(q.role===1||q.role===5)hurt(s,p,8);if(q.role===7||q.role===2)s.meters+=9}
 if(p.role===0||p.role===6)s.burst=Math.max(s.burst,s.age+(p.bot?.18:1.6))
 hurt(s,p,(p.bot?2:54)+p.stones*4+(paired?4:0)+p.items[9]*2)
 p.stones=0
 if(!p.bot)fx(s,p,'#ffe875')
 return true
}
// Intersect the interval where the cabin passes the pickup row with its reach.
function sweptPickup(x0,x1,d0,d1,reach,depth){
 if(d0===d1)return Math.abs(d0)<depth&&Math.min(x0,x1)<reach&&Math.max(x0,x1)>-reach
 const f=limit((-depth-d0)/(d1-d0),0,1),g=limit((depth-d0)/(d1-d0),0,1)
 if(f===g)return false
 const u=x0+(x1-x0)*f,v=x0+(x1-x0)*g
 return Math.min(u,v)<reach&&Math.max(u,v)>-reach
}
function move(s,p,dt,travel){
 const oldY=p.y
 const manual=s.zones&&!p.bot,rate=manual?response(p):9
 const active=p.until>s.age,live=active?p.role:-1
 const injured=p.bot&&p.hp<1,training=injured&&s.sos===p.id&&s.age<7
 let dest=p.bot?.29+((p.id-1)%5)*.113:s.cover?p.toY:.655
 if(live===0)dest-=.16
 if(live===5)dest-=p.volley>s.age?0:.15
 if(live===6)dest+=p.until-s.age<.6?-.15:.025
 if(injured)dest=training?(s.zones?.44:.36):p.fallBack?.81:.34
 if(s.cover)dest=clampY(dest)
 p.y+=(dest-p.y)*(1-Math.exp(-dt*(injured?1.5:rate)))
 const z=s.distance+.65-p.y,cx=course(z),a=p.items
 let next=p.to
 if(p.bot){
   const goal=s.events.find(e=>e.z>z+.012&&!e.gone&&e.item==null)
   const wiggle=Math.sin(p.id*73+s.age*1.65)
   const wing=(Math.floor((p.id-1)/5)-1.5)*.059
   if(goal){
     const dir=goal.x<course(goal.z)?1:-1
     next=goal.rock||goal.mine?course(goal.z)+dir*.081+wing:goal.x+wing+wiggle*.07
     if(p.offer)next=cx+(p.offer.a%2?1:-1)*.14
   }
 }
 const before=p.x
 if(live===6||live===7)next=s.pilots[p.link].x
 if(injured)next=training?(s.zones?.67:.47):cx+(p.id%2?-.12:.12)
 const speed=manual?(p.stun>s.age?rate*.60:rate):p.stun>s.age?3:p.role===7?5.7:p.bot?6.8:p.role===2?28:15
 p.x+=(next-p.x)*(1-Math.exp(-dt*speed))
 p.x=laneX(p.x,cx)
 p.tilt+=(limit((p.x-before)*.31/dt,-.45,.45)-p.tilt)*(1-Math.exp(-dt*(manual?22:10)))
 const chargeRate=p.hp<1?.5:p.buffs&buff.charge?2:p.helper>=0?1.5:1
 if(!active)p.charge=Math.min(1,p.charge+dt*chargeRate*(p.bot?.186:p.stun>s.age?.13:.315))
 if(a[4]&&!p.shield&&s.age>=p.refill)p.shield=1
 if(p.bot&&!p.offer&&p.charge>=1&&s.age>p.nextCast){castFlock(s,p.id);p.nextCast=s.age+8+seedRand(s)*5}
 const extra=(s.magnet?.018:0)+(s.teams[0].until>s.age?.037:0)+(p.aura>s.age?.064:0)+(p.pull>s.age?.21:0)+(p.buffs&buff.magnet?.125:0)
 const reach=Math.min(.32,.078+extra+.041*Math.min(3,a[0])+.013*a[6]+.015*a[8]+(live===3?.085:0))
 for(const e of s.events){
   const d=e.z-z,fromD=d+travel+oldY-p.y
   const sweep=manual||s.zones&&(e.rock||e.mine||e.gate)
   if(d>.082&&(!s.zones||fromD>.082))break
   const bit=1<<p.id
   if(e.gone||e.mask&bit)continue
   if(sweep?Math.max(d,fromD)<-.095:d<-.095||d>.082)continue
   const dx=Math.abs(p.x-e.x)
   if(e.item!=null){
     if(!p.bot&&sweptPickup(before-e.x,p.x-e.x,fromD,d,.083,.055)){
       e.mask|=bit;sharePrize(s,p,e.item);fx(s,p,prizes[e.item].color)
     }
   }else if(e.rock||e.mine||e.gate){
     if(s.zones)zoneContact(s,p,e,d,before,fromD)
     else if(d<=0){
       e.mask|=bit
       if(dx<(a[1]&&a[5]?.152:.075))collide(s,p,e)
     }
   }else{
     const radius=reach+Math.min(.135,.057*a[5])
     if(manual?sweptPickup(before-e.x,p.x-e.x,fromD,d,radius,.082):dx<radius){
       e.mask|=bit;collect(s,p,e)
     }
   }
 }
 if(!p.offer&&p.xp>=p.need&&s.age>=p.nextPick&&(!s.zones||s.age>=12))offer(s,p)
 if(p.offer&&p.offer.end<=s.age){
   const right=p.bot?seedRand(s)>.5:p.x>.5
   pickModule(s,p.id,right?1:0)
 }
}
export function stepFlock(s,dt){
 if(s.done||dt<=0)return
 s.age+=dt
 if(s.zones)s.players=Math.max(1,s.pilots.filter(p=>!p.bot).length)
 const bossTime=s.stage===0?90:154
 if(s.stage<2&&!s.boss&&s.age>=bossTime){
   s.stage++
   const hp=Math.round((s.stage===1?815:1370)*(s.zones?1+.38*(s.players-1):1))
   s.boss={hp,max:hp,locks:s.stage+1,start:s.age,end:s.stage===1?111:180,hit:s.age+5}
 }
 if(s.boss&&s.age>=s.boss.hit){
   loseHull(s,s.teams[4].until>s.age?2:7,-1)
   s.flash=s.age+.29;s.boss.hit+=5
 }
 if(s.boss&&s.age>=s.boss.end){
   loseHull(s,18,-1)
   if(s.stage===1)s.boss=null
 }
 const pace=s.zones?Math.min(1,.54+s.age*.023):1
 const turbo=s.turbo?.until>s.age
 const speed=(.265+.00066*s.age)*pace*(s.teams[1].until>s.age?1.19:1)*(s.burst>s.age?1.34:1)*(turbo?1.30:1)
 s.distance+=dt*speed;s.meters+=dt*speed*96
 while(s.next<s.distance+.86)addRow(s)
 while(s.events[0].z<s.distance-.53)s.events.shift()
 if(s.zones){
   for(const e of s.events)if(e.mine){e.oldX=e.x;e.x=course(e.z)+.193*Math.sin(3*s.age+e.id)}
 }
 for(const p of s.pilots)move(s,p,dt,dt*speed)
 if(s.cover)support(s,dt)
 s.fx=s.fx.filter(v=>s.age-v.t<.37)
 s.done=s.age>=runTime-1e-8||s.hearts<=0
 s.won=s.done&&s.hearts>0&&s.stage===2&&!s.boss
}

