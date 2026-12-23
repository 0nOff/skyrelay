import test from 'node:test'
import assert from 'node:assert/strict'
import {connect} from '../db.mjs'
import {replay} from '../tgcloud/lib/game.js'
import {service} from '../tgcloud/lib/service.js'

const code='z8f75365a7t1'
const atCentre=(len,role=0)=>Array.from({length:len},(_,i)=>
  Math.round(500*Math.PI/((1.35+.171*Math.min(20,i))*(role===1?.8:1))))
const turn=(leg,count,role=leg)=>({
  action:'score',code,leg,role,create:!leg,name:'Космодром',nick:'Лётчик '+leg,gift:false,
  taps:[...atCentre(count,role),...(role===2?[0]:[]),0]
})

test('flight continues past ten gates, one shield absorbs one miss',()=>{
  assert.equal(replay(0,false,[...atCentre(24),0]).points,3000)
  assert.equal(replay(2,true,[0,0,...atCentre(2),0]).points,250)
  assert.throws(()=>replay(0,false,[0,0]))
  assert.throws(()=>replay(1,false,[]))
  assert.throws(()=>replay(0,false,[NaN]))
})

test('a gifted shield requires three perfect shots by the preceding pilot',async()=>{
  const db=connect(':memory:')
  await service(db,1,turn(0,2))
  const next={...turn(1,1),taps:[0,...atCentre(1,1),0],gift:true}
  assert.ok((await service(db,2,next)).error)
  await service(db,1,turn(0,3))
  const {team}=await service(db,2,next)
  assert.equal(team.total,500)
  assert.equal(team.me,1)
  assert.equal(team.pilots[0].bonus,true)
  assert.ok(!('uid' in team.pilots[0]))
  assert.ok((await service(db,3,turn(2,1,1))).error)
  assert.equal((await service(db,3,turn(2,1))).team.total,625)
  assert.ok((await service(db,4,turn(3,1,0))).error)
})

test('concurrent joins and improvements preserve one seat per player and the highest replayed score',async()=>{
  const db=connect(':memory:')
  await service(db,1,turn(0,3))
  const joins=await Promise.all([2,3].map(id=>service(db,id,turn(1,1))))
  assert.equal(joins.filter(r=>r.error).length,1)
  const partner=joins[0].team?2:3
  const responses=await Promise.all([service(db,1,turn(0,6)),service(db,partner,turn(1,4)),service(db,1,{...turn(0,1),points:999999})])
  assert.ok(responses.every(r=>!r.error))
  const board=await service(db,1,{code,action:'board',size:2})
  assert.deepEqual(board.top.map(r=>({...r})),[{score:1250,name:'Космодром',mine:1}])
  assert.equal((await service(db,1,{code,action:'board',size:1})).top.length,0)
})
