import {openDB} from 'idb'

export function stationCode(i){return `MG${String(i+1).padStart(2,'0')}`}
export function decodeStation(input,origin){
 let code=input.trim()
 if(/^https?:/i.test(code)){
 try{const url=new URL(code);if(url.origin!==origin||url.pathname!=='/')return -1;code=url.searchParams.get('station')||''}catch{return -1}
 }
 const match=/^MG(0[1-9]|1\d|2[0-4])$/i.exec(code)
 return match?Number(match[1])-1:-1
}

let db
const legacyKeys=()=>Object.keys(localStorage).filter(k=>/^badge:[a-f0-9-]{36}:(?:challenge:[0-3]|[0-9]|1\d|2[0-3])$/.test(k))

export async function initVisit(){
  if(!localStorage.visit)localStorage.visit=crypto.randomUUID()
  try{
    db=await openDB('mangrove-go',1,{
      upgrade(database){database.createObjectStore('badges').createIndex('status','status')},
    })
    const keys=legacyKeys()
    if(!keys.length)return
    // Import completed and pending badges, including visits ended while offline.
    const tx=db.transaction('badges','readwrite')
    for(const key of keys)tx.store.put({status:'pending'},key)
    await tx.done
    for(const key of keys)localStorage.removeItem(key)
  }catch{
    db?.close()
    db=null
  }
}

async function pendingKeys(){
  return db ? db.getAllKeysFromIndex('badges','status','pending') : legacyKeys().filter(k=>localStorage[k]==='pending')
}

function progress(id,keys){
  const prefix=`badge:${id}:`
  const stations=[],challenges=[]
  for(const key of keys){
    if(!key.startsWith(prefix))continue
    const code=key.slice(prefix.length)
    if(code.startsWith('challenge:'))challenges.push(Number(code.slice(10)))
    else stations.push(Number(code))
  }
  return {stations:stations.sort((a,b)=>a-b),challenges:challenges.sort((a,b)=>a-b)}
}

export async function readVisit(){
  const id=localStorage.visit
  const prefix=`badge:${id}:`
  const keys=db ? await db.getAllKeys('badges',IDBKeyRange.bound(prefix,prefix+'\uffff')) : legacyKeys()
  return {id,...progress(id,keys),pending:(await pendingKeys()).length>0}
}

export async function claim(i,kind='plant'){
  const key=`badge:${localStorage.visit}:${kind==='challenge'?'challenge:':''}${i}`
  if(db){
    const tx=db.transaction('badges','readwrite')
    if(await tx.store.get(key))return false
    tx.store.put({status:'pending'},key)
    await tx.done
  }else{
    if(localStorage.getItem(key))return false
    localStorage.setItem(key,'pending')
  }
  localStorage.badgeChange=crypto.randomUUID()
  return true
}

export async function sync(restore=false){
  const pending=await pendingKeys()
  const visits=new Set(pending.map(k=>k.split(':')[1]))
  if(restore)visits.add(localStorage.visit)
  for(const visit of visits){
    const badges=progress(visit,pending)
    const res=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visit,...badges}),signal:AbortSignal.timeout(9000)})
    if(!res.ok)throw Error('sync')
    const saved=await res.json()
    // A scan can finish during the request. Only acknowledge keys the server returned.
    const prefix=`badge:${visit}:`
    const keys=[...saved.stations.map(n=>prefix+n),...saved.challenges.map(n=>prefix+'challenge:'+n)]
    if(!keys.length)continue
    if(db){
      const tx=db.transaction('badges','readwrite')
      for(const key of keys)tx.store.put({status:'saved'},key)
      await tx.done
    }else for(const key of keys)localStorage.setItem(key,'saved')
    localStorage.badgeChange=crypto.randomUUID()
  }
}
