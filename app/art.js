function ring(x,y,r,shot,t){
  const col=shot.bull?'#ffffd8':shot.ok?'#60ffd3':'#ffd251'
  push(x,y)
  glow(0,0,r*2.15,shot.ok?'#92fff7bd':'#ffe07d59')
  ball(0,0,r,'#082d584d','#153b59',9)
  ball(0,0,r,'',col,5)
  push(0,0,1,t*.64)
  for(let i=0;i<4;i++){g.rotate(pi/2);box(-5,r-5,10,10,2,cream,navy,2)}
  pop()
  if(shot.bull)ball(0,0,r-4,'#afffa877')
  star(0,0,shot.bull?15:10,cream)
  pop()
}

const course=[-40,41,-52,3,61,-46,38,-62,60,8,-40]
function draw(s,t) {
  const {run,base,motion}=s
  const shot=aim(run,s.elapsed)
  const slot=run.hits % (course.length-1)
  const x=course[slot], dx=course[slot+1]-x, dy=-sqrt(186*186-dx*dx)
  const angle=Math.atan2(dx,-dy)+shot.angle
  const phase=motion?clip(motion.age/motion.duration):0
  const success=!!motion && shot.ok
  const shift=success ? phase**2*(3-2*phase) : 0
  const rescue=motion && motion.next.left<run.left
  const flight=rescue?sin(phase*pi)*.93:phase
  let px=x+sin(angle)*186*flight, py=-cos(angle)*186*flight
  if(success) {
    px+=(dx-sin(angle)*186)*phase**5
    py+=(dy+cos(angle)*186)*phase**5
  }else if(motion && !rescue)py+=phase**3*290
  sky(base+run.points+shift*100,t)
  push(w/2,h*.665-dy*unit*shift,unit)
  if(run.hits===0&&base===0){
    box(x-12,42,24,280,2,'#315877',navy,3)
    for(let i=53;i<h;i+=18)line([x-9,i,x+9,i+16,x+9,i,x-9,i+16],'#102d48',2)
    box(x-41,33,82,12,4,'#688fa2',navy,3)
    for(let j=x-34;j<x+36;j+=13)line([j,40,j+4,36],lemon,3)
    for(let i of [-38,38])ball(x+i,30,3.8,coral,navy,1.5)
  }else ellipse(x,0,29,25,'#ffffff14','#c4f6ff6e',2)
  ring(x+dx,dy,shot.radius,shot,t)
  if(!motion){
    push(x,0,1,angle)
    const col=shot.ok?'#a1ffd2':'#fffbd9'
    line([0,-36,0,-169],'#16355c59',3)
    for(let j=40;j<179;j+=14)ball(0,-j,2.1,col)
    path([-6,-171,0,-185,6,-171],col,navy,1.4)
    pop()
  } else {
    for(let i=1;i<=9;i++){
      const d=flight*i*5
      ball(px-d*sin(angle)+sin(i*4+t*9)*6,py+d*cos(angle)+17,6-i*.52,i%2?lemon:cream)
    }
    if(rescue)ball(px,py,36,'#93f5ff42','#8dfaff',3)
    if(success && phase>.58)for(let i=0;i<11;i++){
      let a=i*turn/11,r=(phase-.58)*160
      star(x+dx+r*cos(a),dy+r*sin(a),4,i%2?lemon:cream)
    }
  }
  rocket(px,py,angle+(motion&&!success&&!rescue?phase*4:0),t,!!motion)
  pop()
}
