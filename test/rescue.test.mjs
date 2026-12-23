import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRescue,releaseRescue,stepRescue} from '../app/rescue.js'
import {roleFields,inZone} from '../tgcloud/lib/zones.js'
import {repairMeters} from '../tgcloud/lib/swarm.js'

const lesson=role=>createRescue([{role},{role:4},{role:1}])
function tick(s,n){for(let i=0;i<n;i++)stepRescue(s,1/60)}
function aim(s,i){
 const goal=s.rescue.targets[i]
 Object.assign(s.pilots[0],{to:goal.x,toY:goal.y})
}
test('Две метки достижимы для всех восьми полей, щит срабатывает только по отпусканию',()=>{
 for(const role of roleFields.keys()){
   const s=lesson(role),[p,a,b]=s.pilots
   tick(s,600)
   assert.equal(a.hp,.15)
   assert.equal(p.repairs,0)
   aim(s,0)
   tick(s,100)
   assert.equal(a.hp,1)
   assert.equal(p.repairs,1)
   assert.equal(s.meters,repairMeters)
   assert.ok(a.buffs&1<<role)
   assert.ok(!inZone(p,b,s.age))
   releaseRescue(s)
   tick(s,40)
   assert.equal(p.charge,1)
   assert.equal(p.uses,0)
   aim(s,1)
   tick(s,120)
   assert.equal(b.helper,0)
   assert.equal(b.guard,0)
   assert.ok(!s.done)
   releaseRescue(s)
   tick(s,1)
   assert.equal(p.uses,1)
   assert.equal(b.guard,s.age+3)
   tick(s,140)
   assert.ok(s.done)
 }
})
test('Ремонт по реальной форме приостанавливается вне зоны, быстрый жест успевает выдать щит',()=>{
 const s=lesson(0),[p,a,b]=s.pilots
 // This is inside the tail but well away from the suggested position.
 p.to=.42;p.toY=.35
 tick(s,35)
 assert.ok(a.hp>.15&&a.hp<1)
 p.to=.7
 tick(s,30)
 const hp=a.hp
 tick(s,180)
 assert.equal(a.hp,hp)
 assert.ok(hp<1)
 aim(s,0);tick(s,100)
 aim(s,1);releaseRescue(s);tick(s,28)
 assert.ok(b.guard>s.age)
 assert.equal(p.uses,1)
})
