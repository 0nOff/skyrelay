import {createFlight,advanceFlight,clampX,launch,roles} from './flight.js'
import {createFlock,stepFlock,castFlock,pickModule,clampY} from './swarm.js'

const label=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
function profile(raw,id){
 const role=raw?.role
 if(!Number.isInteger(role)||!roles[role])throw Error('Неизвестная роль')
 return {role,name:label(raw.name,12)||'Пилот '+(id+1),title:label(raw.title,30)}
}
export function newRoom(list,owner,now,swarm=true,cover='zones'){
 const size=swarm?20:3
 if(!Array.isArray(list)||list.length!==size)throw Error('Неверный размер экипажа')
 return {mode:'menu',swarm,cover,touched:now,last:now,keys:[owner,...Array(size-1).fill(null)],crew:list.map(profile),round:0,rev:1}
}
export function joinRoom(room,key,raw){
 const current=room.keys.indexOf(key)
 if(current>=0)return current
 if(room.mode!=='menu')throw Error('Полёт уже начался. Дождись возвращения в ангар.')
 const id=room.keys.indexOf(null)
 if(id<0)throw Error('Все места заняты')
 const player=profile(raw,id),seat=room.crew[id]
 room.keys[id]=key
 room.crew[id]={...player,role:seat.role,title:seat.title||player.title}
 return id
}
export function tick(room,now){
 if(room.mode!=='play')return
 const dt=1000/60,step=room.swarm?stepFlock:advanceFlight
 while(room.last+dt<=now&&!room.game.done){
   step(room.game,1/60)
   room.last+=dt
 }
 if(room.game.done)room.mode='end'
}
function roster(room){
 return room.crew.map((p,j)=>({...p,bot:!room.keys[j]}))
}
export function change(room,id,{action,crew},now){
 if(action==='leave'){
   if(id===0)room.closed=true
   else {room.keys[id]=null;if(room.game)room.game.pilots[id].bot=true}
   return
 }
 if(room.mode==='menu'&&action==='edit'){
   if(!Array.isArray(crew)||crew.length!==room.crew.length)throw Error('Неверный размер экипажа')
   const next=crew.map(profile)
   for(let j=0;j<next.length;j++){
     if(j===id||(id===0&&!room.keys[j]))room.crew[j]=next[j]
     else if(id===0)room.crew[j].title=next[j].title
   }
 }
 if(action==='start'&&id===0&&['menu','end'].includes(room.mode)){
   const pilots=roster(room)
   room.game=room.swarm?createFlock(pilots,undefined,room.cover):createFlight(pilots)
   room.mode='play';room.last=now;room.round++
 }
 if(action==='pause'&&room.mode==='play')room.mode='paused'
 if(action==='resume'&&room.mode==='paused'){room.mode='play';room.last=now}
 if(action==='home'&&id===0&&room.mode!=='play'){room.mode='menu';room.game=null}
}
export function control(room,id,input){
 const s=room.game,p=s.pilots[id]
 if(Number.isFinite(input.x))p.to=clampX(input.x)
 if(room.cover&&Number.isFinite(input.y))p.toY=clampY(input.y)
 p.held=!!input.held
 if(room.swarm){
   if(input.level===p.level)pickModule(s,id,input.pick)
   if(input.release)castFlock(s,id)
 }else if(input.release)launch(s,id)
}
// Account IDs, control keys and invite codes never go into the public snapshot.
export function snapshot(room){
 const s=room.game
 return {mode:room.mode,round:room.round,rev:room.rev,crew:roster(room),
   game:room.swarm?s:s&&{...s,events:s.events.filter(r=>Math.abs(r.z-s.distance)<1.15)}}
}
