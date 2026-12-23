import {services} from '../lib/sdk.js'
import {onInlineQuery} from '../lib/telegram.js'

export default async function inlineQuery(query){
 await onInlineQuery(services,query)
}
