const buttons=[...$('roles').children]
const inks=['#ffbe72','#ff936c','#cdb8ff','#7fe3ff','#ce9eff','#f9a0cb','#b4ed81','#ffde8a']
const colors=['#ff6633','#28f1e4','#fa85d4'],lights=['#ffac72','#81fff2','#ffbde6']
const local=document.body.hasAttribute('data-rooms')
const onTelegram=coverMode==='zones'&&!local&&location.hostname.endsWith('.tgcloud.ai')
let network=local,botName='',mainApp=false,invitation=local?new URLSearchParams(location.search).get('room'):null
const prefKey=swarmMode?'razgon.swarm.v1':'razgon.crew.v1'
const zoneMode=coverMode==='zones'
const sessionKey=prefKey+(zoneMode?'.zones':coverMode?'.cover':'')+'.room.'+(invitation||'host')
const defaults=makeCrew(swarmMode)
const startFlight=coverMode?crew=>createFlock(crew,undefined,coverMode):swarmMode?createFlock:createFlight
const stepFlight=swarmMode?stepFlock:advanceFlight
let prefs={crew:defaults,auto:!swarmMode,best:0}
try{
 const saved=JSON.parse(localStorage.getItem(prefKey))
 if(saved?.crew?.length===defaults.length&&saved.crew.every(p=>roles[p.role]))prefs=saved
}catch{}
function saveLocal(){
 try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}
}
let crew=prefs.crew,me=0,flight,mode='menu',clock=0,drag=null,tg,room=null,intent=.5,queued=false
let picking=null,pending=false,alarmTimer,draft,errors=0,intentY=.655
const flying=()=>mode==='play'
const my=()=>flight.pilots[me]
const detect=list=>combos.find(c=>c.pair.every(role=>list.some(p=>p.role===role)))
function error(text){
 $('status').textContent=text;$('status').hidden=false
 clearTimeout(alarmTimer);alarmTimer=setTimeout(()=>$('status').hidden=true,4200)
}
function preset(list){
 const bot=list.find(p=>p.bot)
 if(bot)bot.role=partner(list[0].role)
 const last=list[2]
 if(last.bot&&bot!==last)last.role=[1,3,6].find(i=>!list.slice(0,2).some(p=>p.role===i))
}
function menu(){
 mode='menu';drag=null;flight=startFlight(crew);intent=my().x
 const r=crew[me].role,c=detect(crew)
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===r)))
 $('readout').textContent=roles[r].tip
 $('peer').textContent=room?'В комнате · '+crew.filter(p=>!p.bot).length+'/'+crew.length+' ›':'Экипаж · '+crew.length+' ›'
 $('headline').firstChild.textContent=coverMode?'Прикрытие · Лечи и усиливай своих':swarmMode?'Собирай кристаллы · Усиливай стаю':c?'Комбо · '+c.name:'Общие кольца · 35 секунд'
 show('menu')
}
function show(next){
 const wasPlaying=flying()
 mode=next;drag=null
 const home=mode==='menu',play=flying(),paused=mode==='paused',waiting=room&&me!==0&&!paused
 $('headline').hidden=$('intro').hidden=$('roles').hidden=$('readout').hidden=!home
 $('menu').hidden=play
 $('board').hidden=home||play
 $('back').hidden=home||play||waiting&&!zoneMode
 $('back').textContent=zoneMode&&room&&me!==0?'Выйти из комнаты':'Выбрать роль'
 $('cue').hidden=$('hud').hidden=$('flight').hidden=!play
 $('action').disabled=!!waiting
 $('action').textContent=waiting?'Ждём капитана…':home?(swarmMode?'Взлететь · 3 мин':'Взлететь · 35 с'):paused?'Продолжить':'Ещё полёт'
 if(!home)$('drawer').hidden=true
 if(!home&&!play){
   const score=Math.floor(flight.meters)
   if(!paused&&!flight.rescue&&score>prefs.best){prefs.best=score;saveLocal()}
   $('title').textContent=paused?'Пауза':flight.hearts>0?'Вышли на орбиту!':'Связь потеряна'
   $('score').textContent=score+' м'
   $('result').textContent='Общих колец '+flight.pairs+'   ·   Комбо '+flight.chain+'   ·   Прыжков '+flight.warps
   $('summary').textContent=crew[me].title+' · '+roles[my().role].name+' · Рекорд '+prefs.best+' м'
 }
 if(swarmMode)swarmPanel(home,play,paused)
 if(tg?.isVersionAtLeast?.('7.7')){
   if(play)tg.disableVerticalSwipes()
   else tg.enableVerticalSwipes()
 }
 if(play&&!wasPlaying){intent=my().x;intentY=my().toY??.655;queued=false}
 resize()
 if(play)hud()
 draw()
}
function start(){
 if(room){sync(mode==='paused'?'resume':'start');return}
 if(mode!=='paused')flight=startFlight(crew)
 show('play')
}
function pause(){
 if(!flying())return
 if(room)sync('pause')
 else {my().held=false;show('paused')}
}
function steer(to,y=intentY){
 if(!flying())return
 intent=clampX(to)
 if(coverMode){
   intentY=clampY(y)
   if(!room)my().toY=intentY
 }
 if(!room)my().to=intent
}
function release(){
 if(!flying())return
 if(swarmMode&&my().offer){
   if(!zoneMode)chooseMod(intent>.5?1:0)
   return
 }
 if(room){queued=true;if(zoneMode)sync()}
 else if(flight.rescue)releaseRescue(flight)
 else if(swarmMode)castFlock(flight,me)
 else launch(flight,me)
}
function hud(){
 if(swarmMode){swarmHud();return}
 const s=flight,p=my(),r=roles[p.role],using=p.until>s.age,full=p.charge===1
 const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
 set('height',Math.floor(s.meters)+' м')
 set('hp','♥'.repeat(s.hearts)+'♡'.repeat(4-s.hearts))
 set('time','0:'+String(Math.ceil(duration-s.age)).padStart(2,'0'))
 const hint=p.drafting||p.role===7?'Веди по следу':p.x<wake(s,depth(s,p))?'К следу вправо →':'← К следу влево'
 const tip=p.hidden?'Внутри Матрёшки':using?r.name+' · '+(p.until-s.age).toFixed(1).replace('.',',')+' с'
  :full?(drag===null?'Коснись и отпусти':'Отпусти палец!'):hint+' · '+Math.floor(100*p.charge)+'%'
 set('guide',tip)
 const combo=s.comboEnd>s.age?combos[s.combo]:null
 set('call',combo?combo.name+'! +110 м':s.age<s.msgEnd?s.msg:full?r.name+' · заряд готов':'')
 if(full&&!$('steer').classList.contains('full')&&tg?.isVersionAtLeast?.('6.1'))tg.HapticFeedback?.impactOccurred?.('light')
 $('steer').classList.toggle('full',full)
 $('fill').style.width=((using?(p.until-s.age)/r.time:p.charge)*100)+'%'
 $('thumb').style.left='clamp(25px,'+100*intent+'%,100% - 25px)'
 $('steer').setAttribute('aria-valuenow',Math.round(intent*100))
}
const span=()=>Math.min(w,h*.95)
const px=x=>w*.5+(x-.5)*span()
function rock(x,y,k,t){
 push(x,y,k,t)
 glow(0,0,45,'#ff553c66')
 path([-26,-9,-18,-22,-2,-27,15,-23,27,-5,24,12,10,25,-9,24,-24,14],'#a54653','#4c2947',3.3)
 path([-24,-9,-17,-21,-2,-25,14,-21,23,-7,14,-4,4,-13,-10,-9,-21,5],'#ff8b57')
 path([-20,13,-8,16,5,12,18,3,22,10,9,23,-8,22],'#762f4b')
 for(const [a,b,r] of [[-8,3,7],[9,-7,5],[9,10,3]]){
   ball(a,b,r,'#652e49','#dc6453',1.8)
   ellipse(a-1,b+2,r*.66,r*.42,'#953d4f')
 }
 pop()
}

