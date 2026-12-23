import {randomUUID,randomBytes} from 'node:crypto'
import {live} from './tgcloud/lib/live.js'

// Same storage interface locally, no Telegram credentials and no background timers.
export function memoryStore(clock=Date.now){
 const data=new Map()
 let sweep=0
 function get(key){
   const item=data.get(key)
   if(!item||item.until<=clock())return null
   return item.value
 }
 function set(key,value,{ttl}){
   const now=clock()
   if(now>=sweep){
     for(const [k,item] of data)if(item.until<=now)data.delete(k)
     sweep=now+60000
   }
   data.set(key,{value,until:now+ttl*1000})
 }
 return {
   get,set,getMany:keys=>keys.map(get),
   add(key,value,opts){
     if(get(key)!==null)return false
     set(key,value,opts);return true
   },
   incr(key,n,opts){
     if(get(key)===null)set(key,0,opts)
     return data.get(key).value+=n
   },
   compareAndSwap(key,expected,value,opts){
     if(get(key)!==expected)return {ok:false,value:get(key)}
     set(key,value,opts);return {ok:true,value}
   }
 }
}
const stores={kv:memoryStore(),cache:memoryStore(),makeCode:()=>randomBytes(16).toString('hex')}
export async function localLive(input){
 const enter=input.action==='create'||input.action==='join'
 const token=enter?randomUUID():input.token
 if(typeof token!=='string'||token.length!==36)return {error:'Войди по приглашению заново.',closed:true}
 const data=await live(stores,'browser:'+token,input)
 return enter&&!data.error?{...data,token}:data
}
