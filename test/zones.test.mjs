import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createFlock,stepFlock,castFlock,pickModule,gateTarget,gateBonus} from '../tgcloud/lib/swarm.js'
import {roleFields,inZone,sharePrize,linkZones,prizes,buff,touches,aspect,coreRadius,dangerRadius,clearGap} from '../tgcloud/lib/zones.js'
import {party} from '../party.mjs'

const crew=Array.from({length:20},(_,i)=>({bot:i!==0,role:i%8,name:'p'+i,title:'Пилот'}))
const game=()=>createFlock(crew,22,'zones')
const tick=(s,n=1)=>{for(let i=0;i<n&&!s.done;i++)stepFlock(s,1/60)}
const place=(q,x,y)=>Object.assign(q,{x,to:x,y,toY:y})

test('Белый круг кабины и красный край препятствия определяют контакт с любой стороны',()=>{
 for(const e of [{rock:true},{mine:true}]){
   const r=coreRadius+dangerRadius(e)
   for(const direction of [1,-1]){
     const outside=direction*(r+.0001),inside=direction*(r-.0001)
     assert.ok(!touches(e,outside,-.04,outside,.04))
     assert.ok(touches(e,inside,-.04,inside,.04))
     assert.ok(!touches(e,-.12,outside/aspect,.12,outside/aspect))
     assert.ok(touches(e,-.12,inside/aspect,.12,inside/aspect))
   }
 }
 for(const x of [clearGap,-clearGap]){
   assert.ok(!touches({gate:true},x*.99,.03,x*.99,-.03))
   assert.ok(touches({gate:true},x*1.01,.03,x*1.01,-.03))
 }
})

test('Плазма и Деление не расширяют кабину. Удар, защита и урон стае различимы',()=>{
 for(const [offset,shield] of [[.11,false],[.08,false],[.08,true]]){
   const s=game(),p=s.pilots[0]
   place(p,.5,.65)
   p.items[1]=p.items[5]=1;p.flame=5;p.charge=1
   if(shield)p.guard=1
   const e={z:.002,x:p.x+offset,rock:true,mask:0}
   s.events=[e];s.next=2
   tick(s)
   if(offset>.10){assert.equal(p.contact,undefined);continue}
   if(shield){
     assert.equal(p.contact.reason,'Щит союзника')
     assert.equal(p.contact.loss,0)
     assert.equal(p.taken,0)
     assert.equal(p.lastHit,undefined)
   }else{
     assert.equal(p.lastHit.kind,'Камень')
     assert.equal(p.taken,3)
     assert.deepEqual([p.lastHit.loss,p.lastHit.from,p.lastHit.to],[3,100,45])
     assert.equal(s.hull.source,0)
   }
   assert.ok(e.mask&1)
 }
})

test('В начале полёта можно уклониться. Урон по ботам не записывается пилоту',()=>{
 for(const dodge of [false,true]){
   const s=game(),p=s.pilots[0]
   tick(s,150)
   if(dodge)p.to=.73
   tick(s,165)
   assert.ok(s.botLoss.loss>0)
   const total=s.bossDamage+s.pilots.reduce((sum,q)=>sum+q.taken,0)
   assert.ok(Math.abs(100-s.hearts-total)<1e-8)
   assert.equal(p.taken,dodge?0:3)
   assert.equal(p.lastHit?.kind,dodge?undefined:'Камень')
 }
})

test('Удар босса снижает общую прочность отдельно от потерь пилотов',()=>{
 const s=game()
 s.boss={hp:100,max:100,locks:1,hit:0,end:10}
 tick(s)
 assert.equal(s.bossDamage,7)
 assert.equal(s.hearts,93)
 assert.ok(s.pilots.every(p=>p.taken===0))
})

test('У восьми ролей есть своя геометрия, включая отверстие в кольце и разрыв между лучами',()=>{
 const samples=[
  [0,14,0,-12],[0,-13,0,10],[-26,0,0,-14],[0,29,11,12],
  [17,0,0,0],[6,5,16,0],[17,-17,0,-17],[22,-15,22,0]
 ]
 assert.equal(roleFields.length,samples.length)
 for(const [role,[x,y,u,v]] of samples.entries()){
   const p={role,x:.5,y:.5}
   const has=(a,b)=>inZone(p,{x:p.x+a/100,y:p.y+b/100},1)
   assert.ok(has(x,y),roleFields[role].name)
   assert.ok(!has(u,v),roleFields[role].name)
 }
})

