import {services} from '../lib/sdk.js'
import {endpoint} from '../lib/telegram.js'

export default async function flight(input,ctx){
 return endpoint(services,input,ctx.initData)
}
