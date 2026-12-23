import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createFlock,stepFlock,boostSeconds,skimMeters} from '../tgcloud/lib/swarm.js'

const crew=Array.from({length:20},(_,i)=>({bot:i>1,role:i%8}))
function game(){
 const s=createFlock(crew,22,'zones')
 for(const p of s.pilots)Object.assign(p,{x:.5,to:.5,y:.65,toY:.65})
 s.next=2
 return s
}
function tick(s,n=1){for(let j=0;j<n;j++)stepFlock(s,1/60)}
test('Общий форсаж считает разные кристаллы игроков, ускоряет полёт на 30% и заканчивается',()=>{
 const s=game(),[a,b]=s.pilots
 const crystal=mask=>({x:.5,z:s.distance,mask})
 s.events=[crystal(0),crystal(3)]
 tick(s)
 assert.deepEqual([a.hits,b.hits,s.turbo.gems],[1,1,1])
 s.events=[crystal(2),crystal(1)]
 tick(s)
 assert.equal(s.turbo.pilot,b.id)
 assert.equal(s.turbo.until,s.age+boostSeconds)
 const until=s.turbo.until,old=s.distance
 s.events=[crystal(0),crystal(0),crystal(0)]
 const normal=structuredClone(s)
 normal.turbo.until=0
 normal.events=[{x:.5,z:2,mask:0}]
 tick(normal);tick(s)
 assert.ok(Math.abs((s.distance-old)/(normal.distance-old)-1.3)<1e-8)
 assert.equal(a.hits,5)
 assert.deepEqual([s.turbo.until,s.turbo.runs,s.turbo.gems],[until,1,0])
 tick(s,151)
 assert.ok(s.age>s.turbo.until)
 s.events=[crystal(0)]
 tick(s)
 assert.equal(s.turbo.gems,1)
})
test('За одно быстрое движение можно подобрать кристалл и батарею, затем сразу сменить направление',()=>{
 const s=game(),p=s.pilots[0]
 p.y=.75;p.toY=.25;p.to=.67
 s.events=[{z:.08,x:.61,mask:~1},{z:.09,x:.61,item:1,mask:~1}]
 tick(s)
 assert.ok(p.y<.5&&p.x>.58)
 assert.deepEqual([p.hits,p.bonuses,p.charge],[1,1,1])
 const x=p.x,y=p.y
 p.toY=.76;p.to=.41
 tick(s)
 assert.ok(p.x<x&&p.y>y)
 assert.equal(p.hits,1)
})
test('Впритирку приносит метры только после безопасного прохода и лишь раз за камень',()=>{
 const run=gap=>{
   const s=game()
   s.events=[{z:.04,x:.5+gap,rock:true,mask:~1}]
   tick(s,15)
   assert.equal(s.pilots[0].skim,undefined)
   tick(s,40)
   return s
 }
 const close=run(.103),wide=run(.14),hit=run(.08)
 assert.equal(hit.pilots[0].skim,undefined)
 assert.ok(Math.abs(hit.pilots[0].taken-3/Math.sqrt(2))<1e-8)
 assert.equal(wide.pilots[0].skim,undefined)
 assert.ok(close.pilots[0].skim>0)
 assert.ok(Math.abs(close.meters-wide.meters-skimMeters)<1e-8)
 const first=close.pilots[0].skim
 close.events[0].z=close.distance+.04
 tick(close,55)
 assert.equal(close.pilots[0].skim,first)
})