function gate(s,r){
 const y=(tail+s.distance-r.z)*h
 let x=px(r.x)
 const lit=r.hits>0,colour=r.portal?'#efb4ff':lit?'#70fff4':lemon
 const size=span()/330*(r.portal?1.14:1)
 push(x,y,size,clock*(r.portal?2.45:1.28))
 glow(0,0,49,colour+'8c')
 if(r.portal){
   ball(0,0,34,'#51248599','#915bff',5)
   for(let j=0;j<3;j++){
     g.rotate(turn/3);g.beginPath();g.arc(0,0,40,.25,1.73);paint('',colour,2)
     ball(42,0,3,'#ffffff')
   }
 }
 ball(0,0,26,r.portal?'#2a164d':'#164b6c66',navy,9)
 ball(0,0,26,'',colour,5.5)
 for(let i=0;i<4;i++){g.rotate(pi/2);box(-3.5,22,7,8,2,cream,navy,1.3)}
 if(r.portal){
   for(let i=0;i<16;i++){const a=i*.76;ball(i*1.23*cos(a),i*1.23*sin(a),1.2+i*.085,colour)}
 }else star(0,0,lit?14:10,cream)
 pop()
}
function ribbon(s){
 const distance=s.distance
 const left=[],right=[],stream=[]
 for(let i=0;i<=64;i++){
   const y=i/64,z=tail+distance-y
   left.push(px(center(z)-.193),y*h)
   right.unshift(px(center(z)+.193),y*h)
 }
 path([...left,...right],'#0e477453')
 for(const edge of [left,right]){
   line(edge,'#296ba466',7);line(edge,'#ceffff8f',2)
 }
 const top=Math.min(...s.pilots.map(p=>p.y))
 for(let i=0;i<=24;i++){
   const y=top+i/24*(.819-top)
   const z=tail+distance-y
   stream.push(px(wake(s,z)),y*h)
 }
 g.save()
 const light=g.createLinearGradient(0,top*h,0,.82*h)
 light.addColorStop(0,s.pilots[me].y===top?'#ffe790d9':'#8effffd2');light.addColorStop(.59,s.pilots[me].y===top?'#ff8e3d99':'#43fbf98f');light.addColorStop(1,'#6fffff00')
 line(stream,light,span()*.112)
 g.setLineDash([6,9]);g.lineDashOffset=-clock*30
 line(stream,light,4);g.restore()
}
function craft(p,k){
 const s=flight,home=mode==='menu',mine=p.id===me,role=p.role
 const x=px(p.x),y=p.y*h+(home?Math.sin(clock*2+p.id)*3:0)
 const color=colors[p.id],on=p.until>s.age
 if(p.hidden)return
 push(x,y,k)
 if(mine)ball(0,0,34,'#fff6b725',p.charge===1?lemon:'#ffffffb8',p.charge===1?4:1.75)
 if((role===2&&on)||boost(s,2)){
   ball(0,0,38,'#a59aff70','#dcc8ff',3);g.globalAlpha=.6
 }
 if(role===4){
   push(0,0,1,-clock*2)
   ellipse(0,0,36,13,'#45146f7d','#e4b7ff',3)
   ball(35,0,5,'#fff4d6')
   pop()
 }
 if(role===5){
   ball(0,1,on?46:30,on?'#fa8dacdd':'#fa8dac83','#ffe6ab',3)
   for(let j=0;j<7;j++)star(25*cos(j*.9),25*sin(j*.9),4,'#ffffe9')
 }
 if(role===7){
   box(-23,-19,46,42,7,'#b67d50',navy,3)
   line([-20,-16,20,19],'#ffcb71',5);line([19,-16,-19,19],'#ffcb71',5)
 }
 if(role===6)for(const d of [-1,1]){
   line([d*12,-8,d*24,-22,d*28,-16],navy,6)
   ball(d*28,-16,4,'#d7f662')
 }
 if(on&&(role===0||role===6)){
   glow(0,14,66,'#ffec92ce');path([-12,19,0,105+sin(25*clock)*7,12,19],'#ffe679cf')
 }
 rocket(0,0,p.tilt,clock,!home,color)
 if(role===1){
   path([-28,-8,0,on?-48:-36,28,-8,0,-20],on?lemon:'#ffe4b2',navy,2.4)
 }
 if(role===3){
   line([-23,10,-23,27,-16,27,-16,20],'#fff4c9',4);line([23,10,23,27,16,27,16,20],'#fff4c9',4)
 }
 if(role===0)for(const d of [-1,1])path([d*12,2,d*29,-5,d*21,14],'#ffcb5c',navy,2)
 if(role===5&&on&&active(s,5)===p){
   for(const q of s.pilots)if(q.hidden)ball((q.id===(p.id+1)%3?-1:1)*12,22,6,colors[q.id],navy,2)
 }
 pop()
 if(home||mine&&s.age<1.6){
   g.font='800 12px system-ui';g.textAlign='center';g.textBaseline='middle'
   const text=mine?'Ты':crew[p.id].name.slice(0,10)
   const width=g.measureText(text).width+18
   let side=x<w*.5?1:-1
   const xx=clip(x+side*(k*31+width/2),width/2+3,w-width/2-3)
   box(xx-width/2,y-11,width,22,10,navy)
   g.fillStyle=lights[p.id];g.fillText(text,xx,y)
 }
}
function draw(){
 if(!w||!h||!flight)return
 if(swarmMode){drawSwarm();return}
 const s=flight,k=Math.min(span()/450,h/538,1.15),age=s.age,home=mode==='menu'
 sky(s.meters,clock)
 ribbon(s)
 if(s.warp>age||active(s,0)||active(s,6)){
   const portal=s.warp>age
   for(let i=0;i<27;i++){
     const x=(i*.618%1)*w,y=(clock*(1.9+(i%4)*.26)+i*.371)%1*h
     line([x,y,x,y-18-i%7*7],portal?'#ebd1ffb8':'#fffad887',1+i%3)
   }
   if(portal){
     const u=1-(s.warp-age)
     push(w*.5,h*.45,1,clock);g.globalAlpha=1-u
     ball(0,0,(.05+u)*w,'#b782ff55','#ffdcff',12);pop()
   }
 }
 for(const r of s.events){
   const y=(tail+s.distance-r.z)*h
   if(y<-56)break
   if(y>h+50||r.gone||r.seen===7||home)continue
   if(r.gate)gate(s,r)
   else rock(px(r.x),y,span()/383,clock*.83+r.z*3)
 }
 const hole=active(s,4)
 if(hole){
   const x=px(hole.x),y=h*hole.y,R=span()*.235
   glow(x,y,R*1.6,'#391054c8')
   push(x,y,1,clock*5)
   for(let j=0;j<4;j++){
     g.rotate(Math.PI/2)
     g.beginPath();g.arc(0,0,R*.87,0,1.21);paint('',j%2?'#faecff':'#bc98ff',4)
     ellipse(R*.72,0,R*.34,5,'#e1c0ff70')
   }
   pop()
 }
 for(const p of s.pilots){
   const on=age<p.until
   if(p.role===0&&p.charge>0||on&&[3,6,7].includes(p.role)){
     const q=s.pilots[on?p.link:(p.id+1)%3]
     if(p.hidden||q.hidden)continue
     const rope=[px(q.x),q.y*h,px(p.x),p.y*h]
     line(rope,'#10385888',5)
     line(rope,on?'#9efffd':p.charge===1?lemon:'#ffce87',2+p.charge*2)
   }
 }
 for(const p of s.pilots)if(p.id!==me)craft(p,k*.92)
 craft(my(),k)
 for(const f of s.fx){
   const t=age-f.at
   for(let i=0;i<13;i++)star(px(f.x+cos(i*2.39)*t*.25),h*(f.y+sin(i*2.39)*t*.17),k*(1-t/.46)*9,f.tint)
 }
 if(s.flash>age){g.fillStyle='rgba(255,60,55,'+(s.flash-age)+')';g.fillRect(0,0,w,h)}
}
function plan(){
 if(swarmMode){$('plan').textContent='20 мест. Боты уступают их друзьям до старта.';return}
 const c=detect(draft)
 $('plan').textContent=c?c.name+' · '+c.pair.map(i=>roles[i].name).join(' + ')+'. '+c.text+'.':'Подбери напарника. Для твоего комбо нужен класс «'+roles[partner(draft[me].role)].name+'».'
}
function fields(){
 $('members').replaceChildren()
 draft.forEach((p,i)=>{
   const box=document.createElement('div')
   box.className='member'
   box.innerHTML='<b></b><input maxlength="12" placeholder="Позывной"><select></select><input maxlength="30" placeholder="Лычка в экипаже">'
   const [label,name,select,title]=box.children
   label.textContent=(i===me?'Ты':p.bot?'Бот':'Игрок')+' · '+(i+1)
   label.style.color=lights[i%3]
   name.value=p.name;title.value=p.title
   name.setAttribute('aria-label','Позывной '+(i+1))
   title.setAttribute('aria-label','Лычка '+(i+1))
   select.setAttribute('aria-label','Класс '+(i+1))
   name.disabled=select.disabled=i!==me&&(me!==0||!p.bot)
   title.disabled=i!==me&&me!==0
   name.oninput=()=>p.name=name.value
   title.oninput=()=>p.title=title.value
   roles.forEach((r,j)=>select.add(new Option(r.name,j,false,p.role===j)))
   select.onchange=()=>{
     p.role=Number(select.value)
     if(i!==me)$('auto').checked=false
     else if($('auto').checked){preset(draft);fields()}
     plan()
   }
   $('members').append(box)
 })
 plan()
}
function editor(){
 draft=crew.map(p=>({...p}))
 $('drawer').hidden=$('teamPanel').hidden=false
 $('joinPanel').hidden=true
 $('auto').checked=!swarmMode&&prefs.auto&&me===0&&crew.some(p=>p.bot)
 $('check').hidden=swarmMode||me!==0||!crew.some(p=>p.bot)
 $('info').textContent=room?'Капитан запускает полёт. Друзья заменяют ботов по ссылке.':'Задай позывные, классы и лычки. В свободных креслах летят боты.'
 $('create').hidden=!network||!!room
 $('share').hidden=!onTelegram||!room
 $('linkbox').hidden=!room
 if(room){
   $('online').textContent='В комнате '+crew.filter(p=>!p.bot).length+' из '+crew.length
   $('leave').textContent=me===0?'Закрыть комнату':'Выйти'
   $('invite').value=inviteLink()
   $('where').textContent=['127.0.0.1','localhost','[::1]'].includes(location.hostname)?'Локальный тест. Открой ссылку в другой вкладке на этом компьютере.':'Ссылка даёт доступ к экипажу. Отправляй её только своим.'
 }
 fields()
}
function finishEdit(){
 for(const [i,p] of draft.entries()){
   p.name=p.name.trim()||'Пилот '+(i+1)
   p.title=p.title.trim()||'Пилот'
 }
 if($('auto').checked)preset(draft)
 if(me===0)prefs.auto=$('auto').checked
 if(!room){prefs.crew=crew=draft;saveLocal();menu()}
}
$('peer').onclick=editor
$('close').onclick=()=>{$('drawer').hidden=true}
$('auto').onchange=()=>{if($('auto').checked){preset(draft);fields()}}
$('save').onclick=()=>{
 finishEdit()
 if(room)sync('edit',draft)
 $('drawer').hidden=true
}
buttons.forEach((b,i)=>{
 b.style.setProperty('--ink',inks[i])
 b.onclick=()=>{
   if(mode!=='menu')return
   crew[me].role=i
   if(me===0&&prefs.auto)preset(crew)
   if(room)sync('edit',crew)
   else saveLocal()
   menu()
 }
})
async function request(payload){
 let data
 if(onTelegram){
   data=await new Promise((ok,no)=>{
     const deadline=setTimeout(()=>no(Error('Нет ответа от Telegram')),7000)
     tg.Serverless.call('flight',payload,(err,value)=>{
       clearTimeout(deadline)
       if(err||!value)no(Error('Нет связи с игрой. Открой её заново из Telegram.'))
       else ok(value)
     })
   })
 }else{
   const response=await fetch('/party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,swarm:swarmMode,cover:coverMode})})
   data=await response.json()
 }
 if(data.error&&payload.action!=='hello')throw Object.assign(Error(data.error),{closed:data.closed})
 return data
}
async function enter(create){
 const btn=$(create?'create':'join')
 if(btn.disabled||room)return
 btn.disabled=true
 try{
   if(create)finishEdit()
   const data=await request(create?{action:'create',crew}:{action:'join',code:invitation,player:{...crew[0],name:$('guestName').value.trim()||'Новый пилот'}})
   room=data;me=room.id;crew=crew.map(p=>({...p}))
   if(local)try{sessionStorage.setItem(sessionKey,JSON.stringify(room))}catch{}
   $('drawer').hidden=true
   await sync('restore')
   if(create&&room){editor();$('linkbox').scrollIntoView({block:'nearest'})}
 }catch(e){error(e.message)}
 finally{btn.disabled=false}
}
$('create').onclick=()=>enter(true)
$('join').onclick=()=>enter(false)
function inviteLink(){
 return onTelegram?'https://t.me/'+botName+(mainApp?'?startapp=fly_':'?start=fly_')+room.code:location.origin+location.pathname+'?room='+room.code
}
$('share').onclick=()=>{
 if(!room||!botName)return
 const params=new URLSearchParams({url:inviteLink(),text:'Летим вместе? Выбирай роль в нашей стае 🚀'})
 if(tg?.openTelegramLink)tg.openTelegramLink('https://t.me/share/url?'+params)
 else $('copy').click()
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('invite').value);$('copy').textContent='Скопировано'}
 catch{$('invite').select();$('copy').textContent='Выделено'}
 setTimeout(()=>$('copy').textContent='Скопировать',1800)
}
$('leave').onclick=()=>sync('leave')
let timer,commands=[],shotId=0,serverAge=0
function disconnect(){
 clearTimeout(timer);commands=[];room=null;me=0;crew=prefs.crew;shotId=0;picking=null;queued=false
 if(local)try{sessionStorage.removeItem(sessionKey)}catch{}
 $('drawer').hidden=true;menu()
}
async function sync(action='read',list){
 if(!room)return
 if(action!=='read')commands.push({action,crew:list})
 if(pending)return
 clearTimeout(timer);pending=true
 const cmd=commands.shift()||{action:'read'}
 const release=queued,pick=picking;queued=false
 if(!zoneMode)picking=null
 if(zoneMode&&release)shotId=Date.now()
 const sentAt=performance.now()
 try{
   const data=await request({...room,...cmd,...pick,x:coverMode&&!flying()?undefined:intent,y:coverMode&&flying()?intentY:undefined,held:drag!==null,release,fire:shotId})
   errors=0
   if(data.left){disconnect();return}
   if(data.same)return
   if(zoneMode){
     if(data.rev<room.rev)return
     if(room.round!==data.round){picking=null;shotId=0}
     room.rev=data.rev;room.round=data.round
   }
   const changed=JSON.stringify(crew)!==JSON.stringify(data.crew)
   crew=data.crew
   if(data.game){
     const was=flying()&&data.mode==='play'
     const previous=flight.age
     flight=data.game
     if(zoneMode){
       if(my().fire===shotId)shotId=0
       if(picking&&my().level!==picking.level)picking=null
       serverAge=flight.age
       if(was){
         const lead=Math.max(previous-serverAge,(performance.now()-sentAt)/2000)
         predict(Math.min(.18,lead))
       }
     }
   }
   if(data.mode!==mode||data.mode==='menu'&&(changed||cmd.action==='restore')){
     if(data.mode==='menu'){
       menu()
       if(!$('drawer').hidden&&changed)editor()
     }else show(data.mode)
   }
 }catch(e){
   errors++
   if(e.closed||!zoneMode&&errors>=3||e.message.includes('закрыта')){disconnect();error(e.message)}
   else if(zoneMode){
     if(errors===2)error('Восстанавливаем связь с комнатой…')
     if(cmd.action!=='read')error(e.message)
   }
 }finally{
   pending=false
   if(room&&(!zoneMode||!document.hidden)){
     const interval=zoneMode?Math.max(14,85-(performance.now()-sentAt)):38
     timer=setTimeout(()=>sync(),commands.length?0:errors?750:flying()?interval:500)
   }
 }
}
$('action').onclick=start
$('pause').onclick=pause
$('back').onclick=()=>room?sync(zoneMode&&me!==0?'leave':'home'):menu()
function attachControls(el){
 let startY,originY,lastX,lastY,relative
 function move(e){
   if(zoneMode)touchGlow(e)
   if(relative){
     // Incremental travel lets the thumb reverse immediately at a boundary.
     const dx=e.clientX-lastX,dy=e.clientY-lastY
     lastX=e.clientX;lastY=e.clientY
     const cx=flight.rescue?.5:course(flight.distance+.65-my().y)
     const x=laneX(intent,cx)+dx/(span()*.62)
     steer(laneX(x,cx),intentY+dy/Math.min(h*.42,230))
     return
   }
   const b=el.getBoundingClientRect()
   const y=el===canvas?(e.clientY-b.top)/b.height:originY+(e.clientY-startY)/178
   steer(.5+(e.clientX-b.left-b.width/2)/(el===canvas?span():b.width),y)
 }
 el.onpointerdown=e=>{
  if(!flying()||!e.isPrimary||drag!==null||e.target.closest('button'))return
  e.preventDefault()
  drag=e.pointerId
  relative=zoneMode&&(el!==canvas||e.pointerType!=='mouse')
  lastX=e.clientX;lastY=e.clientY
  startY=e.clientY;originY=intentY
  try{el.setPointerCapture?.(drag)}catch{}
  if(zoneMode)touchGlow(e,true)
  if(!relative)move(e)
 }
 el.onpointermove=e=>{if(e.pointerId===drag)move(e)}
 el.onpointerup=e=>{
   if(e.pointerId!==drag)return
   if(relative&&(e.clientX!==lastX||e.clientY!==lastY))move(e)
   drag=null;release()
 }
 el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null}
}
attachControls(canvas)
// The control surface stays mounted when the upgrade cards replace the gauge.
attachControls($(zoneMode?'flight':'steer'))
document.addEventListener('keydown',e=>{
 if(e.code==='Escape'){if(!$('drawer').hidden)$('drawer').hidden=true;else pause()}
 if(!flying())return
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();steer(intent+(e.code==='ArrowLeft'?-.055:.055))
 }
 if(coverMode&&(e.code==='ArrowUp'||e.code==='ArrowDown')){
   e.preventDefault();steer(intent,intentY+(e.code==='ArrowUp'?-.055:.055))
 }
 if(swarmMode&&my().offer&&['Digit1','Digit2'].includes(e.code))chooseMod(Number(e.code.slice(-1))-1)
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)release()}
})
function background(){
 if(zoneMode&&room){drag=null;clearTimeout(timer);return}
 pause()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)background()
 else if(room&&zoneMode)sync('restore')
})
function fit(){resize();draw()}
window.addEventListener('resize',fit)
if(window.ResizeObserver)new ResizeObserver(fit).observe($('view'))
function openRoom(){
 if(room){me=room.id;sync('restore')}
 else if(invitation){$('drawer').hidden=false;$('teamPanel').hidden=true;$('joinPanel').hidden=false}
}
window.addEventListener('DOMContentLoaded',async()=>{
 tg=window.Telegram?.WebApp
 if(onTelegram&&(!tg?.initData||!tg.Serverless?.call)){error('Для игры с друзьями открой приложение в Telegram.');return}
 if(!tg)return
 tg.ready()
 tg.expand()
 tg.onEvent('deactivated',background)
 if(zoneMode)tg.onEvent('activated',()=>{if(room)sync('restore')})
 fit()
 if(!onTelegram)return
 try{
   const state=await request({action:'hello',room:new URLSearchParams(location.search).get('room')})
   if(state.relay){location.replace('/relay.html'+location.search+location.hash);return}
   if(state.error){error(state.error);if(!state.bot)return}
   botName=state.bot;mainApp=state.main;network=true
   if(state.name&&crew[0].name===defaults[0].name)crew[0].name=state.name
   $('guestName').value=state.name||crew[0].name
   if(mode!=='menu')return
   room=state.room||null;invitation=state.invite||null
   me=room?.id??0;menu();openRoom()
 }catch(e){error(e.message)}
})

