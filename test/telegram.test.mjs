import {test} from 'node:test'
import assert from 'node:assert/strict'
import {memoryStore} from '../local-live.mjs'
import {live,welcome,createLive} from '../tgcloud/lib/live.js'
import {onMessage,onInlineQuery,endpoint} from '../tgcloud/lib/telegram.js'
import {makeCrew} from '../tgcloud/lib/crew.js'
import {connect} from '../db.mjs'

const user=id=>({id,first_name:'Пилот '+id})
function setup(){
 let now=1000
 const clock=()=>now,db=connect(':memory:'),messages=[]
 const services={kv:memoryStore(clock),cache:memoryStore(clock),messages,
   api:{getMe:async()=>({id:12345,username:'TestFlightBot',has_main_web_app:true}),sendMessage:async msg=>messages.push(msg),answerInlineQuery:async answer=>answer},
   makeCode:()=>db.get('SELECT lower(hex(randomblob(16))) AS code').code,
   add:ms=>now+=ms}
 return services
}
const inline=(s,id,query='',offset='')=>onInlineQuery(s,{id:'1234567890123456789',from:user(id),query,offset})
const buttonURL=answer=>new URL(answer.results[0].reply_markup.inline_keyboard[0][0].url)
test('Инлайн без текста выдаёт личное приглашение. Один экипаж при повторном наборе, капитан может зайти вторым',async()=>{
 const s=setup()
 s.api.getMe=async()=>({id:12345,username:'TestFlightBot'})
 const [answer,again]=await Promise.all([inline(s,101),inline(s,101,'летим')])
 assert.equal(answer.inline_query_id,'1234567890123456789')
 assert.equal(answer.is_personal,true)
 assert.equal(answer.cache_time,0)
 assert.equal(answer.results.length,1)
 const url=buttonURL(answer)
 assert.match(url.href,/^https:\/\/t\.me\/TestFlightBot\?start=fly_[a-f0-9]{32}$/)
 assert.equal(buttonURL(again).href,url.href)
 assert.notEqual(buttonURL(await inline(s,102)).href,url.href)
 assert.equal((await endpoint(s,{action:'hello'},{user:user(101)})).room,undefined)
 const start=url.searchParams.get('start'),code=start.slice(4)
 await onMessage(s,{text:'/start '+start,from:user(102),chat:{id:102,type:'private'}})
 const link=s.messages[0].reply_markup.inline_keyboard[0][0].web_app.url
 const room=new URL(link).searchParams.get('room')
 assert.equal((await endpoint(s,{action:'hello',room},{user:user(102)})).invite,code)
 const seat=await endpoint(s,{action:'join',code,player:{role:2}},{user:user(102)})
 assert.equal(seat.id,1)
 assert.deepEqual((await endpoint(s,{action:'hello',room},{user:user(101)})).room,{code,id:0})
 assert.deepEqual((await endpoint(s,{action:'hello'},{user:user(101)})).room,{code,id:0})
 assert.equal(buttonURL(await inline(s,102)).href,url.href)
 assert.deepEqual((await inline(s,101,'','more')).results,[])
})
test('Инлайн приглашает в текущий ангар и не даёт отправлять приглашения в начатый полёт',async()=>{
 const s=setup(),ctx={user:user(101)}
 const {code}=await endpoint(s,{action:'create',crew:makeCrew()},ctx)
 const answer=await inline(s,101)
 assert.equal(buttonURL(answer).searchParams.get('startapp'),'fly_'+code)
 assert.ok(!JSON.stringify(answer).includes('tg:101'))
 assert.notEqual(buttonURL(await inline(s,103,code)).href,buttonURL(answer).href)
 await endpoint(s,{action:'start',code},ctx)
 const flying=await inline(s,101)
 assert.deepEqual(flying.results,[])
 assert.equal(flying.button.start_parameter,'play')
 await endpoint(s,{action:'leave',code},ctx)
 assert.notEqual(buttonURL(await inline(s,101)).href,buttonURL(answer).href)
})
test('Личный /start предлагает выбрать чат для инлайна, не занимая место до выбора',async()=>{
 const s=setup()
 s.api.getMe=async()=>({id:12345,username:'TestFlightBot',supports_inline_queries:true})
 await onMessage(s,{text:'/start play',chat:{id:101,type:'private'},from:user(101)})
 const buttons=s.messages[0].reply_markup.inline_keyboard.flat()
 assert.ok(buttons.some(b=>b.web_app))
 assert.ok(buttons.some(b=>b.switch_inline_query===''))
 assert.equal((await endpoint(s,{action:'hello'},{user:user(101)})).room,undefined)
})
test('Инлайн не зовёт в полный экипаж и заменяет просроченную ссылку',async()=>{
 const s=setup()
 const old=buttonURL(await inline(s,101))
 s.add(1801000)
 const fresh=buttonURL(await inline(s,101))
 assert.notEqual(fresh.href,old.href)
 const code=fresh.searchParams.get('startapp').slice(4)
 for(let i=1;i<20;i++)await endpoint(s,{action:'join',code,player:{role:0}},{user:user(101+i)})
 const full=await inline(s,102)
 assert.deepEqual(full.results,[])
 assert.equal(full.button.start_parameter,'play')
})
test('/room в теме чата, подписанный вход, повторный вход и возврат в полёт',async()=>{
 const api=setup()
 const message=text=>onMessage(api,{text,chat:{id:-42},message_thread_id:9,is_topic_message:true,from:user(101)})
 for(const cmd of ['привет','/room@OtherBot','/start','/help','/play','/room@TestFlightBot'])await message(cmd)
 assert.equal(api.messages.length,4)
 const msg=api.messages.at(-1),url=new URL(msg.reply_markup.inline_keyboard[0][0].url)
 assert.equal(msg.chat_id,-42);assert.equal(msg.message_thread_id,9)
 assert.equal(url.pathname,'/TestFlightBot')
 const start=url.searchParams.get('startapp')
 assert.match(start,/^fly_[a-f0-9]{32}$/)
 const code=start.slice(4)
 const send=(id,action,more={},param=start)=>endpoint(api,{code,action,...more},{user:user(id),start_param:param})
 assert.ok((await endpoint(api,{action:'hello',user:user(101)},{})).error)
 assert.deepEqual((await send(101,'hello')).room,{code,id:0})
 assert.equal((await send(102,'hello')).invite,code)
 const guest=await send(102,'join',{player:{name:'Ника',role:1}})
 assert.equal(guest.id,1)
 const {rev}=await send(102,'read')
 assert.deepEqual(await send(102,'read',{rev}),{same:true,rev})
 assert.deepEqual(await send(102,'join',{player:{role:2}}),guest)
 assert.ok((await send(103,'read',{id:0,user:user(101),token:'tg:101'})).error)
 assert.ok((await send(102,'start',{id:0})).error)
 const crew=makeCrew()
 crew[0].name='Чужой';crew[1].role=7
 await send(102,'edit',{crew})
 const match=await send(101,'start')
 assert.equal(match.crew[0].name,'Пилот 101')
 assert.equal(match.game.pilots[1].role,7)
 assert.ok(!JSON.stringify(match).includes('tg:'))
 assert.ok((await send(104,'join',{player:{role:0}})).error)
 assert.deepEqual((await send(102,'hello',{},'play')).room,guest)
 assert.deepEqual(await send(102,'join'),guest)
 assert.equal((await send(102,'leave')).left,true)
 assert.equal((await send(101,'read')).game.pilots[1].bot,true)
 await send(101,'leave')
 assert.ok((await send(101,'hello')).closed)
})
test('Без Main Mini App приглашение из группы открывает ту же комнату через личный чат',async()=>{
 const api=setup()
 api.api.getMe=async()=>({id:12345,username:'TestFlightBot'})
 const lastButton=()=>api.messages.at(-1).reply_markup.inline_keyboard[0][0]
 await onMessage(api,{text:'/room',chat:{id:-42,type:'group'},from:user(101)})
 const start=new URL(lastButton().url).searchParams.get('start')
 assert.match(start,/^fly_[a-f0-9]{32}$/)
 const chat={id:102,type:'private'}
 await onMessage(api,{text:'/start '+start,chat,from:user(102)})
 const url=new URL(lastButton().web_app.url),room=url.searchParams.get('room')
 assert.equal(url.origin,'https://app12345.tgcloud.ai')
 assert.equal(room,start.slice(4))
 const hello={action:'hello',room}
 assert.ok((await endpoint(api,hello,{})).error)
 assert.equal((await endpoint(api,hello,{user:user(102)})).invite,room)
 assert.deepEqual((await endpoint(api,hello,{user:user(101)})).room,{code:room,id:0})
 assert.ok((await endpoint(api,{...hello,room:'invalid'},{user:user(102)})).closed)
 await onMessage(api,{text:'/start play',chat,from:user(102)})
 assert.equal(lastButton().web_app.url,'https://app12345.tgcloud.ai/')
})
test('Некорректная команда не меняет состав, старое приглашение эстафеты открывает эстафету',async()=>{
 const api=setup(),ctx={user:user(101)}
 assert.ok((await endpoint(api,{action:'hello'},{...ctx,start_param:'1234abcdef56'})).relay)
 const crew=makeCrew()
 crew[7].role=-1
 assert.ok((await endpoint(api,{action:'create',crew},ctx)).error)
 const {code}=await endpoint(api,{action:'create',crew:makeCrew()},ctx)
 assert.ok((await endpoint(api,{action:'edit',crew,code},ctx)).error)
 assert.equal((await endpoint(api,{action:'read',code},ctx)).crew[7].role,7)
})
test('19 одновременных входов, 20 разных команд, единый счёт и ограничение размера KV',async()=>{
 const services=setup(),now=1000
 const {code}=await createLive(services,'p0','Капитан',null,now)
 const send=(id,action,t,other={})=>live(services,'p'+id,{code,action,...other},t)
 const all=Array.from({length:20},(_,i)=>i)
 const join=id=>send(id,'join',now+10,{player:{role:0,name:'Участник '+id}})
 const guests=await Promise.all(all.slice(1).map(join))
 assert.equal(new Set(guests.map(g=>g.id)).size,19)
 assert.ok((await join(20)).error)
 await send(0,'start',now+30)
 const control=id=>({round:1,x:.31+id*.015,y:.3+id*.019})
 await Promise.all(all.map(id=>send(id,'read',now+60,control(id))))
 const frames=await Promise.all(all.map(id=>send(id,'read',now+140,control(id))))
 assert.equal(new Set(frames.map(f=>f.rev)).size,1)
 assert.equal(new Set(frames.map(f=>f.game.meters)).size,1)
 assert.equal(new Set(frames[0].game.pilots.map(p=>p.to)).size,20)
 assert.equal(frames[0].game.players,20)
 const state=await send(0,'pause',now+150)
 assert.equal((await send(4,'read',now+990)).game.age,state.game.age)
 await send(0,'resume',now+1000)
 let largest=0,frame
 for(let t=now+2000;t<=now+185000;t+=1000){
   for(const id of all)await send(id,'read',t,control(id))
   frame=await send(0,'read',t+55,control(0))
   const string=services.kv.get('flight:'+code)
   largest=Math.max(largest,Buffer.byteLength(JSON.stringify(string)))
   if(frame.mode==='end')break
 }
 assert.equal(frame.mode,'end')
 assert.ok(largest<65536,'KV size '+largest)
 assert.equal(frame.game.players,20)
})
test('Один пуск на повторные пакеты, подмена пропавшего пилота и восстановление до истечения TTL',async()=>{
 const services=setup()
 const {code}=await createLive(services,'captain','Капитан',null,1000)
 const send=(who,action,t,extra={})=>live(services,who,{code,action,round:1,...extra},t)
 await send('guest','join',1001,{player:{role:0,name:'Ася'}})
 await live(services,'captain',{code,action:'start'},1010)
 const key='flight:'+code,room=JSON.parse(services.kv.get(key))
 room.game.pilots[0].charge=1
 services.kv.set(key,JSON.stringify(room),{ttl:1800})
 let state
 for(let t=1100;t<9000;t+=100)state=await send('captain','read',t,{fire:101})
 assert.equal(state.game.pilots[0].uses,1)
 assert.equal(state.game.pilots[1].bot,true)
 assert.deepEqual((await welcome(services.kv,'guest','play')).room,{code,id:1})
 state=await send('guest','read',9100)
 assert.equal(state.game.pilots[1].bot,false)
 assert.equal((await send('guest','read',16000)).mode,'paused')
 services.add(1801000)
 assert.ok((await send('captain','read',1810000)).closed)
})
