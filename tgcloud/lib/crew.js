export function makeCrew(swarmMode=true){
 const defaults=[
  {name:'Кэп',title:'Капитан',role:0,bot:false},
  {name:'Саня',title:'Министр гравитации',role:4,bot:true},
  {name:'Лёха',title:'Начальник отдела ДТП',role:1,bot:true}
 ]
 if(swarmMode){
  const names=['Лиса','Дэн','Вика','Макс','Тёма','Аня','Луна','Вася','Лера','Рома','Кот','Кира','Ваня','Паша','Ника','Яша','Мишка']
  for(const name of names)defaults.push({name,title:'Пилот',role:defaults.length%8,bot:true})
 }
 return defaults
}
