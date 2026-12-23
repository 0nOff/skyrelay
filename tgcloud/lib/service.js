import {change, publicTeam, total, crewLimit} from './game.js'

export async function service(db, user, input) {
  if(!user || !input || !/^[a-z0-9]{12}$/.test(input.code) || typeof input.code!=='string') return {error:'Неверный код экипажа'}
  const {code,action}=input
  if(action==='board'){
    const size=input.size
    if(!Number.isInteger(size)||size<1||size>crewLimit) return {error:'Неверный размер команды'}
    const top=await db.all('SELECT name, score, (code=:code) AS mine FROM crews WHERE size=:size AND score>0 ORDER BY score DESC, code LIMIT 20',{':size':size,':code':code})
    return {top}
  }
  // Optimistic version check prevents a concurrent teammate's record from being lost.
  for(let i=0;i<4;i++){
    const row=await db.get('SELECT * FROM crews WHERE code=:code',{':code':code})
    const before=row ? {name:row.name,pilots:JSON.parse(row.pilots)} : null
    if(action==='read') return {team:before && publicTeam(before,user)}
    if(!before && !input.create) return {error:'Экипаж не найден'}
    let team
    try {team=change(before,user,input)} catch(e){return {error:e.message}}
    const args={':code':code,':size':team.pilots.length,':score':total(team),':name':team.name,':pilots':JSON.stringify(team.pilots)}
    const res=row
      ? await db.run('UPDATE crews SET rev=rev+1,size=:size,score=:score,name=:name,pilots=:pilots WHERE code=:code AND rev=:rev',{...args,':rev':row.rev})
      : await db.run('INSERT INTO crews (code,rev,size,score,name,pilots) VALUES (:code,1,:size,:score,:name,:pilots) ON CONFLICT(code) DO NOTHING',args)
    if(res.rowsAffected===1) return {team:publicTeam(team,user)}
  }
  return {error:'Экипаж обновляется. Повтори попытку.'}
}