test('Бонус делится только с пилотами в зоне на момент подбора',()=>{
 const s=game(),[p,q,r]=s.pilots
 place(p,.5,.3);place(q,.5,.43);place(r,.5,.58)
 assert.ok(!inZone(p,r,0))
 sharePrize(s,p,0)
 assert.equal(q.wide,6)
 assert.equal(r.wide,undefined)
 assert.ok(inZone(p,r,0)&&!inZone(p,r,6))
 place(r,.5,.25)
 sharePrize(s,p,1);sharePrize(s,p,2)
 s.hearts=80;q.hp=.42
 sharePrize(s,p,3)
 assert.equal(p.bonuses,prizes.length)
 assert.deepEqual([q.charge,q.star,q.hp,s.hearts],[1,6,1,84])
 assert.equal(r.charge,.16)
})

test('Разные роли комбинируются, два одинаковых следа не удваивают эффект повторно',()=>{
 const s=game(),[p,q,r,b]=s.pilots
 place(p,.5,.33);place(q,.5,.49);place(r,.52,.33);place(b,.5,.28)
 q.bot=false;r.bot=false;r.role=0;b.bot=false;b.role=3
 q.hp=.35
 linkZones(s)
 assert.equal(q.buffs,buff.charge|buff.repair)
 tick(s,22)
 assert.equal(q.hp,1)
 const before=q.charge
 tick(s)
 assert.ok(Math.abs(q.charge-before-.315*2/60)<1e-8)
})

test('Лазер, мина и защита зоны различаются. Повторный проход не наносит второй удар',()=>{
 for(const [type,defense] of [['gate',buff.phase],['mine',buff.armor]]){
   for(const immune of [false,true]){
     const s=game(),p=s.pilots[0]
     place(p,.5,.65)
     p.buffs=immune?defense:0
     const e={id:0,z:0,x:.81,mask:0,through:0,[type]:true}
     s.events=[e];s.next=2
     tick(s)
     assert.equal(p.hp<1,!immune)
     if(!immune&&type==='mine')assert.equal(p.charge,0)
     assert.ok(e.mask&1)
     const first=p.damage
     tick(s,5)
     assert.equal(p.damage,first)
   }
 }
})

test('14 ракет дают один общий бонус только при участии игрока',()=>{
 const s=game(),p=s.pilots[0]
 s.next=2
 const e={id:0,z:0,x:.5,gate:true,mask:0,through:0}
 s.events=[e]
 for(const q of s.pilots)place(q,.5,.64)
 place(p,.5,.44)
 tick(s,8)
 assert.ok(e.through>=gateTarget)
 assert.equal(s.formations,0)
 place(p,.5,.62)
 const before=s.meters
 tick(s,1)
 assert.equal(s.formations,1)
 assert.ok(s.meters>=before+gateBonus+25)
 tick(s,5)
 assert.equal(s.formations,1)
})

test('Полный полёт с 19 ботами, всеми видами бонусов и препятствий',()=>{
 const s=game(),p=s.pilots[0],items=new Set(),hazards=new Set(),bots=new Set()
 for(let i=0;i<11000&&!s.done;i++){
   tick(s)
   if(i%12)continue
   for(const e of s.events){
     if(e.item!=null)items.add(e.item)
     for(const kind of ['mine','rock','gate'])if(e[kind])hazards.add(kind)
   }
   for(const q of s.pilots)if(q.bot&&q.members)bots.add(q.id)
   if(p.offer)pickModule(s,0,1)
   if(p.charge===1)castFlock(s,0)
   const e=s.events.find(e=>e.z>s.distance&&!e.gone&&!(e.mask&1))
   if(e)p.to=e.mine||e.rock?(e.x>.5?.24:.74):e.x
 }
 assert.equal(bots.size,19)
 assert.equal(items.size,4)
 assert.equal(hazards.size,3)
 assert.ok(s.won&&p.bonuses>10&&s.formations>0)
})

test('Все 20 участников комнаты передают зоны на сервере. Ссылка старого режима не подходит',()=>{
 const send=(actor,action,t,other={})=>party({...actor,swarm:true,cover:'zones',action,...other},t)
 const host=send({},'create',0,{crew})
 const code=host.code
 assert.ok(send({code},'join',10,{player:crew[0],cover:true}).error)
 const seats=[host,...crew.slice(1).map(player=>send({code},'join',20,{player}))]
 send(host,'start',30)
 for(const key of seats)send(key,'read',40,{x:.38+.08*(key.id%4),y:.3+.1*Math.floor(key.id/4)})
 const s=send(host,'read',1300).game
 assert.equal(s.players,20)
 assert.equal(new Set(s.pilots.filter(p=>p.members).map(p=>p.role)).size,8)
 assert.ok(s.pilots.every(p=>!p.bot))
 send(host,'leave',1400)
})
