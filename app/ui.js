const tg=offline?null:window.Telegram?.WebApp
const localTeams=new Map()
let localSeat=0,team=null,code='',pending=false,bot='',timer
const escapeHTML=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
const btn=(label,id,style='sub')=>'<button class="'+style+'" id="'+id+'">'+label+'</button>'
const fm=m=>m.toLocaleString('ru')+' м'
const bind=(id,fn)=>{if($(id))$(id).onclick=fn}
const roleColor=['#fb7c3e','#29a7c7','#60b974']
function teamCode(){
  const bytes=new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes,b=>(b%36).toString(36)).join('')
}
function saved(){
  try{return localStorage.getItem('razgon-crew')}catch{return null}
}
function remember(){
  if(offline||!(team?.me>=0))return
  try{localStorage.setItem('razgon-crew',code)}catch{}
  if(!tg && location.search) history.replaceState(null,'','/')
}
function freeRole(){
  const index=roles.findIndex((r,i)=>!team?.pilots.some(p=>p.role===i))
  return index<0?0:index
}
const autoName=()=> 'Авось-'+parseInt(code.slice(-4),36)%10000
const nickname=()=> 'Пилот '+((team?.pilots.length||0)+1)
function alertUser(message){
  clearTimeout(timer)
  $('error').textContent=message
  $('error').hidden=!message
  timer=setTimeout(()=>$('error').hidden=true,6000)
}
async function request(action,data={}){
  const payload={code,action,...data}
  let result
  if(offline){
    const current=localTeams.get(code)
    if(action==='board'){
      return {top:Array.from(localTeams,([k,v])=>({name:v.name,score:total(v),size:v.pilots.length,mine:k===code})).filter(t=>t.size===data.size&&t.score).sort((a,b)=>b.score-a.score)}
    }
    const value=action==='read'?current:change(current,localSeat,payload)
    if(value)localTeams.set(code,value)
    return {team:value?publicTeam(value,localSeat):null}
  }
  if(location.hostname.endsWith('.tgcloud.ai')){
    if(!tg?.Serverless?.call)throw Error('Запусти приложение в Telegram.')
    result=await new Promise((ok,no)=>tg.Serverless.call('relay',payload,(e,v)=>e?no(Error('Ошибка Telegram. Открой мини-приложение заново.')):ok(v)))
  }else{
    const res=await fetch('/relay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
    result=await res.json()
  }
  if (result.error)throw Error(result.error)
  return result
}
function updateFooter(){
  const me=team?.pilots[team.me]
  const role=me?.role??active.run.role
  $('teamBtn').textContent=team?.pilots.length?'Экипаж '+team.pilots.length+'/3':'Экипаж'
  $('player').innerHTML='<span style="color:'+roleColor[role]+'">●</span> '+escapeHTML(me?.nick||'Ты')+' · '+roles[role][0]+' ›'
  $('best').textContent=(team?team.name+' · '+fm(team.total):offline?'На одном устройстве':'До 3 пилотов')
}
function dialog(title,content,close=back){
  $('sheet').hidden=false
  $('dialog').innerHTML='<div class="row"><h2>'+escapeHTML(title)+'</h2>'+(close?'<button class="close" aria-label="Закрыть">×</button>':'')+'</div>'+content
  $('sheet').scrollTop=0
  if(close)$('dialog').querySelector('.close').onclick=close
}
function back(){
  if(active?.done)return summary()
  $('sheet').hidden=true
}
function again(){
  initRun()
  $('sheet').hidden=true
}
function profile(leg,role,nick,name){
  return {create:!team,leg,role,nick:nick||team?.pilots[team?.me]?.nick||nickname(),name:name||team?.name||autoName()}
}
async function save(action,data){
  if(pending)return false
  pending=true
  try{
    team=(await request(action,data)).team
    remember()
    updateFooter()
    return true
  }catch(e){alertUser(e.message);return false}
  finally{pending=false}
}
function roster(){
  if(!team)return ''
  return '<div class="s">'+team.pilots.map((p,i)=>
    '<div class="row pad"><div><b>'+escapeHTML(p.nick)+(i===team.me?' • ты':'')+'</b><div class="low">'+roles[p.role][0]+(p.bonus&&i<2?' · передаёт щит':'')+'</div></div><b>'+fm(p.points)+'</b></div>'
  ).join('')+'</div>'
}
async function finishRun(s){
  const {leg,run,taps,gift}=s
  s.was=team?.pilots[team?.me]?.points||0
  s.bonus=!!team?.pilots[team.me]?.bonus
  s.submit={...profile(leg,run.role),taps,gift}
  s.saved=!run.points
  if(run.points){
    s.saved=await save('score',s.submit)
  }
  if(active===s)summary()
}
function summary(){
  const s=active,r=s.run
  const fresh=r.points>s.was
  const title=!s.saved?'Полёт не записан':fresh?'Рекорд пилота!':r.points?'Посадка':'Чуть мимо!'
  const gift=s.leg<2&&r.perfect>=3
  const pass=!team?'Экипаж':offline?'Передать ход':'Пригласить друга'
  dialog(title,`
    <div class="record"><div class="label">ТВОЙ ЭТАП</div><div class="number">${fm(r.points)}</div>
    Колец — ${r.hits} · В центр — ${r.perfect}</div>
    <p>${!s.saved?'Попробуй сохранить ещё раз. При конфликте обнови экипаж.':!r.points?'Жди, пока кольцо вспыхнет зелёным, и нажми на поле.':s.bonus&&s.leg<2?'Твой щит уже доступен следующему пилоту.':gift?'Ты заработал щит для следующего пилота!':s.leg<2?'Попади в центр трёх колец за полёт, чтобы дать другу щит.':'Последний этап. Каждый пилот может улучшить свой рекорд.'}</p>
    ${team?'<div class="row pad"><b>'+escapeHTML(team.name)+'</b><b>'+fm(team.total)+'</b></div>':''}
    <div class="s">${btn(s.saved?'Ещё полёт':'Сохранить','again','main')}</div>
    <div class="pair s">${btn(team?.pilots.length===3?'Экипаж':pass,'pass')}${btn(s.saved?(offline?'Рекорды':'Мир'):'Заново','leaders')}</div>`,null)
  bind('again',async()=>{
    if(s.saved)return again()
    s.saved=await save('score',s.submit)
    summary()
  })
  bind('pass',()=>team?.pilots.length===3?crewMenu():handoff())
  bind('leaders',()=>s.saved?board():again())
}
function edit(){
  const idx=team?.me??-1
  const me=team?.pilots[idx]
  const leg=me?idx:team?.pilots.length||0
  let role=me?.role??freeRole()
  dialog(!team?'Свой экипаж':me?'Профиль':team.name,`
  <div class="pair s">${leg===0?'<label>Экипаж<input maxlength="22" id="name" value="'+escapeHTML(team?.name||autoName())+'"></label>':''}
  <label>Твой позывной<input id="nick" maxlength="14" value="${escapeHTML(me?.nick||nickname())}"></label></div>
  <div class="pair s">${roles.map(([r],i)=>'<button data-role="'+i+'" '+(team?.pilots.some((p,k)=>p.role===i&&k!==idx)||me?.points&&role!==i?'disabled':'')+'>'+r+'</button>').join('')}</div>
  <p id="ability"></p>
  <div class="low">${me?.points?'Лычка закреплена за твоим рекордом.':'У каждого своя лычка. Выбор закрепится после первого рекорда.'}</div>
  <div class="s">${btn(!team?'Создать экипаж':me?'Сохранить':'Занять место '+(leg+1),'save','main')}</div>
  ${!offline&&!team?'<div class="s">'+btn('Войти по коду','join')+'</div>':''}`)
  function choose(i){
    role=i
    for(const b of document.querySelectorAll('[data-role]'))b.classList.toggle('active',+b.dataset.role===i)
    $('ability').textContent=roles[i][1]
  }
  for(const b of document.querySelectorAll('[data-role]'))b.onclick=()=>choose(+b.dataset.role)
  choose(role)
  bind('save',async()=>{
    if(!$('nick').value.trim()||$('name')&&!$('name').value.trim())return alertUser('Нужно заполнить оба поля')
    if(await save('profile',profile(leg,role,$('nick').value,$('name')?.value))){
      again()
      if(!me && leg===0)crewMenu()
    }
  })
  bind('join',joinByCode)
}
async function handoff(){
  if(!team)return edit()
  if(offline){
    localSeat=team.pilots.length
    team=(await request('read')).team
    initRun()
    edit()
    return
  }
  let link=new URL('/',location.origin)
  link.searchParams.set('crew',code)
  if(tg){
    try{
      bot ||= (await request('bot')).username
      link=new URL('https://t.me/'+bot+'?startapp='+code)
    }catch{link=null}
  }
  dialog('Позвать друга',`
    <p>Друг займёт свободное место и продолжит с высоты экипажа. Ссылка открывает доступ к вашей команде.</p>
    <label>Код экипажа<input readonly id="teamCode" value="${code}"></label>
    ${link?'<label class="s">Приглашение<input id="url" readonly></label>':''}
    <div class="s">${btn('Скопировать '+(link?'ссылку':'код'),'copy','main')}</div>
    ${tg&&link?'<div class="s">'+btn('Поделиться в Telegram','share')+'</div>':''}
    <p class="low">${['localhost','127.0.0.1'].includes(location.hostname)?'Локальный сервер. Ссылка работает на этом компьютере в другом браузере.':''}</p>`,crewMenu)
  if(link)$('url').value=link.href
  bind('copy',async()=>{
    const field=link?$('url'):$('teamCode')
    try{await navigator.clipboard.writeText(field.value);$('copy').textContent='Скопировано!'}
    catch{field.select();$('copy').textContent='Выделено для копирования'}
  })
  bind('share',()=>tg.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link.href)+'&text='+encodeURIComponent(team.name+' · Продолжи наш полёт!')))
}

