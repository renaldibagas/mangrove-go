import { timingSafeEqual } from 'hono/utils/buffer'
import { profiles } from './profiles.js'
import { stationCode } from './visit.js'
import { quests } from './quizzes.js'

const names=Object.keys(profiles)
const token=()=>crypto.randomUUID()
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

export async function admin(c,notes){
    const db=c.env.DB,password=c.env.MGO_ADMIN_PASSWORD,req=c.req.raw,url=new URL(req.url)
    const page=url.pathname, en=url.searchParams.get('lang')==='en',t=(id,english)=>en?english:id
    const lang=en?'en':'id',route=path=>`/admin${path}?lang=${lang}`
    c.header('Cache-Control','private, no-store')
    c.header('X-Robots-Tag','noindex, nofollow')
    c.header('Content-Security-Policy',"default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
    const fail=status=>c.body(null,status)
    if(!password)return fail(404)
    const redirect=path=>c.redirect(path,303)
    const cookie=req.headers.get('cookie')?.match(/(?:^|;\s*)mgo_staff=([\w-]+)/)?.[1]
    const session=cookie && await db.prepare('SELECT expires,csrf FROM admin_sessions WHERE id=?').bind(cookie).first()
    const signedIn=session?.expires>Date.now()
    const secure=url.protocol==='https:'
    const setCookie=(value,age)=>c.header('Set-Cookie',`mgo_staff=${value}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`)
    const pages=[['',t('Ringkasan','Overview')],['/notes',t('Catatan','Notes')],['/qr',t('Kode QR','QR codes')]]
    const csrf=`<input type="hidden" name="csrf" value="${session?.csrf||''}">`
    function send(body,status=200){
      return c.html(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mangrove Go · Admin</title><link rel="stylesheet" href="/staff.css"><body>
        <header><strong>Mangrove Go <i>Admin</i></strong><a href="${signedIn?page:'/admin'}?lang=${en?'id':'en'}">${en?'ID':'EN'}</a>
        ${signedIn?`<form method="post" action="${route('/logout')}">${csrf}<button>${t('Keluar','Sign out')}</button></form>`:''}</header>
        ${signedIn?`<nav>${pages.map(([path,label])=>`<a href="${route(path)}" aria-current="${page==='/admin'+path?'page':'false'}">${label}</a>`).join('')}</nav>`:''}
        <main>${body}</main></body></html>`,status)
    }
    const login=error=>send(`<form class="login" action="${route('/login')}" method="post"><img src="/leaf.webp" alt="" width="65"><h1>${t('Masuk sebagai petugas','Staff sign-in')}</h1><label>${t('Kata sandi','Password')}<input type="password" name="password" autocomplete="current-password" required maxlength="512"></label>${error?`<p role="alert">${t('Kata sandi salah.','Incorrect password.')}</p>`:''}<button>${t('Masuk','Sign in')}</button></form>`,error?401:200)
    if(req.method==='POST'){
      if(req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return fail(403)
      const form=new URLSearchParams(await req.text())
      if(page==='/admin/login'){
        if(!await timingSafeEqual(form.get('password')||'',password))return login(true)
        const key=token()
        await db.batch([
          db.prepare('DELETE FROM admin_sessions WHERE expires<=? OR id=?').bind(Date.now(),cookie||''),
          db.prepare('INSERT INTO admin_sessions VALUES (?,?,?)').bind(key,Date.now()+3600000,token()),
        ])
        setCookie(key,3600)
        return redirect(route(''))
      }
      if(!signedIn||form.get('csrf')!==session.csrf)return fail(403)
      if(page==='/admin/logout'){await db.prepare('DELETE FROM admin_sessions WHERE id=?').bind(cookie).run();setCookie('',0);return redirect(route(''))}
      if(page!=='/admin/notes')return fail(404)
      const station=Number(form.get('station')),id=form.get('id')?.trim(),english=form.get('en')?.trim()
      if(!form.get('station')||!names[station]||id==null||english==null||id.length>400||english.length>400||!!id!==!!english)return fail(400)
      if(id)await db.prepare('INSERT OR REPLACE INTO notes VALUES (?,?,?)').bind(station,id,english).run()
      else await db.prepare('DELETE FROM notes WHERE station=?').bind(station).run()
      return redirect(route('/notes')+`&saved=${station}#s${station}`)
    }
    if(req.method!=='GET')return fail(405)
    if(!signedIn)return page==='/admin'?login(false):redirect(route(''))
    if(page==='/admin/notes'){
      const all=await notes(db)
      return send(`<h1>${t('Catatan petugas','Park notes')}</h1><p>${t('Isi kedua bahasa untuk menerbitkan catatan di profil tanaman. Kosongkan keduanya untuk menghapusnya. Maksimal 400 karakter per bahasa.','Fill both languages to publish a note on a plant profile. Clear both to remove it. Up to 400 characters per language.')}</p>`+names.map((name,i)=>{
        const saved=url.searchParams.get('saved')===String(i)
        return `<details id="s${i}" ${saved?'open':''}><summary>${stationCode(i)} · ${name} ${all[i]?'✦':''}</summary><form method="post" action="${route('/notes')}">${csrf}<input type="hidden" name="station" value="${i}">${saved?`<p role="status">${t('Tersimpan','Saved')}</p>`:''}<label>Bahasa Indonesia<textarea maxlength="400" name="id">${escape(all[i]?.id||'')}</textarea></label><label>English<textarea maxlength="400" name="en">${escape(all[i]?.en||'')}</textarea></label><button>${t('Simpan','Save')}</button></form></details>`
      }).join(''))
    }
    if(page==='/admin/qr'){
      const base=escape(new URL(c.env.MGO_PUBLIC_ORIGIN||url).origin)
      return send(`<h1>${t('Pos tanaman','Plant stations')}</h1><p>${base} · ${t('Cetak dengan Ctrl+P atau menu cetak peramban.','Print with Ctrl+P or your browser’s print menu.')}</p><div class="sheet">`+names.map((name,i)=>`<section><div data-url="${base}/?station=${stationCode(i)}"></div><b>${name}</b><code>${stationCode(i)}</code></section>`).join('')+'</div><script type="module" src="/staff-qr.js"></script>')
    }
    if(page!=='/admin')return fail(404)
    const [counts,{results:plants},{results:topics}]=await db.batch([
      db.prepare('SELECT count(*) n FROM (SELECT visit FROM badges UNION SELECT visit FROM challenges)'),
      db.prepare('SELECT station,count(*) n FROM badges GROUP BY station'),
      db.prepare('SELECT topic,count(*) n FROM challenges GROUP BY topic'),
    ])
    const visits=counts.results[0].n
    const total=rows=>rows.reduce((n,row)=>n+row.n,0)
    const stats=[[visits,t('Kunjungan dengan lencana','Visits with badges')],[total(plants),t('Lencana tanaman','Plant badges')],[total(topics),t('Lencana tantangan','Challenge badges')]]
    return send(`<h1>${t('Aktivitas pengunjung','Visitor activity')}</h1><p>${t('Hanya lencana yang sudah disinkronkan.','Includes synced badges only.')}</p><div class="stats">${stats.map(([n,text])=>`<section><strong>${n}</strong>${text}</section>`).join('')}</div><h2>${t('Tantangan','Challenges')}</h2>${quests.map((q,i)=>`<div class="row">${t(...q.name)}<b>${topics.find(r=>r.topic===i)?.n||0}</b></div>`).join('')}<h2>${t('Pos tanaman','Plant stations')}</h2>${names.map((name,i)=>`<div class="row">${stationCode(i)} · ${name}<b>${plants.find(r=>r.station===i)?.n||0}</b></div>`).join('')}`)
}
