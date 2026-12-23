import { table, integer, text, index } from 'sdk/db'

export const crews = table('crews', {
  code:text('code').primaryKey(),
  rev:integer('rev').notNull(),
  size:integer('size').notNull(),
  score:integer('score').notNull(),
  name:text('name').notNull(),
  pilots:text('pilots').notNull()
}, t=>({standings:index('by_size_score').on(t.size,t.score)}))
