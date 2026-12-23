import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roles,match,partner,wake,createFlight,advanceFlight,depth,launch} from '../tgcloud/lib/flight.js'
import {party} from '../party.mjs'

const crew=[0,4,1].map((role,i)=>({name:'Пилот '+i,role,title:'Лычка '+i,bot:i!==0}))
for(const [role,{name}] of roles.entries()){
  test(name+' — заряд, парный запуск, финиш',()=>{
    const ally=partner(role)
    const s=createFlight([role,ally,[1,3,6].find(a=>a!==role&&a!==ally)].map((role,k)=>({role,bot:k>0})))
    assert.equal(launch(s,0),false)
    for(let i=0;i<2200&&!s.done;i++){
      const p=s.pilots[0]
      if(i%8===0){
        p.to=wake(s,depth(s,p))
        if(p.charge===1){
          assert.ok(launch(s,0))
          assert.equal(launch(s,0),false)
        }
      }
      advanceFlight(s,1/60)
    }
    assert.ok(s.done&&s.hearts>0&&s.warps>0&&s.pairs>5)
    assert.ok(s.chain>0)
    assert.equal(s.combo,match(role))
    assert.ok(s.pilots.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))
  })
}
test('Комната — роли, три места, командный старт, пауза и подмена выбывшего',()=>{
  const captain=party({action:'create',crew},0)
  const join=()=>party({action:'join',code:captain.code,player:crew[0]},10)
  const b=join(),c=join()
  assert.ok(join().error)
  assert.ok(party({...captain,token:'',action:'start'},20).error)
  const read=(who,action,ms)=>party({...who,action},ms)
  assert.equal(read(b,'start',30).mode,'menu')
  const start=read(captain,'start',40)
  assert.deepEqual(start.crew.map(p=>p.role),[0,4,1])
  assert.equal(start.crew[1].title,crew[1].title)
  const paused=read(c,'pause',2410)
  assert.equal(read(b,'read',6000).game.meters,paused.game.meters)
  read(b,'resume',6010)
  read(c,'leave',6100)
  const after=read(captain,'read',6600)
  assert.ok(after.game.meters>paused.game.meters)
  assert.equal(after.game.pilots[2].bot,true)
  assert.ok(read(c,'read',6610).error)
  read(captain,'leave',6800)
  assert.ok(read(b,'read',6950).error)
})