if(swarmMode)setupSwarm()
let prev=0
// Only the server can advance a real match. Cap the disposable visual prediction
// so a silent connection cannot carry a pilot past an obstacle indefinitely.
function predict(dt){
 if(my().bot)return
 my().to=intent;my().toY=intentY
 for(let left=Math.min(dt,serverAge+.18-flight.age);left>.00001&&!flight.done;left-=1/60)
   stepFlock(flight,Math.min(1/60,left))
}
function advance(now){
 if(now<=prev)return
 const dt=prev===0?0:Math.min(.10,(now-prev)/1000)
 prev=now
 if(flying()||mode==='menu'){
   clock+=dt
   if(flying()){
     if(room&&zoneMode)predict(dt)
     if(!room){
       my().held=drag!==null
       const step=flight.rescue?stepRescue:stepFlight
       for(let left=dt;left>.00001&&!flight.done;left-=1/60)step(flight,Math.min(1/60,left))
       if(flight.done)show('end')
     }
     if(flying())hud()
   }
   draw()
 }
}
menu()
if(local)try{room=JSON.parse(sessionStorage.getItem(sessionKey))}catch{}
if(local)openRoom()
function loop(now){advance(now);requestAnimationFrame(loop)}
requestAnimationFrame(loop)
// Some embedded previews suspend animation frames while timers still run.
if(window.parent!==window) setInterval(()=>{
 const now=performance.now()
 if(flying()&&now-prev>65)advance(now)
},70)
