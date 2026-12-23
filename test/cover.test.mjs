import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createFlock,stepFlock,castFlock,clampY,fieldDistance} from '../tgcloud/lib/swarm.js'
import {party} from '../party.mjs'

const crew=Array.from({length:20},(_,i)=>({bot:i!==0,role:i%8,name:'p'+i,title:'Пилот'}))
const tick=(s,n)=>{for(let i=0;i<n;i++)stepFlock(s,1/60)}

test('Подлететь к повреждённому пилоту, починить, вернуться в хвост',()=>{
 const s=createFlock(crew,42,true),[p,q]=s.pilots
 tick(s,32)
 assert.ok(q.hp<.3&&q.helper===-1)
 p.to=q.x;p.toY=q.y
 tick(s,26)
 assert.ok(q.hp>.4&&q.hp<1&&q.helper===0)
 const before=s.meters
 tick(s,56)
 assert.ok(s.meters>=before+80)
 assert.equal(q.hp,1)
 assert.equal(p.repairs,1)
 assert.ok(p.xp>=3)
 p.toY=.8
 tick(s,32)
 assert.ok(p.y>.78&&q.helper===-1)
 assert.equal(p.repairs,1)
})

test('Усиливает только ближайший союзник. Щит остаётся на три секунды',()=>{
 const s=createFlock(crew.map(p=>({...p,bot:false})),42,true)
 const [p,q,r,far]=s.pilots
 for(const [i,pilot] of [p,q,r].entries()){
   pilot.x=pilot.to=.47+.04*i;pilot.y=pilot.toY=.48
 }
 far.toY=far.y=.79
 tick(s,1)
 assert.equal(p.helper,q.id)
 const charge=p.charge
 tick(s,1)
 assert.ok(Math.abs((p.charge-charge)-.315*1.5/60)<1e-8)
 s.boss={hp:1000,locks:0,hit:10,end:15}
 p.charge=1
 const group=s.pilots.filter(b=>b!==p&&fieldDistance(p,b)<=1)
 assert.ok(castFlock(s,p.id))
 assert.equal(p.dmg,108)
 assert.equal(p.saved,group.length)
 assert.ok(group.every(b=>b.guard===s.age+3))
 assert.equal(far.guard,0)
 tick(s,181)
 assert.ok(q.guard<s.age)
})

test('Повреждённому игроку может помочь бот, когда рядом нет другого игрока',()=>{
 const s=createFlock(crew,4,true),p=s.pilots[0]
 p.hp=.35
 tick(s,1)
 assert.ok(s.pilots[p.helper].bot)
 tick(s,62)
 assert.equal(p.hp,1)
 assert.equal(p.helper,-1)
})

test('В комнате 20 пилотов могут менять высоту. Старая трасса остаётся отдельной',()=>{
 const send=(actor,action,t,other={})=>party({...actor,swarm:true,cover:true,action,...other},t)
 const host=send({},'create',0,{crew})
 assert.ok(send({code:host.code},'join',10,{player:crew[0],cover:false}).error)
 const members=[host,...crew.slice(1).map(player=>send({code:host.code},'join',20,{player}))]
 const guest=members[19]
 const edited=crew.map(p=>({...p}))
 edited[19].role=7
 send(guest,'edit',25,{crew:edited})
 const s=send(host,'start',30).game
 assert.equal(s.pilots[19].role,7)
 assert.ok(s.pilots.every(p=>!p.bot&&p.hp===1))
 members.forEach((key,i)=>send(key,'read',40,{y:i===0?-10:i===19?10:.26+i*.026}))
 const paused=send(host,'pause',1200).game
 assert.equal(new Set(paused.pilots.map(p=>p.toY)).size,20)
 assert.equal(paused.pilots[0].toY,clampY(-10))
 assert.ok(paused.pilots[0].y<.251&&paused.pilots[19].y>.809)
 send(host,'leave',1250)
})
