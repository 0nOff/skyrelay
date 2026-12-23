import {services} from '../lib/sdk.js'
import {onMessage} from '../lib/telegram.js'

export default async function message(update){
 await onMessage(services,update)
}
