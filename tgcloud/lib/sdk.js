import {api,cache,kv,db} from 'sdk'

// Generate the invitation on the server. No schema or bot token in the Mini App.
export const services={api,cache,kv,makeCode:async()=>{
 const row=await db.get('SELECT lower(hex(randomblob(16))) AS code')
 return row.code
}}
