import {createLive,inlineRoom,live,welcome} from './live.js'

function identity(user){
 return Number.isSafeInteger(user?.id)&&user.id>0?'tg:'+user.id:null
}
async function botInfo({api,cache}){
 const saved=await cache.get('flightBotInfo')
 if(saved?.inline!==undefined)return saved
 const {username,id,has_main_web_app,supports_inline_queries}=await api.getMe()
 const info={username,id,main:!!has_main_web_app,inline:!!supports_inline_queries}
 await cache.set('flightBotInfo',info,{ttl:300})
 return info
}
export async function endpoint(services,input,initData){
 const actor=identity(initData?.user)
 if(!actor)return {error:'Открой игру из Telegram.'}
 if(input?.action==='hello'){
   if(/^[a-z0-9]{12}$/.test(initData.start_param||''))return {relay:true}
   const start=initData.start_param||(typeof input.room==='string'&&input.room?'fly_'+input.room:null)
   const [{username,main},state]=await Promise.all([botInfo(services),welcome(services.kv,actor,start)])
   return {bot:username,main,name:initData.user.first_name?.slice(0,12),...state}
 }
 return live(services,actor,input)
}
const launchLink=(username,main,target)=>'https://t.me/'+username+(main?'?startapp=':'?start=')+target

export async function onInlineQuery(services,query){
 const actor=identity(query?.from)
 if(!actor||query.from.is_bot||!query.id)return
 const answer={inline_query_id:query.id,is_personal:true,cache_time:0,results:[]}
 if(!query.offset){
   const [bot,room]=await Promise.all([botInfo(services),inlineRoom(services,actor,query.from.first_name)])
   if(room.error)answer.button={text:room.error,start_parameter:'play'}
   else{
     const url=launchLink(bot.username,bot.main,'fly_'+room.code)
     answer.results.push({
       type:'article',id:'fly_'+room.code,title:'🚀 Позвать в экипаж · '+room.count+'/20',
       description:'Разгон · Отправить приглашение в этот чат',
       thumbnail_url:'https://app'+bot.id+'.tgcloud.ai/rocket.jpg',
       input_message_content:{message_text:'🚀 Разгон · Собираю экипаж!\n\nЛетим вместе? Выбирай роль и заходи до старта. До 20 пилотов, свободные места займут боты.'},
       reply_markup:{inline_keyboard:[[{text:'Войти в экипаж',url}]]}
     })
   }
 }
 return services.api.answerInlineQuery(answer)
}

export async function onMessage(services,message){
 const actor=identity(message?.from)
 if(!actor||message.from.is_bot||message.sender_chat||!message.chat?.id)return
 const cmd=/^\/(start|play|room|help)(?:@(\w+))?(?:\s+(\S+))?\s*$/i.exec(message.text||'')
 if(!cmd)return
 const {username,id,main,inline}=await botInfo(services)
 if(cmd[2]&&cmd[2].toLowerCase()!==username.toLowerCase())return
 const command=cmd[1].toLowerCase()
 let target=command==='start'&&/^fly_[a-f0-9]{32}$/.test(cmd[3])?cmd[3]:'play'
 let text='🚀 Разгон · До 20 пилотов\n\nЛетите одной стаей. Соберите три кристалла для форсажа и прикрывайте друзей от камней. Свободные места займут боты.\n\n/room — собрать экипаж в этом чате\n/play — играть или вернуться в комнату\n/help — управление'
 if(command==='help')text='Веди пальцем по нижней панели. Ракета повторяет жест. Береги белый круг кабины от красных препятствий.\n\nНакрой раненого своей зоной. Отпусти палец при полном заряде, чтобы дать друзьям щит.\n\nДля совместного вылета отправь /room в чат. Капитан запускает полёт, когда все на месте.'
 if(command==='room'){
   const room=await createLive(services,actor,message.from.first_name)
   if(room.error)return services.api.sendMessage({chat_id:message.chat.id,text:room.error})
   target='fly_'+room.code
 }
 const invite=target.startsWith('fly_')
 if(invite)text='🚀 Сбор экипажа · 20 мест\n\nЗаходите по кнопке, выбирайте роли и ждите старта. Капитан запускает полёт. Незанятые места достанутся ботам.\n\nКто получит ссылку, сможет войти до старта.'
 const button={text:invite?'Войти в экипаж':'Открыть Разгон'}
 if(message.chat.type==='private'){
   button.web_app={url:'https://app'+id+'.tgcloud.ai/'+(invite?'?room='+target.slice(4):'')}
 }else{
   button.url=launchLink(username,main,target)
 }
 const keyboard=[[button]]
 if(inline&&!invite&&message.chat.type==='private'&&!message.business_connection_id){
   keyboard.push([{text:'Позвать в чат',switch_inline_query:''}])
 }
 return services.api.sendMessage({chat_id:message.chat.id,...(message.is_topic_message?{message_thread_id:message.message_thread_id}:{}),text,reply_markup:{inline_keyboard:keyboard}})
}
