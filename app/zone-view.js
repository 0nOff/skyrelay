// Physics and outlines share normalized radii. Canvas proportions only affect
// the projection, so phones of different heights see the same collisions.
function drawDanger(e,y){
 const x=px(e.x),r=dangerRadius(e)
 g.save()
 g.translate(x,y)
 g.scale(r*span(),r*h/aspect)
 if(e.mine)mineArt(0,0,1/23)
 else rock(0,0,1/29,clock+e.id)
 ball(0,0,1,'#ff334536','#66142a',.19)
 ball(0,0,1,null,'#ff5c60',.115)
 g.restore()
}
function drawCabin(s,p,x,y,k){
 const t=s.age,c=p.contact,recent=c&&t-c.t<.52
 const rx=coreRadius*span(),ry=coreRadius*h/aspect
 const blocked=recent&&c.reason&&c.reason!=='Чистый проход'
 push(x,y,k*.86)
 rocket(0,0,p.tilt,clock,s.turbo?.until>t||p.until>t,coral)
 if(drag!==null){
   for(const side of [-1,1]){
     line([side*27,-10,side*33,-4,side*27,2],navy,5)
     line([side*27,-10,side*33,-4,side*27,2],'#87fff1',2.5)
   }
 }
 pop()
 // Keep the danger edge visible even when the decorative nose or fins overlap it.
 for(const e of s.events){
   if(!(e.mine||e.rock||e.gate)||e.gone||(e.mask&1<<p.id))continue
   const y0=(.65+s.distance-e.z)*h
   if(Math.abs(y0-y)>66*k)continue
   if(e.gate)laserArt(e,y0,k)
   else{
     const r=dangerRadius(e)
     ellipse(px(e.x),y0,r*span(),r*h/aspect,null,'#ff6167',2)
   }
 }
 if(recent&&!c.reason){
   const r=dangerRadius(c),cx=px(c.px+c.x),cy=(c.py-c.d)*h
   g.save();g.globalAlpha=1-(t-c.t)/.52
   if(c.gate)line([cx+Math.sign(x-cx)*gateRadius*span(),cy,cx+Math.sign(x-cx)*.302*span(),cy],'#ff3757',2*r*h/aspect)
   else ellipse(cx,cy,r*span(),r*h/aspect,'#ff393b55','#ff6363',3)
   g.restore()
 }
 ellipse(x,y,rx,ry,'#09233d99',navy,5)
 ellipse(x,y,rx,ry,null,'white',2.6)
 if(t<1.6&&!s.rescue){
   box(x+24*k,y-13,40,22,10,navy)
   g.font='800 12px system-ui';g.fillStyle='white';g.textAlign='center'
   g.fillText('Ты',x+24*k+20,y+2)
 }
 if(recent&&(!c.reason||blocked)){
   const a=(t-c.t)/.52,ink=blocked?'#77ffeb':'#ff655b'
   g.save();g.globalAlpha=1-a
   ellipse(x,y,rx*(1+3*a),ry*(1+3*a),null,ink,4)
   const angle=Math.atan2(-c.d*h,c.x*span())
   for(let j=-2;j<=2;j++){
     const v=angle+j*.41
     line([x+rx*cos(v),y+ry*sin(v),x+(rx+19)*cos(v),y+(ry+19)*sin(v)],ink,3)
   }
   g.restore()
 }else if(p.blink>t){
   star(x+21*k,y-20*k,8*k,'#76ffe3')
 }
}
function zoneOutline(p,x,y,factor,t){
 const f=roleFields[p.role],scale=fieldScale(p,t)*factor*.01
 g.beginPath()
 for(const loop of f.hole?[f.shape,f.hole]:[f.shape]){
   for(let i=0;i<loop.length;i++){
     const [a,b]=loop[i],u=x+span()*a*scale,v=y+h*b*scale
     if(i)g.lineTo(u,v);else g.moveTo(u,v)
   }
   g.closePath()
 }
 g.fillStyle=mode==='menu'?'#6affe737':'#70ffdf1b';g.fill('evenodd')
 g.save()
 g.setLineDash([6,5])
 g.strokeStyle='#0a234e66';g.lineWidth=3.5;g.stroke()
 g.strokeStyle='#94ffe1';g.lineWidth=1.8;g.stroke()
 g.restore()
}
function zonePreview(p,k){
 const x=w*.5,cy=.46+sin(clock*2)*.007,y=h*cy
 const leader={...p,x:.5,y:cy}
 zoneOutline(leader,x,y,1,0)
 let n=0
 for(const q of flight.pilots){
   if(q===p)continue
   const row=Math.floor(n/5),col=n%5
   const dy=[-.177,-.083,0,.108][row]
   const dx=row===2?[-.286,-.16,.16,.286,0][col]:(col-2)*.12+(row===3?.055:0)
   const pos={x:.5+dx+.009*sin(n+clock*2),y:cy+(n===14?.22:dy)+.01*cos(n+clock*2)}
   const u=px(pos.x),v=pos.y*h,lit=inZone(leader,pos,0),c=roleFields[p.role].color
   if(lit){
     line([x,y,u,v],c+'aa',1.6)
     ball(u,v,16*k,c+'44',c,2)
   }
   wingShip(u,v,k*(lit?1:.83),.06*sin(clock+n),palette[q.role],lit)
   n++
 }
 push(x,y,k*.91)
 glow(0,0,45,'#ffb6309f');rocket(0,0,.04*sin(clock*1.7),clock,true,coral)
 pop()
 ellipse(x,y,coreRadius*span(),coreRadius*h/aspect,null,'white',2.5)
}
function prizeArt(e,y,k){
 const c=prizes[e.item].color
 push(px(e.x),y,k)
 glow(0,0,33+4*sin(clock*5),c+'ba')
 ball(0,0,17,'#102344',c,2.4)
 ball(0,0,13,c)
 const ink='#142345'
 if(e.item===0){
   ball(0,0,4,ink)
   for(let i=0;i<4;i++){line([-4,-6,-2,-9,2,-9,4,-6],ink,2);g.rotate(pi/2)}
 }
 if(e.item===1)path([2,-11,-7,2,-1,2,-3,11,7,-2,1,-2],ink)
 if(e.item===2){
   const points=[]
   for(let i=0;i<10;i++){const a=i*pi/5,r=i%2?5:10;points.push(r*sin(a),-r*cos(a))}
   path(points,ink)
 }
 if(e.item===3){box(-3,-9,6,18,1,ink);box(-9,-3,18,6,1,ink)}
 star(13,-11,5,'#fffada')
 pop()
}
function mineArt(x,y,k){
 push(x,y,k,clock*1.7)
 glow(0,0,32,'#ff365299')
 for(let j=0;j<8;j++){
   path([-4,-10,0,-22,4,-10],'#ff6d82','#4a1235',1.5)
   g.rotate(pi/4)
 }
 ball(0,0,14,'#321833','#ff5377',2.4)
 ball(0,0,7+2*sin(clock*7),'#f34469')
 ball(0,0,3.8,'#fff6d5')
 pop()
}
function laserArt(e,y,k){
 const gap=px(e.x),mid=course(e.z)
 const behind=!!(e.mask&1<<me)
 g.save()
 if(behind)g.globalAlpha=.5
 for(const dir of [-1,1]){
   const edge=px(mid+dir*.302),x=gap+dir*gateRadius*span()
   const thickness=2*beamRadius*h/aspect
   line([edge,y,x,y],'#630e4355',thickness+6)
   line([edge,y,x,y],'#ff3757',thickness)
   line([edge,y,x,y],'#ffe4d5',thickness*.32)
   ellipse(x,y,beamRadius*span(),thickness/2,'#ff3757')
   const u=gap+dir*clearGap*span()
   line([u,y-8,u,y+8],'#99ffd9',2.2)
 }
 push(gap,y,k)
 line([-9,3,0,-5,9,3],'#06493c',6);line([-9,3,0,-5,9,3],'#91ffcd',3)
 pop()
 g.restore()
 if(behind&&y<h*.9){
   const label=e.paid?'+'+gateBonus+' м':Math.min(e.through,gateTarget)+'/'+gateTarget
   box(gap-27,y-11,54,22,10,e.paid?'#096451':'#2b1d3c',e.paid?'#90ffd9':'#ff8297',1.5)
   g.font='800 12px system-ui';g.fillStyle='white';g.textAlign='center';g.fillText(label,gap,y+4)
 }
}
function rescueTarget(s,p){
 if(p.rescued!=null&&s.age<p.repaired+.84)return s.pilots[p.rescued]
 let best=null,value=-1
 for(const q of s.pilots)if(q!==p&&q.hp<1){
   const priority=(p.members&1<<q.id?8:0)+(q.bot?0:4)+(q.id===s.sos?2:0)+(1-q.hp)
   if(priority>value){best=q;value=priority}
 }
 return best
}
function zoneStatus(s,p){
 const t=s.age,c=t<p.lastHit?.t+1.4?p.lastHit:p.contact,hull=s.hull,f=roleFields[p.role]
 const target=rescueTarget(s,p),patient=target?.hp<1&&p.members&1<<target.id?target:null
 let hint='',tone='',count=0
 for(const q of s.pilots)if(p.members&1<<q.id)count++
 if(!p.offer){
   const using=p.until>t
   const guide=using?roles[p.role].name+' · '+Math.ceil(p.until-t)+' с':p.charge===1?(drag===null?'Коснись и отпусти':'Отпусти палец')+' · '+roles[p.role].name:roles[p.role].name+' · Заряд '+Math.floor(100*p.charge)+'%'
   numText('guide',guide)
   const support=p.hp<1?'Твой ремонт '+Math.floor(p.hp*100)+'% · Заряд медленнее'
    :patient?'Чинишь · '+crew[patient.id].name+' '+Math.floor(patient.hp*100)+'%'
    :count?'В зоне '+count+' · '+f.perk:'Накрой друзей зоной · '+f.perk
   numText('support',support)
 }
 let effect=''
 if(hull&&t<hull.t+1.55&&hull.source!==p.id){
   effect=(hull.source<0?'Удар босса':'Удар по союзнику')+' −'+hull.loss+'%'
 }else if(t<s.botLoss?.t+1.55)effect='Удары по ботам −'+s.botLoss.loss+'%'
 else if(p.wide>t)effect='Зона ×1,5 · '+Math.ceil(p.wide-t)+' с'
 else if(p.star>t)effect='Звезда ×2 · '+Math.ceil(p.star-t)+' с'
 else if(p.guard>t||p.bubble)effect='Щит союзника'
 else if(p.helper>=0)effect=crew[p.helper].name+' · '+roleFields[s.pilots[p.helper].role].perk
 numText('powers',effect)
 $('powers').style.top=s.boss?'119px':'83px'
 const next=s.events.find(e=>{
   const d=e.z-s.distance-.65+p.y
   return !e.gone&&!(e.mask&1<<me)&&(e.gate||e.rock||e.mine)&&d>=-.03&&d<(t<12?.32:.27)
 })
 if(c&&t-c.t<1.4){
   tone=c.reason?'good':'bad'
   hint=!c.reason?c.kind+' · Стая −'+c.loss+'% · Заряд '+c.from+' → '+c.to+'%'
      :c.reason==='Чистый проход'?'Чистый проход · +25 м':c.kind+' · '+c.reason+' · Без урона'
 }else if(next&&next.gate){
   const dx=next.x-p.x
   hint=(Math.abs(dx)<clearGap?'Держи курс':dx<0?'← В просвет':'В просвет →')+' · '+Math.min(next.through,gateTarget)+'/'+gateTarget
   tone=Math.abs(dx)<clearGap?'good':'warn'
 }else if(next&&(next.mine||Math.abs(next.x-p.x)<dangerRadius(next)+coreRadius+.025)){
   hint=next.mine?'Мина обнуляет заряд · Увернись':next.x>p.x?'← Камень · Уйди влево':'Камень · Уйди вправо →'
   tone='warn'
 }else if(s.turbo?.until>t&&s.turbo.until-t>boostSeconds-1.1){
   hint=(s.turbo.pilot===me?'Ты':crew[s.turbo.pilot].name)+' · Форсаж всей стаи +30%';tone='good'
 }else if(t<p.skim+1.1){hint='Впритирку! +'+skimMeters+' м';tone='good'}
 else if(t<2.8)hint='Собери 3 кристалла для форсажа'
 else if(t<s.formationTime+1.5){hint='Строем через лазер · +'+gateBonus+' м';tone='good'}
 else if(t<p.picked+1.3){hint=prizes[p.bonus].name+(p.shared?' · Получили '+(p.shared+1):'');tone='good'}
 else if(t<p.repaired+1.35){hint=crew[p.rescued].name+' в строю · +'+repairMeters+' м';tone='good'}
 else if(p.offer)hint='Выбери усиление · '+Math.ceil(p.offer.end-t)+' с'
 else if(t<p.changed+1.1)hint=mods[p.last][0]+' +1'
 else if(t<p.pulse+1.4&&p.saved)hint='Щит на 3 с · Под защитой '+p.saved
 else if(s.boss)hint=s.boss.locks?'Сними броню полным зарядом':'Собирай кристаллы для атаки'
 else if(patient){hint='Держи друга в зоне до 100%';tone='good'}
 else if(p.hp<1)hint='Держись в зоне союзника для ремонта'
 else if(target)hint=crew[target.id].name+' · SOS · Накрой зоной'
 else hint='Собирай кристаллы для прокачки'
 if($('cue').dataset.tone!==tone)$('cue').dataset.tone=tone
 numText('call',hint)
}
function collisionReport(p){
 const c=p.lastHit||p.contact
 if(!c)return '<section><h3>Твою ракету пока не задели</h3><small>Удар засчитывается, когда белое кольцо кабины касается красного контура. Крылья, хвост и зона помощи безопасны.</small></section>'
 const scale=250,x=c.x*scale,y=-c.d*scale*aspect,r=dangerRadius(c)*scale
 const hazard=c.gate?'<path d="M-70 '+y+' H'+(x-gateRadius*scale)+' M70 '+y+' H'+(x+gateRadius*scale)+'" stroke="#ff6565" stroke-width="'+(2*r)+'" stroke-linecap="round"/>':'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#913a45" stroke="#ff6565" stroke-width="2"/>'
 const diagram='<svg viewBox="-42 -42 84 84" aria-hidden="true"><rect x="-42" y="-42" width="84" height="84" rx="14" fill="#0b2038"/>'+hazard+'<circle cx="0" cy="0" r="'+(coreRadius*scale)+'" fill="#29537d" stroke="white" stroke-width="2.6"/></svg>'
 const title=(c.reason?'Последний контакт':'Последний удар')+' · '+Math.floor(c.t/60)+':'+String(Math.floor(c.t)%60).padStart(2,'0')
 const detail=c.reason?c.reason+' · Без урона':'Стая −'+c.loss+'%<br>Заряд '+c.from+'% → '+c.to+'%'
 return '<section class="impact">'+diagram+'<div style="display:block"><h3>'+title+'</h3><p>'+c.kind+'</p><strong>'+detail+'</strong></div></section>'
}
function zoneHelp(p){
 const f=roleFields[p.role]
 const other=flight.pilots.reduce((sum,q)=>sum+(q===p?0:q.taken),0)
 const loss=n=>String(Math.round(n*10)/10).replace('.',',')
 return '<section><h3>Форсаж стаи · '+(flight.turbo?.runs||0)+'</h3><small>Соберите вместе 3 разных кристалла. Стая ускорится на 30% на 2,5 секунды. Во время форсажа кристаллы по-прежнему дают опыт. Для рывка резко проведи пальцем.</small></section>'+collisionReport(p)+'<section><h3>Урон стае за полёт</h3><div>По твоей ракете<em>'+loss(p.taken)+'</em></div><div>По остальным пилотам<em>'+loss(other)+'</em></div><div>Атаки босса<em>'+loss(flight.bossDamage)+'</em></div><small>У стаи 100 очков прочности. Здесь показаны все потери до вычета ремонта.</small></section>'+
 '<section><h3>Как читать полёт</h3><small>Береги белое кольцо кабины от красных контуров. Союзников и кристаллов можно касаться. Мина обнуляет заряд, другие удары оставляют 45% от него. Пока идёт ремонт, заряд растёт медленнее.</small></section><section><h3>'+f.name+' · '+f.perk+'</h3><small>'+f.tip+' Все зоны чинят союзников и усиливают их урон по боссу. Отпусти полный заряд, чтобы укрыть своих щитом на 3 секунды.</small></section>'+
 '<section><h3>Ворота стаи · Пройдено '+flight.formations+'</h3><small>Проведи через просвет '+gateTarget+' ракет, включая хотя бы одного игрока. Стая получит '+gateBonus+' м. Розовые мины сбрасывают заряд.</small></section>'+
 '<section><h3>Бонусы · Собрано '+p.bonuses+'</h3><small>Подбор действует на тебя и всех в твоей зоне.</small>'+
 prizes.map(v=>'<div style="color:'+v.color+'">'+v.name+'<em>'+v.info+'</em></div>').join('')+'</section>'
}
