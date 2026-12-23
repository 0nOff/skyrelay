import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createFlock,course,stepFlock,castFlock,pickModule,mutations} from '../tgcloud/lib/swarm.js'
import {party} from '../party.mjs'

const crew=Array.from({length:20},(_,i)=>({bot:i!==0,role:i%8,name:'p'+i,title:'Пилот'}))

test('За одно окно выбора начисляется один модуль. Пять магнитов дают поле',()=>{
 const s=createFlock(crew,1)
 for(let i=0;i<5;i++){
   const p=s.pilots[i]
   p.offer={a:0,b:1}
   assert.equal(pickModule(s,i,0),true)
   assert.equal(pickModule(s,i,1),false)
   assert.equal(p.items[0],1)
 }
 assert.equal(s.teams[0].times,1)
 assert.equal(s.teams[0].count,0)
 assert.ok(s.teams[0].until>s.age)
 for(const i of [3,7]){
   s.pilots[0].offer={a:1,b:i}
   pickModule(s,0,1)
 }
 assert.equal(s.pilots[0].evo,1)
})

test('У каждого бота растёт уровень, без живого пилота броню не снять',()=>{
 const s=createFlock(crew,1)
 for(let j=0;j<11000&&!s.done;j++)stepFlock(s,1/60)
 assert.ok(s.done&&!s.won)
 assert.equal(s.bosses,0)
 assert.ok(s.pilots.every(p=>p.level>0))
 assert.ok(s.teams.every((t,i)=>t.times>0&&t.count<mutations[i].need))
})

test('Полный полёт со сбором, выбором и пусками. При рестарте прогресс обнуляется',()=>{
 const s=createFlock(crew,2),p=s.pilots[0]
 for(let j=0;j<11000&&!s.done;j++){
   stepFlock(s,1/60)
   if(j%10)continue
   const goal=s.events.find(e=>e.z>s.distance+.04&&!e.gone)
   p.to=goal.rock?course(goal.z)+(goal.x>course(goal.z)?-.105:.105):goal.x
   if(p.offer)pickModule(s,0,1)
   if(p.charge===1)castFlock(s,0)
 }
 assert.equal(s.done,true)
 assert.equal(s.bosses,2)
 assert.equal(s.won,true)
 assert.ok(p.level>=12&&p.uses>10)
 const next=createFlock(crew,2)
 assert.ok(next.pilots.every(q=>q.level===0&&q.items.every(n=>n===0)))
})

test('20 мест, замена ботов, отказ при переполнении и синхронная пауза',()=>{
 const host=party({swarm:true,action:'create',crew},0)
 const send=(key,action,t,other={})=>party({...key,swarm:true,action,...other},t)
 const join=()=>send({code:host.code},'join',10,{player:crew[0]})
 const all=[host,...Array.from({length:19},join)]
 assert.equal(new Set(all.map(a=>a.id)).size,20)
 assert.ok(join().error)
 const start=send(host,'start',20)
 assert.ok(start.game.pilots.every(p=>!p.bot))
 for(const key of all)send(key,'read',50,{x:.1+key.id*.04})
 const paused=send(all[8],'pause',1000)
 assert.equal(new Set(paused.game.pilots.map(p=>p.to)).size,20)
 assert.equal(send(host,'read',3100).game.meters,paused.game.meters)
 send(all[3],'leave',3200)
 assert.equal(send(host,'resume',3300).game.pilots[3].bot,true)
 send(host,'leave',3400)
})
