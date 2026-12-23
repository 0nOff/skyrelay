import {makeCrew} from '../tgcloud/lib/crew.js'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const port=Number(process.env.PORT||4177)
const crew=makeCrew(),sessions=[],latency=[],sizes=[]
async function send(session,action,params={}){
 const t0=performance.now()
 const r=await fetch('http://127.0.0.1:'+port+'/party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({swarm:true,cover:'zones',...session,action,...params})})
 const raw=await r.text(),d=JSON.parse(raw)
 assert.ok(r.ok&&!d.error,d.error||r.status)
 if(action==='read'){latency.push(performance.now()-t0);sizes.push(Buffer.byteLength(raw))}
 return d
}
const owner=await send({},'create',{crew})
try{
 sessions.push(owner,...await Promise.all(crew.slice(1).map(player=>send({code:owner.code},'join',{player}))))
 assert.equal(new Set(sessions.map(s=>s.id)).size,20)
 const state=await send(owner,'start')
 const start=performance.now()
 await Promise.all(sessions.map(async(session,i)=>{
   let rev=state.rev
   for(let j=0;j<68;j++){
     await delay(Math.max(0,start+85*j+4*i-performance.now()))
     const d=await send(session,'read',{rev,round:state.round,x:.50+.14*Math.sin(i+j/7),y:.4+.024*i,held:true,fire:j===41?j:0})
     assert.ok(d.rev>=rev);rev=d.rev
   }
 }))
 const end=await send(owner,'pause')
 assert.equal(end.game.players,20)
 const frozen=await Promise.all(sessions.map(s=>send(s,'restore')))
 assert.equal(new Set(frozen.map(s=>s.game.meters)).size,1)
 assert.ok(end.game.age>4)
 latency.sort((a,b)=>a-b)
 console.log({players:end.game.players,requests:latency.length,seconds:(performance.now()-start)/1000,p95localMs:latency[Math.round(latency.length*.95)],maxMs:latency.at(-1),avgBytes:Math.round(sizes.reduce((a,b)=>a+b)/sizes.length),maxBytes:Math.max(...sizes),shots:end.game.pilots.filter(p=>p.uses>0).length,metres:Math.floor(end.game.meters)})
}finally{await send(owner,'leave')}
