import {db,api} from 'sdk'
import {service} from '../lib/service.js'

export default async function relay(input,ctx){
  if (input?.action==='bot') return {username:(await api.getMe()).username}
  return service(db,ctx.initData.user?.id,input)
}
