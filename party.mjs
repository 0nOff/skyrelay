import {randomUUID} from 'node:crypto'
import {newRoom,joinRoom,tick,change,control,snapshot} from './tgcloud/lib/rooms.js'

// Browser-only rooms for the original demos. The Mini App uses live.js.
const rooms=new Map()
export function party(input,now=Date.now()){
 const {action,code,token}=input,swarm=input.swarm===true,cover=swarm&&(input.cover==='zones'?'zones':input.cover===true)
 for(const [key,r] of rooms)if(now-r.touched>1800000)rooms.delete(key)
 try{
   if(action==='create'){
     if(rooms.size>=100)return {error:'Не удалось создать комнату'}
     const key=randomUUID(),secret=randomUUID()
     rooms.set(key,newRoom(input.crew,secret,now,swarm,cover))
     return {code:key,token:secret,id:0}
   }
   const room=rooms.get(code)
   if(!room||room.swarm!==swarm||room.cover!==cover)return {error:'Комната закрыта. Попроси новое приглашение.'}
   if(action==='join'){
     const key=randomUUID()
     return {code,token:key,id:joinRoom(room,key,input.player)}
   }
   const id=room.keys.indexOf(token)
   if(!token||id<0)return {error:'Войди по приглашению заново'}
   tick(room,now)
   room.touched=now
   change(room,id,input,now)
   if(room.closed)rooms.delete(code)
   if(action==='leave')return {left:true}
   if(room.mode==='play')control(room,id,input)
   return snapshot(room)
 }catch(e){return {error:e.message}}
}
