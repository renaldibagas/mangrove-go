import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './server.js'
import {decodeStation} from './visit.js'
import {quests,drawRound} from './quizzes.js'

test('Each challenge has at least 30 distinct bilingual questions and draws ten with the right answers',()=>{
  assert.equal(quests.length,4)
  quests.forEach(({questions,name},topic)=>{
    assert.ok(questions.length>=30,name[1])
    for(const lang of [0,1]){
      assert.equal(new Set(questions.map(q=>q[0][lang])).size,questions.length)
      for(const [prompt,a,b,c,index,why] of questions){
        assert.ok([prompt,a,b,c,why].every(pair=>pair[lang].trim()),prompt[0])
        assert.equal(new Set([a[lang],b[lang],c[lang]]).size,3,prompt[0])
        assert.ok([0,1,2].includes(index),prompt[0])
      }
    }
    const original=structuredClone(questions)
    const round=drawRound(topic)
    assert.equal(round.length,10)
    assert.equal(new Set(round.map(q=>q[0][0])).size,10)
    for(const q of round){
      const source=original.find(row=>row[0][0]===q[0][0])
      assert.deepEqual(q[q[4]+1],source[source[4]+1])
      assert.deepEqual(q[5],source[5])
    }
    assert.deepEqual(questions,original)
  })
})
test('Only known station codes and same-site links are accepted',()=>{
 const site='https://go.example'
 for(const invalid of ['MG00','MG25','MG1','https://else.example/?station=MG04','MG12x'])assert.equal(decodeStation(invalid,site),-1)
 assert.equal(decodeStation(site+'/?station=MG04',site),3)
})
test('Concurrent retries merge observations once and keep visits separate',async t=>{
 const server=serve(':memory:').listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>server.close())
 const visit=crypto.randomUUID(),url=`http://127.0.0.1:${server.address().port}/api/sync`
 const send=(stations,id=visit)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visit:id,stations})})
 await Promise.all([send([0,0,2]),send([2,3]),send([3])]);assert.equal((await send([5,24])).status,400)
 assert.deepEqual(await (await send([])).json(),[0,2,3]);assert.deepEqual(await (await send([],crypto.randomUUID())).json(),[])
})
