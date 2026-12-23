let active, priorFrame=0, motionTime=0, noteTimer
let muted=true, audio
function soundIcon(){
  $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h5l6-5v16l-6-5H3z"/><path d="'+(muted?'M18 10l4 4m-4 0 4-4':'M18 8q4 4 0 8m2-11q7 7 0 14')+'"/></svg>'
  $('sound').setAttribute('aria-label',muted?'Включить звук':'Выключить звук')
}
function chirp(hz,delay=0){
  if(!audio||muted)return
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime+delay
  osc.type='sine';osc.frequency.value=hz;osc.connect(gain);gain.connect(audio.destination)
  gain.gain.setValueAtTime(.08,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.22)
  osc.start(now);osc.stop(now+.23)
}
$('sound').onclick=()=>{
  if (!audio && window.AudioContext)audio=new AudioContext()
  muted=!muted;audio?.resume();soundIcon();chirp(700)
}
function note(message){
  clearTimeout(noteTimer)
  $('notice').textContent=message
  noteTimer=setTimeout(()=>$('notice').textContent='',750)
}
function initRun(){
  const mine=team?.me??-1
  const pilots=team?.pilots||[]
  const leg=mine<0?pilots.length:mine
  const role=pilots[mine]?.role??freeRole()
  const gift=!!pilots[leg-1]?.bonus
  const base=pilots.slice(0,leg).reduce((a,p)=>a+p.points,0)
  active={run:start(role,gift),gift,base,leg,taps:[],elapsed:0,motion:null,done:false}
  note('')
  $('hint').hidden=false
  $('hint').querySelector('span').textContent=gift?pilots[leg-1].nick+' → щит от первого промаха':leg<2?'3 раза в центр — щит другу':'За кольцо 100 м, за центр 125 м'
  $('leg').textContent=leg<crewLimit?'ПИЛОТ '+(leg+1)+' / 3':'ЭКИПАЖ ПОЛОН'
  updateHUD()
  updateFooter()
  render()
}
function updateHUD(){
  const {run,base}=active
  $('alt').textContent=(base+run.points).toLocaleString('ru')
  $('hits').textContent=String(run.hits)
  $('shield').textContent=[run.left?'Щит ×'+run.left:'',active.leg<2?(run.perfect>=3?'Щит другу ✓':'В центр '+run.perfect+'/3'):''].filter(Boolean).join(' · ')
}
function render(){if(active)draw(active,motionTime)}
function tap(){
  if(!active || active.motion || active.done || !$('sheet').hidden || pending)return
  if(active.leg>=crewLimit)return crewMenu()
  $('hint').hidden=true
  const ms=Math.round(active.elapsed),next={...active.run}
  const shot=boost(next,ms)
  active.taps.push(ms)
  active.motion={age:0,next,duration:shot.ok?445:560}
  chirp(shot.ok?460:180);if(shot.bull)chirp(890,.09)
}
function frame(now){
  const dt=Math.min(75,now-priorFrame)
  priorFrame=now
  if(active && !active.done && $('sheet').hidden && !document.hidden && onscreen){
    motionTime+=dt/1000
    if(active.motion){
      const m=active.motion
      m.age+=dt
      if(m.age>=m.duration){
        const r=m.next, shield=r.left<active.run.left
        const msg=shield?'Щит спас!':r.hits%10===0?'Орбита '+(r.hits/10+1):r.perfect>active.run.perfect?'В центр! +125 м':'+100 м'
        active.motion=null;active.run=r;active.elapsed=0
        updateHUD()
        if(r.over){
          active.done=true;note('');finishRun(active)
        }else note(msg)
      }
    }else active.elapsed=(active.elapsed+dt)%3600000
    if(!active.done)render()
  }
  requestAnimationFrame(frame)
}
let onscreen=true
if(window.IntersectionObserver)new IntersectionObserver(items=>onscreen=items[0].isIntersecting).observe(canvas)
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary && e.button===0){e.preventDefault();tap()}})
document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!$('sheet').hidden){$('dialog').querySelector('.close')?.click();return}
  if((e.code==='Space'||e.code==='Enter') && !e.repeat && !/INPUT|BUTTON/.test(e.target.tagName)){
    e.preventDefault();tap()
  }
})
window.addEventListener('resize',()=>{resize();if(!active?.done)render()})
resize();soundIcon();requestAnimationFrame(frame)
