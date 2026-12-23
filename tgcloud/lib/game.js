// The same rules run in the browser, in Node and in a Telegram endpoint.
export const roles = [
  ['Ловец', 'Кольца шире на 20%'],
  ['Штурман', 'Прицел медленнее на 20%'],
  ['Механик', 'Один запасной импульс']
]
// Safety ceiling for one replay payload and validation cost.
export const maxHits = 400
export const crewLimit = 3
export const start = (role, gift) => ({role, left: Number(gift) + Number(role === 2), hits:0, perfect:0, points:0, over:false})

// Travel is measured in world units. The sweep always passes the centre of the ring.
export function aim(run, ms) {
  const i = Math.min(20, run.hits)
  const spread = .66 * Math.cos(ms * (1.35 + i * .171) * (run.role === 1 ? .8 : 1) / 1000)
  const angle = spread * (run.hits % 2 ? -1 : 1)
  const distance = Math.sin(angle) * 186
  const radius = (Math.max(14,37 - i * 1.53)) * (run.role === 0 ? 1.2 : 1)
  return {angle, radius, ok: Math.abs(distance) <= radius, bull: Math.abs(distance) <= 11}
}

export function boost(run, ms) {
  const shot = aim(run, ms)
  if (shot.ok) {
    run.hits++
    if (shot.bull) run.perfect++
    run.points += shot.bull ? 125 : 100
    run.over = run.hits === maxHits
  } else if (run.left) run.left--
  else run.over = true
  return shot
}

export function replay(role, gift, taps) {
  if (!Array.isArray(taps) || taps.length > maxHits + 2) throw Error('Некорректная попытка')
  const run = start(role,gift)
  for (const ms of taps) {
    if (run.over || !Number.isSafeInteger(ms) || ms < 0 || ms > 3600000) throw Error('Ошибка записи полёта')
    boost(run,ms)
  }
  if (!run.over) throw Error('Полёт ещё идёт')
  return run
}

export const total = team => team.pilots.reduce((sum,p) => sum + p.points,0)
export function publicTeam(team, user) {
  const pilots = team.pilots.map(({uid,...pilot})=>pilot)
  return {name:team.name,pilots,total:total(team),me:team.pilots.findIndex(p=>p.uid===user)}
}

function clean(s, n) {
  return typeof s === 'string' ? [...s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,n).join('') : ''
}

export function change(current, user, input) {
  const {name, nick, role, action, leg, taps, gift} = input
  const team = current ? {name:current.name,pilots:current.pilots.map(p=>({...p}))} : {name:clean(name,22),pilots:[]}
  const index = team.pilots.findIndex(p=>p.uid===user)
  const slot = index<0 ? team.pilots.length : index
  if (slot>=crewLimit) throw Error('Все места заняты')
  if (leg!==slot) throw Error('Состав изменился. Обнови экипаж.')
  if (!Number.isInteger(role) || !roles[role]) throw Error('Выбери лычку')
  if (team.pilots.some(p=>p.role===role && p.uid!==user)) throw Error('Лычка уже занята')
  if (!current || slot===0 && action==='profile') team.name = clean(name,22)
  if (!team.name || !clean(nick,14)) throw Error('Введи название и позывной')
  if (team.pilots.some(p=>p.uid!==user && p.nick.toLowerCase()===clean(nick,14).toLowerCase())) throw Error('Такой позывной уже занят')
  if(index<0) team.pilots.push({uid:user,nick:clean(nick,14),role,points:0,perfect:0,bonus:false})
  const p = team.pilots[slot]
  if (action==='profile') {
    p.nick=clean(nick,14)
    if (p.points && p.role!==role) throw Error('После первого рекорда лычка закреплена')
    p.role=role
  } else if(action==='score') {
    if(p.role!==role || typeof gift!=='boolean' || (gift && !team.pilots[slot-1]?.bonus)) throw Error('Проверь состав экипажа')
    const run=replay(p.role,gift,taps)
    if(run.points>p.points) {p.points=run.points;p.perfect=run.perfect}
    if(run.perfect>=3) p.bonus=true
  } else throw Error('Неизвестная команда')
  return team
}
