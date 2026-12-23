function rescuePanel(play,paused){
 $('choice').hidden=true
 $('steer').hidden=false
 numText('powers','')
 if(play)return
 const p=my(),f=roleFields[p.role]
 numText('title',paused?'Учебный вылет · Пауза':'Оба друга в строю!')
 numText('score',paused?roles[p.role].name:'Спасено 2 из 2')
 numText('result',paused?f.tip:'Ремонт +'+repairMeters+' м  ·  Щит спас от удара')
 numText('summary',paused?'Веди белую кабину к жёлтой метке. Пунктиром показана твоя зона помощи.':'В большой стае так же помогай тем, кто зовёт по SOS. Собирай кристаллы и береги белый круг от красных препятствий.')
 $('detail').replaceChildren()
 if(!paused)numText('action','В стаю · 20 пилотов · 3 мин')
}
function rescueHud(s,p){
 const [,a,b]=s.pilots,r=s.rescue,second=!!p.repairs
 const q=second?b:a,inside=q.helper===p.id,hit=r.cast&&s.age-r.cast>=.85
 const name=crew[q.id].name
 const ready=second&&inside&&!r.cast
 const guide=r.cast?(hit?'Удар отражён!':'Щит включён!')
    :ready?(drag===null?'Коснись панели и отпусти':'Отпусти палец сейчас')
    :inside?'Держи друга в зоне':s.age<r.missed+1?'Мимо! Заряд сохранён':'Веди белый круг к метке'
 const help=r.cast?'Друг под защитой · Урон 0'
    :ready?'Полный заряд даст другу щит'
    :inside?'Идёт ремонт · '+roleFields[p.role].perk
    :second?'Накрой друга пунктирной зоной':'В пунктирной зоне друг чинится'
 const pct=second?(r.cast?100:inside?75:0):Math.floor(a.hp*100)
 numText('height',r.cast?(hit?'Друг спасён!':'Щит включён'):ready?(drag===null?'Коснись и отпусти':'Отпусти палец!'):inside?'Держи позицию':second?'Защити друга':'Почини ракету')
 numText('hp',roles[p.role].name)
 numText('level',second?'2 / 2':'1 / 2')
 numText('need',second?(r.cast?'Щит активен':inside?'В зоне':'Нужен щит'):'Ремонт '+pct+'%')
 $('progress').style.width=pct+'%'
 const saved=s.age<p.repaired+1.25&&!r.cast
 $('cue').dataset.tone=inside||r.cast||saved?'good':'warn'
 numText('call',saved?crew[1].name+' в строю · +'+repairMeters+' м':name+' · '+(hit?'Спасибо!':r.cast?'Держусь!':second?'Прикрой меня!':inside?'Уже лучше!':'Нужна помощь!'))
 numText('guide',guide)
 numText('support',help)
 $('steer').classList.toggle('full',!!ready)
 $('fill').style.width=(second?(r.cast?0:100):pct)+'%'
 $('steer').setAttribute('aria-valuenow',Math.round(intent*100))
}
function pilotTag(x,y,label,ink){
 g.save()
 g.font='800 12px system-ui';g.textAlign='center'
 const width=Math.min(122,g.measureText(label).width+18)
 x=clip(x,width/2+3,w-width/2-3)
 box(x-width/2,y-11,width,22,10,'#09233eef',ink,1.3)
 g.fillStyle=ink;g.fillText(label,x,y+4,width-14)
 g.restore()
}
function energy(x,y,u,v,k){
 line([x,y,u,v],'#0e626bbe',5*k)
 line([x,y,u,v],'#7affd9',2*k)
 for(let j=0;j<3;j++){
   const f=(clock*1.35+j/3)%1
   ball(x+(u-x)*f,y+(v-y)*f,3.8*k,'#ebfff9')
 }
}
function cheer(x,y,elapsed,k){
 if(elapsed<0||elapsed>.84)return
 const f=elapsed/.84
 g.save();g.globalAlpha=1-f
 ball(x,y,k*(28+f*62),null,'#b3ffde',3)
 for(let j=0;j<14;j++){
   const angle=j*turn/14+.15,d=(26+(j%3+2)*25*f)*k
   star(x+cos(angle)*d,y+sin(angle)*d+f*f*15,7*k,j%2?'#fff5b4':'#71fff1')
 }
 g.restore()
}
function rescuePreview(p,k){
 const [dx,dy]=rescueOffsets[p.role],x=w*.5,y=h*(.475-dy*.48)+3*sin(clock*2)
 const a=px(.5-dx),b=y+dy*h
 zoneOutline(p,x,y,1,0)
 energy(x,y,a,b,k)
 ball(a,b,24*k,'#0abc9b4a','#83ffcb',2)
 wingShip(a,b,1.53*k,-.07,lights[1],false)
 const right=px(.79),ry=(dy===0?.585:.48)*h+4*cos(clock*2.7)
 wingShip(right,ry,1.5*k,.11,lights[2],false)
 push(x,y,1.04*k)
 glow(0,0,45,'#ffb6309f');rocket(0,0,.045*sin(clock*1.7),clock,true,coral)
 pop()
 ellipse(x,y,coreRadius*span(),coreRadius*h/aspect,null,'white',2.4)
 pilotTag(a,b+(dy>0?42:-42)*k,crew[1].name+' · '+roleFields[p.role].perk,'#8effdc')
 pilotTag(right,ry+40*k,crew[2].name,'#ffe0f4')
 pilotTag(x,y+(dy<=0?56:-49)*k,'Ты','white')
}
function guideMark(x,y,u,v,k){
 const angle=Math.atan2(v-y,u-x),d=Math.hypot(u-x,v-y)
 push(x,y,1,angle)
 if(d>57*k){
   g.setLineDash([3,8])
   line([29*k,0,d-20*k,0],'#ffedab',3)
   g.setLineDash([])
   const t=29*k+(d-55*k)*((clock*1.16)%1)
   line([t-6,-6,t,0,t-6,6],navy,6);line([t-6,-6,t,0,t-6,6],lemon,3)
 }
 pop()
 push(u,v,k)
 glow(0,0,42,'#ffdf6777')
 ball(0,0,17+sin(clock*5)*3,'#493528aa',lemon,2)
 ball(0,0,10,'#633515','#fff2a1',2)
 ball(0,0,5,lemon)
 pop()
}
function drawRescue(s,p,k){
 const [,a,b]=s.pilots,r=s.rescue,q=p.repairs?b:a,goal=r.targets[p.repairs]
 const x=px(p.x),y=p.y*h,u=px(q.x),v=q.y*h
 const linked=q.helper===0,elapsed=r.cast?s.age-r.cast:-1
 zoneOutline(p,x,y,1,s.age)
 if(!r.cast){
   if(linked)energy(x,y,u,v,k)
   else guideMark(x,y,px(goal.x),goal.y*h,k)
 }else if(elapsed<.85){
   const approach=(.85-elapsed)/.85
   drawDanger({x:q.x+.095+approach*(.97-q.x-.095),id:1},v-43*k-approach*h*.32)
 }
 for(const friend of [a,b]){
   const active=q===friend,bx=px(friend.x),by=friend.y*h
   const color=r.cast&&active?'#8aeaff':active&&!linked?'#ffcd81':'#85ffce'
   g.save()
   if(!active&&(!p.repairs||s.age>=p.repaired+.9))g.globalAlpha=.52
   if(active){
     glow(bx,by,50*k,color+'7f')
     ball(bx,by,(r.cast?32:25+2*sin(6*clock))*k,r.cast?'#3783dbaa':'#10244470',color,2.4)
     if(!p.repairs){
       g.beginPath();g.arc(bx,by,29*k,-pi/2,turn*a.hp-pi/2);paint(null,'#89ffde',4)
     }
   }
   wingShip(bx,by,1.55*k,active?0:.09*sin(clock*2),lights[friend.id],false)
   const label=crew[friend.id].name+(active?(r.cast?' · Щит':p.repairs?' · SOS':linked?' · '+Math.floor(a.hp*100)+'%':' · SOS'):p.repairs?' ✓':'')
   const below=rescueOffsets[p.role][1]>0||!!r.cast
   if(!active&&Math.hypot(bx-x,by+(below?49:-48)*k-y)<63*k){g.restore();continue}
   pilotTag(bx,clip(by+(below?49:-48)*k,94,h-17),label,color)
   g.restore()
 }
 if(p.repairs)cheer(px(a.x),a.y*h,s.age-p.repaired,k)
 if(r.cast)cheer(u+20*k,v-25*k,elapsed-.85,k)
 drawCabin(s,p,x,y,k*1.12)
 if(!p.repairs&&!linked&&Math.hypot(u-x,v-y)>76*k)pilotTag(x,Math.max(92,y-52*k),'Ты','white')
}
