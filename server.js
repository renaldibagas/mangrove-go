import { DatabaseSync } from 'node:sqlite'
import { readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { createAdaptorServer } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { app } from './api.js'

function localPassword(){
  try{writeFileSync('.admin-password',randomBytes(24).toString('base64url'),{flag:'wx',mode:0o600})}
  catch(error){if(error.code!=='EEXIST')throw error}
  return readFileSync('.admin-password','utf8').trim()
}

// Mirror the D1 operations used by the shared routes in the local SQLite preview.
function localDB(db){
  return {
    prepare(sql){
      const statement=db.prepare(sql)
      const bind=(...args)=>({
        all:()=>({results:statement.all(...args)}),
        first:()=>statement.get(...args),
        run:()=>statement.run(...args),
      })
      return {...bind(),bind}
    },
    batch(statements){
      db.exec('BEGIN')
      try{
        const results=statements.map(statement=>statement.all())
        db.exec('COMMIT')
        return results
      }catch(error){db.exec('ROLLBACK');throw error}
    },
  }
}

app.get('*',serveStatic({root:'./dist',onFound:(_,c)=>c.header('Cache-Control','no-cache')}))

export function serve(dbFile='visits.sqlite',password=process.env.MGO_ADMIN_PASSWORD){
  const db=new DatabaseSync(dbFile)
  db.exec(readFileSync('migrations/0001_pilot.sql','utf8'))
  const env={DB:localDB(db),MGO_ADMIN_PASSWORD:password,MGO_PUBLIC_ORIGIN:process.env.MGO_PUBLIC_ORIGIN}
  return createAdaptorServer({fetch:req=>app.fetch(req,env)}).on('close',()=>db.close())
}

if(import.meta.main){
  const file=process.env.MGO_DB_PATH||'visits.sqlite'
  serve(file,process.env.MGO_ADMIN_PASSWORD||localPassword()).listen(Number(process.env.PORT||4173),()=>console.log('Mangrove Go ready'))
}
