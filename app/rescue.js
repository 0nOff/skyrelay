import {createFlock,castFlock,laneX,support,response} from '../tgcloud/lib/swarm.js'
import {inZone} from '../tgcloud/lib/zones.js'

// One suggested position per field. Any position covering the pilot works.
export const rescueOffsets=[[0,.16],[0,-.135],[.19,0],[0,.195],[.17,0],[.115,0],[.14,-.145],[.148,-.145]]
export function createRescue(crew){
 const s=createFlock(crew.slice(0,3),1,'zones')
 const [p,a,b]=s.pilots,[dx,dy]=rescueOffsets[p.role]
 const y=dy>0?.395:dy<0?.575:.44
 Object.assign(p,{bot:false,x:.54,to:.54,y:.735,toY:.735})
 Object.assign(a,{bot:true,x:.345-dx,y:y+dy,hp:.15})
 Object.assign(b,{bot:true,x:.655+dx,y:y+dy+.075})
 s.events=[]
 s.rescue={targets:[{x:.345,y},{x:.655,y:y+.075}],cast:0,queued:0}
 return s
}
export function releaseRescue(s){
 const [p,,b]=s.pilots,r=s.rescue
 if(s.done||!p.repairs||r.cast)return
 // A short swipe can finish one frame before the ship reaches the finger's target.
 if(inZone(p,b,s.age)||inZone({...p,x:laneX(p.to,.5),y:p.toY},b,s.age))r.queued=s.age+.32
 else r.missed=s.age
}
export function stepRescue(s,dt){
 if(s.done)return
 const [p,,b]=s.pilots,r=s.rescue
 s.age+=dt
 const follow=1-Math.exp(-dt*response(p)),dx=laneX(p.to,.5)-p.x
 p.tilt+=(Math.max(-.4,Math.min(.4,dx*5))-p.tilt)*follow
 p.x+=dx*follow
 p.y+=(p.toY-p.y)*follow
 support(s,dt,0)
 if(!p.repairs)return
 if(!r.cast){
   p.charge=1
   if(r.queued>=s.age&&b.helper===p.id&&castFlock(s,p.id))r.cast=s.age
 }else if(s.age-r.cast>=2.15)s.done=true
}
