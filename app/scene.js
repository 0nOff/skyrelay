const $ = id=> document.getElementById(id)
const canvas=$('sky'), g=canvas.getContext('2d')
let w,h,dpr,unit
const pi=Math.PI, turn=pi*2, {cos,sin,sqrt}=Math
const clip=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const navy='#102b45', cream='#fff8d8', coral='#ff5a37', lemon='#ffda62'
function resize(){
  dpr=Math.min(2,window.devicePixelRatio || 1)
  w=canvas.clientWidth;h=canvas.clientHeight
  canvas.width=w*dpr;canvas.height=h*dpr
  unit=Math.min(w/326,h/432,1.58)
  g.setTransform(dpr,0,0,dpr,0,0)
  g.lineJoin=g.lineCap='round'
}
function push(x,y,scale=1,a=0){g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(a)}
function pop(){g.restore()}
function paint(fill,edge,lw){if(fill){g.fillStyle=fill;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=lw||2;g.stroke()}}
function ellipse(x,y,a,b,...colors){g.beginPath();g.ellipse(x,y,a,b,0,0,turn);paint(...colors)}
function ball(x,y,r,...colors){ellipse(x,y,r,r,...colors)}
function box(x,y,a,b,r,...colors){g.beginPath();if(g.roundRect)g.roundRect(x,y,a,b,r);else g.rect(x,y,a,b);paint(...colors)}
function path(p,f,c,a){
  g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  if(f)g.closePath();paint(f,c,a)
}
function line(p,c,a=2){path(p,null,c,a)}
function star(x,y,r,c){path([x,y-r,x+r*.23,y-r*.21,x+r*.83,y,x+r*.23,y+r*.21,x,y+r,x-r*.23,y+r*.21,x-r*.83,y,x-r*.23,y-r*.21],c)}
function glow(x,y,r,col){
  const light=g.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,col);light.addColorStop(1,col.slice(0,7)+'00');ball(x,y,r,light)
}
function mix(a,b,u){return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*u)).join(',')+')'}
function cloud(x,y,s){
  push(x,y,s)
  for(const [a,b,r] of [[-48,0,14],[-22,-7,22],[6,-13,28],[33,-8,17],[53,0,11]]){
    ball(a,b,r,'#ffd3ab');ball(a-3,b-4,r-1,'#fff0c8')
  }
  ellipse(2,6,78,6,'#ffe8be');ellipse(31,13,65,3,'#ffb69e');pop()
}
function mountains(y,s,col,seed){
  const n=Math.ceil(w/45)+2
  push(0,y)
  const p=[]
  for(let j=0;j<=n;j++)p.push((j-1)*45,-s*(.55+.33*sin(j*2.7+seed)+.26*cos(j*1.1+seed)))
  path([-50,360,...p,w+50,360],col)
  for(let i=2;i<p.length-2;i+=2){
    let x=p[i],top=p[i+1],left=p[i-1],right=p[i+3]
    if(top<left&&top<right) {
      path([x,top,x+45,right,x+25,right+40], '#112f604d')
      if(s>83)path([x,top,x+14,top+(right-top)*.31,x+5,top+9,x-1,top+17,x-6,top+9,x-14,top+(left-top)*.31],'#ffe5bd')
    }
  }
  pop()
}
function sky(m,t){
  const high=clip(m/1950),rise=Math.min(1,m/680),lift=rise*h*.53
  let grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,mix([16,56,104],[10,16,43],high))
  grad.addColorStop(.44,mix([30,144,191],[34,40,89],high))
  grad.addColorStop(.69,mix([134,215,223],[65,75,151],high))
  grad.addColorStop(.88,mix([255,192,132],[151,104,161],high))
  grad.addColorStop(1,mix([255,143,89],[243,151,131],high))
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=1;i<94;i++){
    let x=(i*1.618034%1)*w,y=((cos(i*13.316)*.5+.5)*h+m*.043)%(h*.95)
    g.globalAlpha=clip(.7-y/h+high*.75)*(.76+.22*sin(t*1.7+i))
    if(i%9)ball(x,y,i%3*.46+.48,'#fffde4');else star(x,y,4+i%4,'#fffacf')
  }
  g.globalAlpha=1
  const sunX=w*.835,sunY=h*(.605-high*.35),r=unit*(30+high*10)
  glow(sunX,sunY,r*3.1,'#ffde8277')
  ball(sunX,sunY,r,'#ffdd9e')
  ball(sunX-3,sunY-3,r*.95,'#fff4c7')
  if(high>.15){
    g.globalAlpha=high
    for(let i=0;i<6;i++)ball(sunX+r*.62*cos(2*i),sunY+r*.6*sin(i*3),r*(.08+i*.019),'#e7bd8a')
    g.globalAlpha=1
  }
  if(m>700){
    g.globalAlpha=clip((m-700)/500)
    let y=h*.92+sin(m*.003)*12
    ellipse(w*.5,y+1.35*w,w*2.3,w*1.35,'#3f86b8','#a7fff5',6)
    ellipse(w*.5,y+1.35*w+14,w*2.3,w*1.35,'#235689')
    g.globalAlpha=1
  }
  if(m<1700){
    g.globalAlpha=.88*(1-clip((m-400)/1300))
    cloud(w*.13+sin(t*.19)*11,h*.52+lift*.52,.72*unit)
    cloud(w*.84+cos(t*.16)*10,h*.71+lift*.43,1.05*unit)
    cloud(w*.32+cos(t*.15)*12,h*.78+lift*.55,.54*unit)
    cloud(w*.98+sin(t*.3)*7,h*.46+lift*.57,.53*unit)
    g.globalAlpha=1
  }
  if(rise<1){
    mountains(h*.93+lift,98*unit,'#7683a1',13)
    mountains(h*.97+lift*1.15,71*unit,'#395e80',5)
    mountains(h*1.04+lift*1.3,64*unit,'#153955',7)
    for(let j=0;j<w/12;j++){
      const tx=j*12,y=h+lift*1.4
      const k=16+14*sin(j*16)+28*(.5+.5*cos(j*1.6))
      path([tx-13,y+1,tx,y-k,tx+13,y+1],'#102e46')
    }
    tower(w*.1,h*.94+lift*1.2,unit*.85)
    tower(w*.917,h*1.04+lift*1.25,unit)
  }
  if(m>500){
    push(w*.12,((m*.37)%(h+75))-44,unit*.63,-.45)
    line([-46,0,46,0],cream,4)
    for(let d of [-41,13]){
      box(d,-10,28,20,1,'#235a87','#a6f1ff',1.8)
      for(let j=6;j<28;j+=7)line([d+j,-9,d+j,9],'#87a8c9',1)
    }
    box(-9,-12,18,24,3,lemon,navy);line([0,-12,0,-23],cream,2);ball(0,-24,3,coral);pop()
  }
}
function tower(x,y,s){
  push(x,y,s)
  line([-17,60,-6,-49,6,-49,17,60],navy,4)
  for(let j=-41;j<60;j+=20)line([-9,j,9,j+20,9,j,-9,j+20],navy,2)
  box(-13,-53,26,8,2,navy);line([0,-52,0,-81],navy,2);ball(0,-81,3,coral)
  path([1,-79,24,-73,1,-66],coral);pop()
}
function rocket(x,y,r,t,engine,colour=coral){
  push(x,y,1,r)
  const flame=(engine?45:13)+3*cos(t*30)
  glow(0,24,flame*1.32,'#ff9b40a0')
  path([-8,16,-7,28,-5,25,0,21+flame,5,26,8,30,8,16],'#ff8440')
  path([-5,16,0,21+flame*.68,5,16],'#fffab6')
  box(-11,11,22,12,4,'#577189',navy,2.7)
  for(const d of [1,-1]){
    push(0,0);g.scale(d,1)
    path([9,-4,23,9,25,22,12,15],colour,navy,2.7);pop()
  }
  g.beginPath();g.moveTo(0,-31);g.bezierCurveTo(10,-27,20,-7,15,12);g.quadraticCurveTo(0,20,-15,12);g.bezierCurveTo(-20,-7,-10,-27,0,-31)
  paint('#fff5cf',navy,3)
  path([0,-29,-10,-17,0,-15,10,-17],colour)
  box(-13,-13,26,20,10,'#173552',navy,2)
  for(const x of [-5,5])box(x-1.6,-7,3.2,7,2,'#90f9ff')
  line([-8,12,8,12],colour,3)
  pop()
}