async function loadTeam(nextCode){
  if(pending)return
  pending=true
  try{
    const r=await request('read',{code:nextCode})
    if(!r.team)throw Error('Экипаж не найден. Проверь код.')
    code=nextCode;team=r.team;remember()
    again()
    if(team.me===-1 && team.pilots.length<3)edit()
    else showCrew()
  }catch(e){alertUser(e.message);if(!active)again()}
  finally{pending=false}
}
function joinByCode(){
  dialog('Войти в экипаж','<p>Вставь код из приглашения.</p><input id="entry" aria-label="Код экипажа" maxlength="12" placeholder="Код экипажа"><div class="s">'+btn('Войти','enter','main')+'</div>',crewMenu)
  bind('enter',() => loadTeam($('entry').value.trim().toLowerCase()))
}
async function crewMenu(){
  if(pending)return
  if(!team)return edit()
  if(!offline){
    try{
      pending=true
      const loaded=(await request('read')).team
      if(loaded)team=loaded
      if(!active?.taps.length) initRun()
      else updateFooter()
    }catch{alertUser('Не получилось обновить состав.')}
    finally{pending=false}
  }
  showCrew()
}
function showCrew(){
  const mine=team.me>=0
  const room=team.pilots.length<3
  dialog(team.name,`
    <div class="row"><b>${fm(team.total)}</b><span class="low">Сумма лучших этапов</span></div>
    ${roster()}
    <p class="low">${mine?'Три попадания в центр дают щит следующему пилоту. Лучший результат остаётся.':room?'Займи место, чтобы передать капсулу дальше.':'Свободных мест нет.'}</p>
    ${room?'<div class="s">'+btn(mine?(offline?'Передать ход':'Пригласить друга'):'Занять место','invite','main')+'</div>':''}
    <div class="pair s">${mine?btn('Лычка','edit'):''}${offline?btn('Сменить пилота','switcher'):btn('Войти по коду','join')}</div>
    <div class="pair s">${btn('Новый экипаж','newCrew')}${mine?btn('Лететь','go'):''}</div>`)
  bind('invite',mine?handoff:edit);bind('edit',edit);bind('go',()=>active?.done?again():back());bind('join',joinByCode)
  bind('switcher',()=>{
    dialog('Передайте устройство',team.pilots.map((p,i)=>'<div class="s">'+btn(escapeHTML(p.nick)+' · '+roles[p.role][0],'seat'+i)+'</div>').join(''),showCrew)
    team.pilots.forEach((p,i)=>bind('seat'+i,async()=>{localSeat=i;team=(await request('read')).team;again()}))
  })
  bind('newCrew',()=>{
    dialog('Новый экипаж', '<p>'+(offline?'Прежний результат останется в рекордах до закрытия страницы.':'Сохрани код, чтобы вернуться в эту команду.')+'</p>'+(offline?'':'<input readonly value="'+code+'">')+'<div class="s">'+btn('Начать заново','confirm','main')+'</div>',showCrew)
    bind('confirm',()=>{code=teamCode();team=null;localSeat=0;again();edit()})
  })
}
async function board(size=team?.pilots.length||1){
  if(pending)return
  pending=true
  try{
    const {top}=await request('board',{size})
    const rows=top.map((r,i)=>'<div class="row pad '+(r.mine?'mine':'')+'"><span>'+(i+1)+'. '+escapeHTML(r.name)+(r.mine?' • вы':'')+'</span><b>'+fm(r.score)+'</b></div>').join('')
    dialog(offline?'Рекорды игры':'Мировой зачёт',`
      <div class="pair s">${['Один','Дуэты','Тройки'].map((l,i)=>btn(l,'b'+i,size===i+1?'active':'')).join('')}</div>
      <div class="scroll s">${rows||'<p>Пока нет полётов в этом зачёте.</p>'}</div>
      <p class="low">${offline?'На этом устройстве до перезагрузки. В сетевой версии — общий рейтинг команд.':'Топ-20 экипажей на этом сервере. Складываются личные рекорды.'}</p>`)
    for(let i=0;i<3;i++)bind('b'+i,()=>board(i+1))
  }catch(e){alertUser(e.message)}finally{pending=false}
}
bind('squad',crewMenu);bind('world',()=>board());bind('player',crewMenu)
if(offline){
  $('world').lastChild.textContent='Рекорды'
  code=teamCode()
  again()
}else{
  document.body.classList.add('live')
  tg?.ready()
  tg?.expand()
  resize()
  const invitation=tg?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get('crew')
  code=teamCode()
  const previous=invitation||saved()
  if(previous)loadTeam(previous)
  else again()
}
