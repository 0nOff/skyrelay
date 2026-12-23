// Vertices are percentages of track width and sky height. The preview, renderer
// and authoritative simulation all use these same contours.
function oval(rx,ry){
 return Array.from({length:36},(_,i)=>[rx*Math.cos(i*Math.PI/18),ry*Math.sin(i*Math.PI/18)])
}
export const roleFields=[
 {name:'Разгонный след',color:'#ffbe59',perk:'Заряд ×2',tip:'Лети впереди. Пилоты в твоём следе заряжаются вдвое быстрее.',
  shape:[[-6,-2],[6,-2],[21,24],[0,20],[-21,24]]},
 {name:'Лобовой щит',color:'#ff936d',perk:'Броня',tip:'Накрой друзей клином перед носом. Он держит удары камней и мин.',
  shape:[[0,-22],[23,-10],[21,1],[0,-5],[-21,1],[-23,-10]]},
 {name:'Фазовые крылья',color:'#d6afff',perk:'Фаза',tip:'Встань в центр ряда. Союзники под крыльями проходят сквозь лазеры.',
  shape:[[-32,-7],[-13,-6],[0,-3],[13,-6],[32,-7],[28,5],[11,8],[0,3],[-11,8],[-28,5]]},
 {name:'Ремонтный трос',color:'#70efff',perk:'Ремонт ×3',tip:'Вытяни трос за собой. Держи на нём раненых для тройной скорости ремонта.',
  shape:[[-7,-1],[7,-1],[7,28],[0,33],[-7,28]]},
 {name:'Орбита',color:'#c495ff',perk:'Магнит',tip:'Держи друзей в кольце. Они тянут кристаллы издалека. В центре поле не действует.',
  shape:oval(24,16),hole:oval(9,6)},
 {name:'Спасательная капсула',color:'#ff9ec5',perk:'Щит',tip:'Собери плотную группу. Капсула даёт каждому щит от одного удара раз в 6 секунд.',
  shape:oval(15,11)},
 {name:'Двойной захват',color:'#c1ff70',perk:'Опыт ×2',tip:'Веди два луча между рядами. Союзники получают двойной опыт за кристаллы и делятся с тобой.',
  shape:[[-25,-21],[-12,-23],[0,-7],[12,-23],[25,-21],[6,2],[-6,2]]},
 {name:'Грузовая платформа',color:'#ffe364',perk:'Метры ×3',tip:'Держись в хвосте. Сбор кристаллов над платформой приносит втрое больше метров.',
  shape:[[-25,-21],[25,-21],[25,-8],[9,-8],[6,1],[-6,1],[-9,-8],[-25,-8]]}
]
export const fieldScale=(p,t)=>p.wide>t?1.5:1
// One bit per role, in the same order as roleFields.
export const buff={charge:1,armor:2,phase:4,repair:8,magnet:16,bubble:32,xp:64,meters:128}
function inside(points,x,y){
 let hit=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[i],b=points[j]
   if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }
 return hit
}
export function inZone(p,q,t){
 const scale=100/fieldScale(p,t),x=(q.x-p.x)*scale,y=(q.y-p.y)*scale
 if(Math.abs(x)>32||Math.abs(y)>33)return false
 const f=roleFields[p.role]
 return inside(f.shape,x,y)&&(!f.hole||!inside(f.hole,x,y))
}
export function linkZones(s){
 // Humans project continuously. Bots pulse during a cast. Identical effects never stack.
 const emitters=s.pilots.filter(p=>!p.bot||p.until>s.age&&p.hp===1)
 for(const p of s.pilots)p.members=0
 for(const q of s.pilots){
   q.buffs=0;q.helper=-1;q.leech=-1
   let best=Infinity
   for(const p of emitters){
     if(p===q||!inZone(p,q,s.age))continue
     p.members|=1<<q.id
     q.buffs|=1<<p.role
     if(p.role===6&&(q.leech<0||!p.bot))q.leech=p.id
     const d=(q.x-p.x)**2+(q.y-p.y)**2+(p.bot?1:0)
     if(d<best){best=d;q.helper=p.id}
   }
   if((q.buffs&buff.bubble)&&!q.bubble&&!(q.rearm>s.age)){q.bubble=true;q.rearm=s.age+6}
 }
}
export const prizes=[
 {name:'Суперзона',color:'#ce91ff',info:'Размер зоны ×1,5 на 6 с'},
 {name:'Батарея',color:'#63e4ff',info:'Мгновенный полный заряд'},
 {name:'Звезда',color:'#ffdb5c',info:'Метры и опыт за кристаллы ×2 на 6 с'},
 {name:'Ремкомплект',color:'#71ffac',info:'Полный ремонт и +4% к корпусу стаи'}
]
// All contact outlines use the same 2:3 playfield, even on wider screens.
export const coreRadius=.028,gateRadius=.135,beamRadius=.01,aspect=1.5
export const dangerRadius=e=>e.gate?beamRadius:e.mine?.052:.062
export const clearGap=gateRadius-coreRadius-beamRadius
// Sweep the cabin from the previous tick so a fast swipe cannot skip an obstacle.
// The laser consists of two horizontal rays with rounded tips.
export function touches(e,x0,d0,x1,d1,margin=0){
 const radius=coreRadius+dangerRadius(e)+margin
 const y0=d0*aspect,y1=d1*aspect
 if(Math.min(y0,y1)>radius||Math.max(y0,y1)<-radius)return false
 const dx=x1-x0,dy=y1-y0
 function near(x){
   const t=Math.max(0,Math.min(1,((x-x0)*dx-y0*dy)/(dx*dx+dy*dy||1)))
   return (x0+t*dx-x)**2+(y0+t*dy)**2<=radius**2
 }
 if(!e.gate)return near(0)
 const t=Math.max(0,Math.min(1,-y0/(dy||1)))
 return (Math.abs(x0+dx*t)>=gateRadius&&Math.abs(y0+dy*t)<=radius)||near(gateRadius)||near(-gateRadius)
}
export function sharePrize(s,p,item){
 p.bonus=item;p.picked=s.age;p.bonuses++;p.shared=0
 // Snapshot the targets before the pickup itself can expand the field.
 const targets=s.pilots.filter(q=>q===p||inZone(p,q,s.age))
 for(const q of targets){
   if(q!==p)p.shared++
   if(item===0)q.wide=s.age+6
   if(item===1)q.charge=1
   if(item===2)q.star=s.age+6
   if(item===3){q.hp=1;q.stun=0;if(q.id===s.sos)s.sos=null}
 }
 if(item===3)s.hearts=Math.min(100,s.hearts+4)
}
