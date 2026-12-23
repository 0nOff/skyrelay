import {newRoom,joinRoom,tick,change,control,snapshot} from './rooms.js'
import {makeCrew} from './crew.js'

const ttl=1800
const valid=code=>typeof code==='string'&&/^[a-f0-9]{32}$/.test(code)
const roomKey=code=>'flight:'+code
const lastKey=actor=>'lastFlight:'+actor
const expired={error:'Комната закрыта. Попроси новое приглашение.',closed:true}
const denied={error:'Войди по приглашению заново.',closed:true}
const parse=value=>value?JSON.parse(value):null
const session=(code,id)=>({code,id})
const commandKey=(code,round,id)=>'steer:'+code+':'+round+':'+id

export async function welcome(kv,actor,start){
 const link=typeof start==='string'&&start.startsWith('fly_')?start.slice(4):null
 const code=link??await kv.get(lastKey(actor),{consistent:true})
 if(!valid(code))return link===null?{}:expired
 const room=parse(await kv.get(roomKey(code),{consistent:true}))
 if(!room||room.closed)return link===null?{}:expired
 const id=room.keys.indexOf(actor)
 if(link&&id===0)await kv.set(lastKey(actor),code,{ttl})
 return id>=0?{room:session(code,id)}:link?{invite:code}:{}
}

async function reserveRoom({kv,cache,makeCode},actor,name,crew,now=Date.now()){
 if(await cache.incr('newFlight:'+actor,1,{ttl:60})>8)return {error:'Слишком много комнат. Подожди минуту.'}
 if(!crew){crew=makeCrew();crew[0].name=name||'Кэп'}
 let room
 try{room=newRoom(crew,actor,now)}catch(e){return {error:e.message}}
 const code=await makeCode()
 if(!valid(code)||!await kv.add(roomKey(code),JSON.stringify(room),{ttl}))return {error:'Не удалось создать комнату'}
 return session(code,0)
}

export async function createLive(services,actor,name,crew,now){
 const result=await reserveRoom(services,actor,name,crew,now)
 if(result.code)await services.kv.set(lastKey(actor),result.code,{ttl})
 return result
}

// Telegram can query on every keystroke. Reuse a draft without switching the
// captain's /play destination until they actually open the invitation.
export async function inlineRoom(services,actor,name){
 const {kv}=services,draft='inlineFlight:'+actor
 let code
 for(const key of [lastKey(actor),draft]){
   code=await kv.get(key,{consistent:true})
   if(!valid(code))continue
   const room=parse(await kv.get(roomKey(code),{consistent:true}))
   if(!room?.keys?.includes(actor))continue
   if(room.mode!=='menu')return {error:'Вернуться к полёту'}
   const count=room.keys.filter(Boolean).length
   if(count===room.keys.length)return {error:'Экипаж полон · Открыть игру'}
   return {code,count}
 }
 const next=await reserveRoom(services,actor,name)
 if(next.error)return next
 const saved=await kv.compareAndSwap(draft,code,next.code,{ttl})
 const chosen=saved.ok?next.code:saved.value
 return valid(chosen)?{code:chosen,count:1}:{error:'Открыть игру'}
}

// One short-lived input per pilot. Concurrent players never rewrite each other's controls.
function inputFor(input,now){
 const packet={at:now,held:input.held===true}
 if(Number.isFinite(input.x))packet.x=input.x
 if(Number.isFinite(input.y))packet.y=input.y
 if(Number.isSafeInteger(input.fire)&&input.fire>0)packet.fire=input.fire
 if(Number.isInteger(input.level)&&(input.pick===0||input.pick===1)){
   packet.level=input.level;packet.pick=input.pick
 }
 return packet
}
async function advanceRoom(cache,room,code,now){
 if(now-room.last>5000){room.mode='paused';return}
 const seats=[]
 room.keys.forEach((key,i)=>{if(key)seats.push(i)})
 const inputs=await cache.getMany(seats.map(i=>commandKey(code,room.round,i)))
 // Apply the latest controls to at most the last 100 ms of a slow request.
 tick(room,now-100)
 if(room.mode!=='play')return
 for(const [j,id] of seats.entries()){
   const p=room.game.pilots[id],cmd=inputs[j]
   p.bot=room.game.age>3&&(!cmd||now-cmd.at>3000)
   if(!cmd||p.bot)continue
   const release=!!cmd.fire&&p.fire!==cmd.fire
   control(room,id,{...cmd,release})
   if(release)p.fire=cmd.fire
 }
 tick(room,now)
}

export async function live(stores,actor,input,now=Date.now()){
 if(!actor)return denied
 const {kv,cache}=stores,{code,action}=input||{}
 if(action==='create'){
   if(!Array.isArray(input.crew))return {error:'Проверь состав экипажа'}
   return createLive(stores,actor,'',input.crew,now)
 }
 if(!valid(code))return expired
 const key=roomKey(code),reading=action==='read'||action==='restore'
 let base=action==='read'?await kv.get(key):await kv.get(key,{consistent:true})
 let sent=false
 for(let retry=0;retry<24;retry++){
   const room=parse(base)
   if(!room||room.closed)return expired
   let id=room.keys.indexOf(actor)
   if(action==='join'){
     if(id<0){
       try{id=joinRoom(room,actor,input.player)}catch(e){return {error:e.message}}
     }else return session(code,id)
   }else if(id<0)return denied
   if(room.mode==='play'&&action==='read'&&input.round===room.round&&!sent){
     await cache.set(commandKey(code,room.round,id),inputFor(input,now),{ttl:5})
     sent=true
   }
   const due=room.mode==='play'&&now-room.last>=50
   if(reading&&(!due&&now-room.touched<60000||retry>0)){
     if(action==='read'&&input.rev===room.rev)return {same:true,rev:room.rev}
     return snapshot(room)
   }
   if(due)await advanceRoom(cache,room,code,now)
   if(!reading&&action!=='join'){
     if(!['edit','leave','start','home','pause','resume'].includes(action))return {error:'Неизвестная команда'}
     if((action==='home'||action==='start')&&id!==0)return {error:'Запуском управляет капитан'}
     if(action==='edit'&&room.mode!=='menu')return snapshot(room)
     if(input.round!=null&&input.round!==room.round&&action!=='leave')return snapshot(room)
     try{change(room,id,input,now)}catch(e){return {error:e.message}}
   }
   room.touched=Math.max(room.touched,now)
   room.rev++
   // Compare the exact string read above. Losing a race returns the winner's snapshot.
   const next=room.closed?{closed:true}:room
   const saved=await kv.compareAndSwap(key,base,JSON.stringify(next),{ttl:room.closed?1:ttl})
   if(!saved.ok){base=saved.value;continue}
   if(action==='join'){
     await kv.set(lastKey(actor),code,{ttl})
     return session(code,id)
   }
   if(action==='leave')return {left:true}
   return snapshot(room)
 }
 return {error:'Комната обновляется. Повтори попытку.'}
}
