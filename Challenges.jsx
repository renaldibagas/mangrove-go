import React, {useState, useLayoutEffect, useRef} from 'react';
import {ArrowLeft, ArrowRight, Check, Trophy, Lock} from 'lucide-react';
import {quests, drawRound, roundSize} from './quizzes';
export {quests};

export function ChallengeBadges({t,earned,start}) {
  return <><h3><Trophy/>{t('Lencana tantangan','Challenge badges')} · {earned.length}/{quests.length}</h3>
    <div className="medals">{quests.map((quest,i)=>{
      const won=earned.includes(i);
      return <button key={i} className={won?'earned':''} onClick={()=>start(i)}>
        <img src={`/${quest.icon}.webp`} alt=""/>
        <span>{t(...quest.name)}<small>{won?t('Terkumpul','Collected'):t('Ikuti kuis','Take quiz')}</small></span>
        {won?<Check size={18}/>:<Lock size={16}/>}
      </button>
    })}</div></>
}

export function Challenges({t,earned,onWin,showBadges,initial}) {
  const [topic,select]=useState(initial);
  const quest=quests[topic];
  if(!quest)return <><h2>{t('Tantangan Biji','Biji’s challenges')}</h2>
    <div className="brief"><img src="/seed.webp" alt=""/><p>{t(`Pilih topik dan jawab ${roundSize} pertanyaan dengan benar untuk meraih lencana. Kamu boleh mencoba lagi!`, `Choose a topic and answer ${roundSize} questions correctly to earn a badge. You can try again!`)}</p></div>
    <ChallengeBadges {...{t,earned}} start={select}/></>;
  return <Round {...{topic,t,onWin,showBadges}} backToTopics={()=>select(null)}/>;
}

function Round({topic,t,onWin,showBadges,backToTopics}) {
  const [questions]=useState(()=>drawRound(topic));
  const [step,advance]=useState(0),[answer,choose]=useState(null),[fresh,setFresh]=useState(null);
  const heading=useRef(null);
  useLayoutEffect(()=>{
    heading.current.closest('dialog').scrollTop=0;
    heading.current.focus({preventScroll:true});
  },[step]);
  const quest=quests[topic];
  const question=questions[step],title=t(...quest.name),last=step===questions.length-1;
  const back=<button className="link" onClick={backToTopics}><ArrowLeft size={18}/>{t('Semua tantangan','All challenges')}</button>;
  if(!question)return <div className="victory">
    <div className="won celebrate"><img src={`/${quest.icon}.webp`} alt=""/>{fresh?t('Lencana baru!','New badge!'):t('Kuis selesai!','Quiz complete!')}</div>
    <h2 tabIndex={-1} ref={heading}>{title}</h2><p>{t(`Kamu berhasil menjawab ${questions.length} pertanyaan dengan benar!`,`You solved all ${questions.length} questions!`)}</p>
    <button className="primary" onClick={showBadges}><Trophy/>{t('Lihat lencana','See badges')}</button>{back}</div>;
  const [prompt,a,b,c,correct,why]=question;
  const solved=answer===correct;
  return <div className="quiz" key={step}>
    <small>{title} · {step+1}/{questions.length}</small>
    <progress aria-label={t('Jawaban benar','Questions solved')} value={step+Number(solved)} max={questions.length}/>
    <h2 tabIndex={-1} ref={heading}>{t(...prompt)}</h2>
    {[a,b,c].map((option,i)=><button key={i} disabled={solved} aria-pressed={answer===i} className={answer===i?(solved?'right':'wrong'):''} onClick={async ()=>{
      choose(i);
      if(i===correct && last)setFresh(await onWin(topic));
    }}><b>{'ABC'[i]}</b>{t(...option)}{solved&&i===correct&&<Check/>}</button>)}
    <div aria-live="polite">{answer!==null&&<article key={answer}><h3>{solved?t('Benar!','Correct!'):t('Coba lagi!','Try again!')}</h3><p>{t(...why)}</p>
      {solved&&<button className="primary" disabled={last&&fresh===null} onClick={()=>{advance(step+1);choose(null)}}>{last?t('Lihat hasil','See result'):t('Pertanyaan berikutnya','Next question')}<ArrowRight size={18}/></button>}</article>}</div>
    {back}
  </div>
}
