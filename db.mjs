import {DatabaseSync} from 'node:sqlite'

export function connect(file){
  const sql=new DatabaseSync(file)
  sql.exec(`CREATE TABLE IF NOT EXISTS crews (
    code TEXT PRIMARY KEY, rev INTEGER NOT NULL, size INTEGER NOT NULL,
    score INTEGER NOT NULL, name TEXT NOT NULL, pilots TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS by_size_score ON crews(size,score);`)
  return {
    get:(q,args={})=>sql.prepare(q).get(args),
    all:(q,args)=>sql.prepare(q).all(args),
    run:(q,args)=>({rowsAffected:sql.prepare(q).run(args).changes})
  }
}
