const signs=[
 'M5 4v9a7 7 0 1 0 14 0V4h-5v9a2 2 0 1 1-4 0V4zM5 8h5m4 0h5',
 'M13 2C19 7 7 11 19 8Q25 23 12 22Q1 21 7 9L10 12Z',
 'M14 2 4 14h7l-1 8 10-13h-7z',
 'M5 18C-7 11 17-2 21 9S5 26 5 15C5 9 15 6 16 11S9 17 11 12',
 'M12 2 3 6v5q1 7 9 11 8-4 9-11V6Z M8 12l3 3 5-6',
 'M4 13h8v8H4zM12 4h8v8h-8zM6 4v5m-2-2h5',
 'M6 14l-2 2a4 4 0 0 0 6 5l5-5a4 4 0 0 0-5-6M18 10l2-2a4 4 0 0 0-6-5l-5 5a4 4 0 0 0 5 6',
 'M12 2l2 7 7-4-4 7 5 3-7 1-3 6-2-7-8 3 6-6-5-6 7 2z',
 'M3 9h6V3h6v6h6v6h-6v6H9v-6H3z',
 'M12 3v18M9 7l-6 5 6 5ZM15 7l6 5-6 5Z'
]
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="'+signs[n]+'"/></svg>'
const modColor=n=>mutations[mods[n][2]].color
const numText=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
let offerStamp=null
function setupSwarm(){
 document.title='Разгон · Стая 20'
 if(coverMode){
   document.title+=zoneMode?' · Зоны':' · Прикрытие'
   if(zoneMode)$('hud').insertAdjacentHTML('beforeend','<small id="powers"></small>')
   $('steer').classList.add('cover')
   $('steer').setAttribute('aria-label','Веди ракету в любую сторону. Отпусти полный заряд для защиты союзников')
   $('steer').insertAdjacentHTML('beforeend','<small id="support"></small>')
 }
 $('hud').insertAdjacentHTML('beforeend','<div id="xp"><b id="level"></b><div><i id="progress"></i></div><b id="need"></b></div>')
 $('hud').insertAdjacentHTML('afterend','<div id="boss" hidden><b id="enemy"></b><i id="bar"></i></div>')
 $('flight').insertAdjacentHTML('afterbegin','<div id="team"></div><div id="choice" hidden><button></button><button></button></div>')
 if(zoneMode){
   $('game').classList.add('focus')
   $('xp').insertAdjacentHTML('beforeend','<span id="turbo"><b id="boostLabel">Форсаж</b><em></em><em></em><em></em></span>')
   $('action').insertAdjacentHTML('beforebegin','<div id="depart"><button id="rescue">Обучение</button></div>')
   $('depart').append($('action'))
   $('depart').insertAdjacentHTML('afterbegin','<button id="friends" hidden>С друзьями</button>')
   $('friends').onclick=()=>{
     if(room){if(onTelegram&&tg?.openTelegramLink)$('share').click();else editor();return}
     editor();enter(true)
   }
   $('rescue').onclick=()=>{if(!room){flight=createRescue(crew);show('play')}}
   $('flight').prepend($('cue'))
   $('team').hidden=true
   $('flight').insertAdjacentHTML('beforeend','<div id="pad" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3m14-6 3 3-3 3M9 19l3 3 3-3"/></svg>Веди пальцем здесь</div>')
   $('sky').setAttribute('aria-label','Ракета повторяет движения пальца. Веди по нижней панели, чтобы видеть кабину.')
   $('steer').setAttribute('aria-label','Веди по панели в любую сторону. Отпусти при полном заряде.')
 }
 $('team').innerHTML=mutations.map((t,i)=>'<span style="--tone:'+t.color+'" title="'+t.name+'">'+icon(i)+'<b id="team'+i+'"></b><i></i></span>').join('')
 Array.from($('choice').children).forEach((el,i)=>el.onclick=()=>chooseMod(i))
 $('teamPanel').insertBefore($('linkbox'),$('members'))
 $('teamPanel').insertBefore($('plan'),$('members'))
 $('board').insertAdjacentHTML('beforeend','<div id="detail"></div>')
}
function chooseMod(side){
 const p=my()
 if(!p.offer||!flying())return
 if(room){
   picking={level:p.level,pick:side}
   sync()
 }else pickModule(flight,me,side)
 swarmHud()
}
function swarmPanel(home,play,paused){
 $('boss').hidden=true
 offerStamp=null
 if(zoneMode){
   resetMotion()
   $('friends').hidden=!home||!network
   $('friends').textContent=room?'Позвать':'С друзьями'
   $('depart').classList.toggle('online',home&&network)
   $('rescue').hidden=!home||!!room
   $('game').classList.toggle('training',!!flight.rescue)
   if(flight.rescue){rescuePanel(play,paused);return}
   if(home&&!room){
     $('action').textContent=network?'С ботами':'В стаю · 20 пилотов'
     $('peer').textContent='Мой экипаж ›'
     $('headline').firstChild.innerHTML='Соберите 3 <span class="gem"></span> для форсажа'
     $('readout').textContent=roleFields[my().role].tip
     return
   }
 }
 if(home){
   if(zoneMode){
     const f=roleFields[crew[me].role]
     $('headline').firstChild.textContent=me===0?'Ты капитан · Запусти, когда все в сборе':'Выбери роль · Стартует капитан'
     $('readout').textContent=f.tip
     return
   }
   const tips=['Рывок вперёд за кристаллами','Проломи стену из камней','Пролети сквозь камни','Подтяни друга и расширь сбор','Притяни кристаллы вихрем','Запусти залп из двух ракет','Пристыкуйся для разгона','Удвой очки на буксире']
   $('readout').textContent=tips[crew[me].role]+'. Веди пальцем, отпусти при полном заряде.'
   if(coverMode)$('readout').textContent=tips[crew[me].role]+'. Веди ракету в любую сторону. Держи друзей в зелёном круге.'
   return
 }
 if(play)return
 const s=flight,p=my()
 $('title').textContent=paused?'Пауза':s.won?'Орбита взята!':s.hearts<=0?'Стая потеряла корабль':'Страж удержал орбиту'
 $('result').textContent=(zoneMode?'Кристаллы стаи '+s.crystals+' · Твои '+p.hits:'Кристаллов '+s.crystals)+' · Боссы '+s.bosses+' / 2'
 $('summary').textContent='Ур. '+(1+p.level)+' · '+roles[p.role].name+' · Рекорд '+prefs.best+' м'
 if(coverMode)$('summary').textContent+=' · Ремонтов '+p.repairs
 const evo=evolutions.filter((e,i)=>p.evo&1<<i).map(e=>'<div style="color:#ffdc68">'+e.name+'<em>'+e.effect+'</em></div>').join('')
 const rows=mods.map(([name,desc],i)=>p.items[i]?'<div style="color:'+modColor(i)+'">'+icon(i)+name+' ×'+p.items[i]+'<em>'+desc+'</em></div>':'').join('')
 const group=mutations.map((t,i)=>{
   const a=s.teams[i]
   return '<div style="color:'+t.color+'">'+icon(i)+t.name+' '+a.count+'/'+t.need+'<em>'+t.effect+'</em></div>'
 }).join('')
 const tip=zoneMode?'Набери 6 очков опыта и коснись карточки усиления.':'Собери 6 бирюзовых кристаллов. Выбери усиление касанием или пролети через ворота.'
 $('detail').innerHTML=(evo?'<section><h3>Эволюции</h3>'+evo+'</section>':'')+'<section><h3>Твои усиления</h3>'+(rows||'<small>'+tip+'</small>')+'</section><section><h3>Мутации стаи · '+s.chain+'</h3>'+group+'</section><section id="ranking"><h3>Пилоты · кристаллы и урон</h3></section>'
 const ranking=[...s.pilots].sort((a,b)=>b.hits-a.hits)
 if(coverMode){
   $('ranking').firstChild.textContent='Кристаллы / урон / ремонты'
   $('detail').insertAdjacentHTML('afterbegin',zoneMode?zoneHelp(p):'<section><h3>Прикрытие</h3><small>Держи раненого в круге до полного ремонта. Стая получит '+repairMeters+' м, а ты до 3 очков опыта. Целые ракеты в круге заряжаются на 50% быстрее и бьют босса вдвое сильнее. Отпусти полный заряд, чтобы укрыть всех в круге щитом на 3 секунды.</small></section>')
 }
 for(const q of ranking){
   const line=document.createElement('div')
   const pilot=crew[q.id]
   if(q.id===me)line.className='local'
   line.textContent=(q.id===me?'Ты':pilot.name)+' · '+roles[q.role].name
   const score=document.createElement('em')
   score.textContent='Ур. '+(q.level+1)+' · '+q.hits+' / '+Math.round(q.dmg)
   if(coverMode)score.textContent+=' / '+q.repairs
   line.append(score);$('ranking').append(line)
 }
 $('board').scrollTop=0
}
function swarmHud(){
 const s=flight,p=my(),t=s.age,r=roles[p.role],using=p.until>t,full=p.charge===1
 if(s.rescue){rescueHud(s,p);return}
 if(zoneMode)turboHud(s)
 const remain=Math.max(0,Math.ceil(runTime-t))
 numText('height',Math.floor(s.meters)+' м')
 numText('hp',(zoneMode?'Стая ':'♥ ')+Math.ceil(s.hearts)+'%')
 numText('time',Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0'))
 numText('level','УР. '+(p.level+1))
 numText('need','◆ '+Math.min(p.need,Math.floor(p.xp))+' / '+p.need)
 $('progress').style.width=100*Math.min(1,p.xp/p.need)+'%'
 $('boss').hidden=!s.boss
 if(s.boss){
   numText('enemy',s.boss.locks?'Броня ×'+s.boss.locks+' · Отпусти полный заряд':'Бей по ядру! · '+Math.ceil(s.boss.hp)+' HP')
   $('bar').style.width=100*s.boss.hp/s.boss.max+'%'
 }
 if(!zoneMode)mutations.forEach((v,i)=>{
   const a=s.teams[i],el=$('team').children[i],live=a.until>t
   el.classList.toggle('live',live)
   numText('team'+i,live?Math.ceil(a.until-t)+'с':a.count+'/'+v.need)
   el.lastChild.style.width=82*a.count/v.need+'%'
 })
 const current=p.offer
 $('choice').hidden=!current
 $('steer').hidden=!!current
 if(current){
   const key=p.level+':'+current.end
   if(offerStamp!==key){
     offerStamp=key
     ;[current.a,current.b].forEach((n,j)=>{
       const btn=$('choice').children[j]
       btn.style.setProperty('--tone',modColor(n))
       btn.innerHTML='<b>'+icon(n)+mods[n][0]+' '+(p.items[n]+1)+'</b><small>'+mods[n][1]+'</small><i></i>'
     })
   }
   for(let j=0;j<2;j++){
     const card=$('choice').children[j]
     card.classList.toggle('chosen',j===Number(p.x>.5))
     card.lastChild.style.width=clip((current.end-t)/3.4)*100+'%'
   }
 }else{
   const hint=using?r.name+' · '+(p.until-t).toFixed(1).replace('.',',')+' с':full?'Отпусти · '+r.name:'Веди пальцем · '+Math.floor(100*p.charge)+'%'
   numText('guide',hint)
   $('steer').classList.toggle('full',full)
   $('fill').style.width=100*(using?(p.until-t)/r.time:p.charge)+'%'
   $('thumb').style.left='clamp(25px,'+100*intent+'%,100% - 25px)'
   $('steer').setAttribute('aria-valuenow',Math.round(intent*100))
 }
 let message=''
 if(zoneMode){zoneStatus(s,p);return}
 let healing=0,boosted=0
 if(coverMode){
   for(const q of s.pilots)if(q.helper===me)q.hp<1?healing++:boosted++
   numText('support','✚ Лечишь '+healing+'   ·   ⚡ Усилено '+boosted+'   ·   Ремонтов '+p.repairs)
   if(!using)numText('guide',full?'Отпусти · '+r.name+' + щит':(t<5?'Веди ракету ↕ ↔':r.name)+' · '+Math.floor(100*p.charge)+'%')
 }
 if(current)message='Выбирай на лету · '+Math.ceil(current.end-t)+' с'
 else if(coverMode&&t<p.repaired+1.35)message=crew[p.rescued].name+' в строю · +'+repairMeters+' м'
 else if(coverMode&&p.saved&&t<p.pulse+1.3)message='Щит на 3 с · Под защитой '+p.saved
 else if(coverMode&&p.hp<1)message=p.helper>=0?crew[p.helper].name+' чинит тебя':'Нужен ремонт · Лети к своим'
 else if(coverMode&&healing)message='Чинишь · Держи союзника в круге'
 else if(coverMode&&s.sos!=null&&t<7)message='Подлети к ✚ · '+crew[s.sos].name
 else if(t<p.unlocked+2.6)message='Эволюция · '+evolutions[p.evolved].name
 else if(t<p.changed+1.65)message=mods[p.last][0]+' +1 · '+mutations[mods[p.last][2]].name+' для стаи'
 else if(s.boss&&s.boss.crack>t-.74)message=s.msg
 else if(t<p.combo)message=combos[match(p.role)].name+'! +20 м'
 else if(t<p.damage+.7)message='Удар! Уводи ракету от камней'
 else if(t<s.msgEnd)message=s.msg
 else if(t<s.mutated+1.4)message=crew[s.lastPilot].name+' · '+mutations[s.lastGroup].name+' для всех!'
 else if(coverMode&&p.helper>=0)message=crew[p.helper].name+' усиливает тебя'
 else if(coverMode&&boosted&&t<12)message='Союзники в круге · Заряд +50%'
 else if(coverMode&&boosted&&s.boss)message='Урон союзников в круге ×2'
 numText('call',message)
}
function shard(x,y,k,phase){
 push(x,y,k,.09*sin(clock*4+phase))
 glow(0,0,24,'#65ffdaaf')
 path([0,-14,10,-3,6,8,0,14,-9,4,-9,-5],'#62ffeb','#064563',2.4)
 path([0,-12,6,-3,0,0,-7,-4],'#e8ffff')
 path([-7,-3,0,1,0,11,-7,4],'#1ec7cd')
 path([1,1,8,-2,5,7,1,11],'#45a9eb')
 pop()
}
function fleetPath(s){
 const left=[],right=[],thread=[]
 for(let i=0;i<54;i++){
   const y=i/53,z=s.distance+.65-y,mid=course(z)
   left.push(px(mid-.302),y*h)
   right.unshift(px(mid+.302),y*h)
   thread.push(px(mid+.12*sin(z/.165*.87-.79)),y*h)
 }
 path([...left,...right],'#0c315b49')
 for(const edge of [left,right]){line(edge,'#54dbff28',8);line(edge,'#c7ffff92',2)}
 g.save();g.setLineDash([2,10]);g.lineDashOffset=-clock*25
 if(!zoneMode)line(thread,'#99ffe6a1',2.5)
 g.restore()
}
const palette=['#ff9b50','#72f7e1','#ef8ff1','#ffd550','#96c0fe','#ff7e88','#a9fb77','#b69aff']
function wingShip(x,y,k,r,color,hot){
 push(x,y,k,r)
 path([-5,5,0,hot?32:17+3*sin(clock*33),5,5],hot?'#ff8b38':'#ffb75d')
 path([-2,6,0,hot?22:14,3,6],'#fff4b1')
 path([-3,-1,-10,9,-4,7,4,7,10,9,3,-1],color,navy,1.3)
 path([0,-13,5,-4,5,6,0,8,-5,6,-5,-4],'#f4f4e3',navy,1.4)
 path([0,-12,3,-6,-3,-6],color)
 ball(0,0,3.8,navy)
 ball(.4,-.6,1.7,color)
 pop()
}
function sentinel(s,k){
 const b=s.boss,t=s.age
 const x=px(.5+.18*sin(t*1.35)),y=Math.max(143,h*.27)+sin(t*3)*5
 push(x,y,k)
 glow(0,0,110,b.locks?'#d293ffbb':'#ff653dcc')
 for(const d of [-1,1]){
   push(0,0);g.scale(d,1)
   path([10,-19,42,-30,65,-21,94,-37,84,5,63,22,44,32,28,5],'#382449','#101e40',3)
   path([28,-14,52,-21,63,-13,84,-26,76,-2,57,9],'#9c66d8','#30264e',2)
   path([52,13,70,6,61,23,55,33],'#ff8065',navy,2)
   line([43,-8,58,-4,74,-12],'#f896ff',2.4)
   pop()
 }
 push(0,0,1,t*1.4)
 for(let j=0;j<8;j++){g.rotate(pi/4);box(-5,-36,10,18,3,'#9b69bf',navy,2)}
 ball(0,0,28,'#462d5d',navy,3)
 ball(0,0,21,b.crack>t?'#fffbd1':b.locks?'#ce91ff':'#fa735d','#ffd7cc',2)
 pop()
 ellipse(0,0,13,7,'#33254a')
 ball(0,0,5,'#fffada')
 for(let j=0;j<b.locks;j++){
   g.beginPath();g.arc(0,0,40+j*5,0,turn);paint(null,'#cbe8ffad',2)
 }
 pop()
}
function wingX(q,p,k){
 if(zoneMode)return px(q.x)
 const bx=px(q.x),dx=bx-px(p.x),dy=(q.y-p.y)*h
 const gap=39*k-Math.hypot(dx,dy*.82)
 if(gap<=0)return bx
 const side=p.x<.11?1:p.x>.89?-1:dx<0?-1:1
 return bx+side*gap
}
function drawField(s,p,x,y,k){
 const rx=fieldX*span(),ry=fieldY*h
 const wave=(s.age-p.pulse)/.42
 if(zoneMode){
   zoneOutline(p,x,y,1,s.age)
   if(wave<1)zoneOutline(p,x,y,wave,s.age)
   return
 }else{
   ellipse(x,y,rx,ry,'#28efae29','#74ffd9',2)
   if(wave<1)ellipse(x,y,rx*wave,ry*wave,null,'#d4f7ff',3)
 }
 for(const q of s.pilots)if(q.helper===p.id){
   const bx=wingX(q,p,k),by=q.y*h,heal=q.hp<1
   line([x,y,bx,by],heal?'#92ffb7':'#afffdf80',heal?3:1.4)
   const d=(clock*1.65+q.id*.7)%1
   ball(x+(bx-x)*d,y+(by-y)*d,2.4*k,'#e1fff5')
 }
}
function showDamage(s,p,k){
 const injured=s.pilots.filter(q=>q.hp<1)
 const focus=injured.find(q=>q.helper===me)??injured.find(q=>q.id===s.sos)??injured[0]
 for(const q of injured){
   const heal=q.helper>=0,ink=heal?'#77ffc3':'#ff9679'
   const x=q===p?px(p.x):wingX(q,p,k),y=q.y*h
   const small=q!==focus,dy=(q===p||fieldDistance(p,q)<.33?51:31)*k
   const top=Math.max(s.boss?118:79,y-dy-(small?0:12))
   const label='✚ '+(q===p?'Ты':crew[q.id].name)+' '+Math.floor(q.hp*100)+'%'
   g.font='800 12px system-ui';g.textAlign='center'
   const bw=small?26:g.measureText(label).width+18,bh=small?7:25,left=clip(x-bw/2,4,w-bw-4)
   box(left,top,bw,bh,small?3:8,heal?'#043f3a':'#5f2034',ink,1.3)
   if(!small){g.fillStyle='white';g.fillText(label,left+bw/2,top+15)}
   box(left+3,top+bh-5,(bw-6)*q.hp,3,1.5,ink)
 }
}
function drawSwarm(){
 const s=flight,t=s.age,p=my(),home=mode==='menu'
 const k=Math.min(span()/371,h/428,1.28)
 const hot=s.teams[1].until>t||s.burst>t
 sky(home?0:Math.min(2200,t*16+s.meters*.025),clock)
 if(zoneMode)flightMotion(s,p,k,home)
 if(s.rescue){drawRescue(s,p,k);return}
 if(zoneMode&&home){if(room)zonePreview(p,k);else rescuePreview(p,k);return}
 if(!home)fleetPath(s)
 if(!zoneMode&&(hot||s.boss)){
   for(let j=0;j<28;j++){
     const x=(j*.618%1)*w,y=(clock*(1.63+j%5*.15)+j*.371)%1*h
     line([x,y,x,y-13-j%7*7],hot?'#fff4c989':'#dfbcff80',1+j%2)
   }
 }
 if(!zoneMode&&s.teams[3].until>t){
   push(px(course(s.distance+.45)),h*.22,k,clock*2)
   glow(0,0,88,'#b27fff75')
   for(let j=0;j<4;j++){g.rotate(pi/2);g.beginPath();g.arc(0,0,49,.15,1.25);paint(null,'#e1b5ffd5',4)}
   pop()
 }
 if(home){
   for(let i=0;i<6;i++)shard(px(.5+.342*(i%2?1:-1)+.022*sin(clock+i)),h*(.35+.131*Math.floor(i/2)),.79*k,i)
 }
 const x=home?w*.5:px(p.x),y=home?h*.666+4*sin(clock*2):p.y*h
 if(s.boss&&zoneMode)sentinel(s,k)
 if(coverMode&&!home)drawField(s,p,x,y,k)
 const target=zoneMode&&!home?rescueTarget(s,p):null
 const friendSize=zoneMode?Math.max(.82,1.48-.047*(s.players||1)):1
 const tags=[]
 let j=0
 for(const q of s.pilots){
   if(q===p)continue
   const row=Math.floor(j/5),col=j%5
   let bx,by
   if(home){
     const n=row===3?4:5,u=col-(n-1)*.5
     bx=px(.5+u*(.103+row*.023)+.015*sin(clock*1.9+j))
     by=h*(.195+.104*row+.019*Math.abs(u))+4*cos(clock*2+j)
   }else{
     bx=coverMode?wingX(q,p,k):px(q.x);by=q.y*h+(coverMode?0:Math.sin(j*23+clock*1.6)*8*k)
     if(!coverMode&&Math.hypot(x-bx,y-by)<37*k)bx+=(j%2?1:-1)*36*k
   }
   j++
   const on=q.until>t
   if(zoneMode){
     const helped=!!(p.members&1<<q.id)
     const focus=q===target,close=Math.hypot(x-bx,y-by)<35*k
     const size=focus?1.32:!q.bot?friendSize:helped?.84:.68
     const tint=helped||focus&&q.hp===1?'#7affcc':focus?'#ffcd81':!q.bot?palette[q.role]:'#a7d6ef'
     g.save()
     g.globalAlpha=close?.22:focus||!q.bot?1:helped?.95:q.hp<1?.65:.33
     if(focus&&helped&&q.hp<1)energy(x,y,bx,by,k)
     if(q.guard>t&&(helped||focus||!q.bot))ball(bx,by,19*size*k,'#56baff55','#8aeaff',2)
     else if(helped||focus)ball(bx,by,16*size*k,focus?'#0c294d99':'#7bfff24a',tint,1.6)
     wingShip(bx,by,k*size,q.tilt,tint,s.turbo?.until>t&&(helped||!q.bot))
     if(focus&&q.hp===1)cheer(bx,by,t-p.repaired,k)
     if(!close&&(focus||!q.bot&&s.players<=4)){
       const tag=crew[q.id].name+(focus?(q.hp===1?' ✓':helped?' · '+Math.floor(q.hp*100)+'%':' · SOS'):'')
       const tagY=clip(by+(by>y?1:-1)*36*k,s.boss?125:94,h-13)
       const crowded=!focus&&s.pilots.some(other=>other!==q&&(other===target||!other.bot)&&Math.abs(bx-px(other.x))<92&&Math.abs(tagY-other.y*h)<64*k)
       if(!crowded)tags.push([bx,tagY,tag,focus?tint:'white'])
     }else if(q.hp<1){
       const c=helped?'#66ffbf':'#ffd584',top=by-(13*size+7)*k
       ball(bx,top,7*k,navy)
       line([bx-4*k,top,bx+4*k,top],c,2)
       line([bx,top-4*k,bx,top+4*k],c,2)
     }
     g.restore()
     continue
   }
   if(coverMode&&!home){
     if(!q.bot||p.helper===q.id)star(bx,by-20*k,8*k,'#ffe36f')
     if(q.guard>t)ball(bx,by,17*k,'#7fcaff42','#b4edff',2)
     else if(q.hp<1)ball(bx,by,(15+1.6*sin(clock*6))*k,'#f1626466',q.helper>=0?'#84ffbd':'#ff9979',2)
     else if(q.helper===me)ball(bx,by,13*k,'#5bfac943','#73ffd2',1.4)
   }
   if(on&&q.role===4)ball(bx,by,17*k,'#af74ff33','#c3a9ff88',1.3)
   if(!home&&((s.teams[2].until>t&&j%6===0)||p.link===q.id&&p.until>t))
     line([x,y,(x+bx)/2+7*sin(clock*28),.5*(y+by),bx,by],'#fff4aa99',1.8)
   if(!home&&s.boss&&((t*3+j*.31)%1)<.23){
     const bx2=px(.5+.18*sin(t*1.35)),by2=Math.max(143,h*.27)
     const f=(t*3+j*.31)%1/.23
     line([bx+(bx2-bx)*f,by+(by2-by)*f,bx+(bx2-bx)*(f+.13),by+(by2-by)*(f+.13)],palette[q.role],1.6)
   }
   wingShip(bx,by,k*(home?.84+row*.09:.59+q.y*.37),home?.075*sin(clock+j):q.tilt,palette[q.role],hot||on)
 }
 // Keep names above crystals and below hazards and power-ups.
 if(!home)for(const e of s.events){
   if(e.mine||e.gate||e.rock||e.item!=null)continue
   const yy=(.65+s.distance-e.z)*h
   if(yy<0||yy>h+35||e.gone||e.mask&(1<<me))continue
   const pull=p.items[0]||s.teams[0].until>t||p.pull>t
   const fraction=pull?.38*clip(1-Math.hypot(px(e.x)-x,yy-y)/(115*k)):0
   shard(px(e.x)+(x-px(e.x))*fraction,yy+(y-yy)*fraction,k,e.id)
 }
 for(const tag of tags)pilotTag(...tag)
 if(!home)for(const e of s.events){
   const yy=(.65+s.distance-e.z)*h
   if(yy<0||yy>h+35||e.gone||(!e.gate&&e.mask&(1<<me)))continue
   if(zoneMode&&(e.mine||e.rock)){drawDanger(e,yy);continue}
   if(e.gate)laserArt(e,yy,k)
   else if(e.item!=null)prizeArt(e,yy,k)
   else if(e.rock)rock(px(e.x),yy,k*.87,clock+e.id)
 }
 if(s.boss&&!zoneMode)sentinel(s,k)
 if(zoneMode){
   drawCabin(s,p,x,y,k)
   return
 }
 if(s.teams[4].until>t){
   ellipse(w*.5,h*.53,span()*.405,h*.338,'#58deff14','#c4f6ff96',2)
 }
 const on=p.until>t
 if(!home&&(p.shield||p.bubble||on&&p.role===2||coverMode&&p.guard>t))ball(x,y,36*k,'#8defff42','#c9fbff',2)
 if(!home&&(p.role===4&&on||p.pull>t)){
   push(x,y,k,clock*4)
   for(let i=0;i<4;i++){g.rotate(pi/2);g.beginPath();g.arc(0,0,62,.13,1.23);paint(null,'#d7adff',4)}
   pop()
 }
 for(let i=0;i<Math.min(p.stones,8);i++){
   const a=t*3+turn*i/p.stones
   rock(x+42*k*cos(a),y+38*k*sin(a),.25*k,a)
 }
 for(let i=0;i<Math.min(4,p.items[5]*2);i++)
   wingShip(x+(i%2?1:-1)*k*(34+i*3),y+(14+16*Math.floor(i/2))*k,.76*k,p.tilt,p.evo&2?'#ff8b38':'#e4beff',on||!!(p.evo&2))
 if(p.boom>t)ball(x,y,span()*(.42-p.boom+t),'#ffa07924',lemon,2)
 if(on&&p.role===5&&p.volley<t)for(const d of [-1,1])wingShip(x+d*48*k,y-h*(t-p.volley)*.42,k*.86,d*.25,'#f698dd',true)
 push(x,y,k*(home?1.13:1))
 if(on||p.charge===1)glow(0,4,58,'#ffec92c4')
 if(p.items[1])path([-10,18,0,80+sin(t*21)*14,10,18],'#ff5256c9')
 if(p.stun>t)g.globalAlpha=.6
 ball(0,0,32,'#ffab510e',p.charge===1?lemon:'#ffffffbe',1.7)
 rocket(0,0,p.tilt,clock,!home,coral)
 if(p.role===1)path([-26,-6,0,-40,26,-6,0,-21],lemon,navy,2)
 if(p.role===7)box(-14,12,28,14,3,'#c78c42',navy,2)
 if(p.role===4)ellipse(0,0,37,11,null,'#e5b4ff',3)
 pop()
 for(const f of s.fx){
   if(Math.abs(f.y-p.y)>.23)continue
   const a=t-f.t
   for(let l=0;l<10;l++)star(px(f.x)+a*94*cos(l*2.39),h*f.y+a*87*sin(l*2.39),(1-a/.37)*8*k,f.c)
 }
 if(home){
   box(x+33*k,y-13,45,24,12,navy)
   g.font='800 13px system-ui';g.textAlign='center';g.fillStyle='#ffb680';g.fillText('Ты',x+33*k+22.5,y+4)
 }
 if(coverMode&&!home)showDamage(s,p,k)
 if(p.offer&&!home){
   const f=clip(1-(p.offer.end-t)/3.4),gy=Math.max(137,h*.28)+(y-Math.max(137,h*.28))*f
   for(let j=0;j<2;j++){
     const a=j?p.offer.b:p.offer.a,bx=px((j?.69:.31)),selected=j===Number(p.x>.5)
     const color=modColor(a),rad=32*k
     glow(bx,gy,rad*2,color+'80')
     ball(bx,gy,rad,'#08244edc',color,selected?5:2)
     g.font='900 '+Math.round(k*20)+'px system-ui';g.textAlign='center';g.fillStyle=color
     g.fillText(j?'→':'←',bx,gy+6*k)
     const text=mods[a][0];g.font='800 12px system-ui'
     const width=g.measureText(text).width+16
     box(bx-width/2,gy-rad-23,width,21,9,navy)
     g.fillStyle=cream;g.fillText(text,bx,gy-rad-8)
   }
 }
 if(s.flash>t||p.damage+.25>t){g.fillStyle='#fc453525';g.fillRect(0,0,w,h)}
}
