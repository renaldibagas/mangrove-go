import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { admin } from './admin.js'
import { quests } from './quizzes.js'

export const app = new Hono()

async function notes(db) {
  const { results } = await db.prepare('SELECT * FROM notes').all()
  return Object.fromEntries(results.map(({station,id,en}) => [station,{id,en}]))
}

app.use('/api/*', async (c,next) => {
  c.header('Cache-Control','no-store')
  await next()
})
app.get('/api/notes', async c => c.json(await notes(c.env.DB)))

const valid = (values,limit) => Array.isArray(values) && values.length <= limit &&
  values.every(n => Number.isInteger(n) && n >= 0 && n < limit)

app.post('/api/sync', bodyLimit({maxSize:1024}), async c => {
  if (c.req.header('content-type')?.split(';')[0] !== 'application/json') return c.body(null,415)
  const {visit,stations,challenges} = await c.req.json().catch(() => null) ?? {}
  if (typeof visit !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(visit) ||
      !valid(stations,24) || (challenges !== undefined && !valid(challenges,quests.length))) return c.body(null,400)

  const db = c.env.DB
  const statements = []
  for (const [table,values] of [['badges',stations],['challenges',challenges]]) {
    if (!values?.length) continue
    const rows = [...new Set(values)]
    statements.push(db.prepare(`INSERT OR IGNORE INTO ${table} VALUES ${rows.map(()=>'(?,?)').join(',')}`)
      .bind(...rows.flatMap(n=>[visit,n])))
  }
  statements.push(db.prepare('SELECT station FROM badges WHERE visit=? ORDER BY station').bind(visit))
  if (challenges !== undefined) statements.push(db.prepare('SELECT topic FROM challenges WHERE visit=? ORDER BY topic').bind(visit))
  const results = await db.batch(statements)
  const topics = challenges === undefined ? undefined : results.pop().results.map(row=>row.topic)
  const saved = results.pop().results.map(row=>row.station)
  return c.json(topics === undefined ? saved : {stations:saved,challenges:topics})
})

app.all('/admin/*', bodyLimit({maxSize:12000}), c => admin(c,notes))
