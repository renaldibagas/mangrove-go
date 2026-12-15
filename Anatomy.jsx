import React, {useState} from 'react';
import {ArrowRight} from 'lucide-react';

const roots = {
  stilt:['Akar tunjang','Stilt roots','Akar melengkung dari batang ke lumpur. Seperti kaki yang terbuka lebar, akar ini menopang tanaman saat air bergerak.','Roots arch from the stem into mud. Like widely spread legs, they steady the plant in moving water.'],
  knee:['Akar lutut','Knee roots','Akar menekuk keluar dari tanah lalu masuk lagi. Saat surut, bagian yang terlihat membantu pertukaran gas.','Roots bend out of the soil and back in. The exposed arches exchange gases at low tide.'],
  pencil:['Akar napas','Breathing roots','Dari akar mendatar muncul deretan akar seperti pensil. Saat surut, udara masuk melalui pori-pori kecil.','Pencil-like roots rise from horizontal roots. At low tide air enters through tiny pores.'],
  cone:['Akar napas','Breathing roots','Kerucut akar menjulang dari lumpur. Bagian di atas air membantu menyalurkan oksigen ke akar yang terendam.','Cone-shaped roots rise above the mud and carry oxygen to the submerged roots.'],
  board:['Akar papan','Buttress roots','Akar melebar seperti papan di pangkal batang. Bentuk ini membantu pohon tetap tegak.','Wide flanges at the base of the trunk brace the tree like boards.'],
  surface:['Akar permukaan','Surface roots','Akar menjalar dekat permukaan tanah dan mengikat butiran lumpur.','Roots spread near the surface and bind particles of mud together.'],
  tap:['Akar tunggang','Taproot','Akar utama tumbuh ke bawah. Cabang kecilnya menyerap air dan mineral dari tanah.','A main root grows downwards. Smaller side roots absorb water and minerals.'],
  fibrous:['Akar serabut','Fibrous roots','Banyak akar tipis menyebar dari batang, menahan tanah dan menyerap air.','Many thin roots spread from the stem, holding soil and taking up water.'],
  node:['Akar pada ruas','Nodal roots','Akar baru tumbuh di buku batang yang menyentuh tanah. Setiap kelompok akar ikut menahan pasir.','New roots grow at stem joints touching the ground. Each group helps hold sand in place.']
};
const stems={
  palm:['Batang bawah tanah','Underground stem','Batang menjalar mendatar di dalam lumpur. Pelepah baru tumbuh ke atas dari batang ini.','The stem creeps sideways through the mud. New fronds rise from it.'],
  vine:['Batang pemanjat','Climbing stem','Batang berkayu membelit penopang agar daun mendapat lebih banyak cahaya.','The woody stem winds around a support to bring leaves into the light.'],
  creeper:['Batang menjalar','Creeping stem','Batang merayap di pasir dan bercabang membentuk hamparan yang rapat.','Stems trail over sand and branch into a dense mat.'],
  herb:['Batang','Stem','Batang muda berwarna hijau. Cabang yang tumbuh rapat membentuk rumpun rendah.','Young stems are green. Closely spaced branches form a low clump.'],
  shrub:['Batang','Stems','Batang berkayu bercabang dekat tanah sehingga daun bisa menyebar ke banyak arah.','Woody stems branch close to the ground, spreading leaves in many directions.'],
  tree:['Batang','Trunk','Di balik kulit batang, pembuluh kecil membawa air dan mineral dari akar menuju daun.','Beneath the bark, tiny tubes carry water and minerals from the roots up to the leaves.']
};
export function parts(p,t){
  const seedling=['prop','short','long'].includes(p.fruit);
  return [roots[p.root],stems[p.form]||stems.tree,
    ['Daun','Leaves',...p.details[0]],['Bunga','Flowers',...p.details[1]],
    [...(seedling?['Propagul','Propagule']:['Buah','Fruit']),...p.details[2]]
  ].map(([a,b,c,d])=>[t(a,b),t(c,d)]);
}

const series=(length,fn)=>Array.from({length},(_,i)=><g key={i}>{fn(i)}</g>);
const blades={
  heart:'M0 0C-25 20 -43 -11 -20 -32Q-7 -43 0 -57Q7 -43 20 -32C43 -11 25 20 0 0',
  notch:'M0 0C-30 -27 -23 -68 -5 -58L0 -52L5 -58C23 -68 30 -27 0 0',
  spine:'M0 0Q-4 -10 -20 -7Q-10 -19 -25 -25Q-9 -27 -20 -46Q-7 -38 0 -64Q7 -38 20 -46Q9 -27 25 -25Q10 -19 20 -7Q4 -10 0 0',
  thick:'M0 0C-14 -9 -16 -57 0 -57S14 -9 0 0',
  round:'M0 0C-33 -8 -34 -55 0 -55S33 -8 0 0',
  point:'M0 0Q-28 -25 0 -67Q28 -25 0 0',
};
function Leaf({kind,detail=false}){
  if(['frond','compound','needle'].includes(kind)){
    const count=kind==='compound'?2:9;
    return <g stroke="#406533" strokeWidth="1.2" fill="url(#green)"><path d="M0 5V-65" strokeWidth="3"/>
      {series(count,i=>[-1,1].map(side=><path key={side} transform={`translate(0 ${-i*48/count}) scale(${side} 1)`} d={kind==='compound'?'M0 0Q34 3 25 -26Q9 -26 0 0':kind==='needle'?'M0 0L18 -30L2 -1':'M0 0Q23 -6 27 -21Q5 -13 0 0'}/>))}</g>
  }
  return <g strokeLinejoin="round"><path d={blades[kind]||'M0 0C-31 -25 -23 -60 0 -60S31 -25 0 0'} fill={kind==='red'?'url(#rust)':'url(#green)'} stroke="#335436" strokeWidth="1.3"/>
    <path d="M0 6V-53" stroke="#e3da85" strokeWidth="1.8"/>
    {detail&&<g fill="none" stroke="#e9eea1" strokeWidth="1" opacity=".78">
      {kind==='triple'||kind==='heart'?<path d="M0 0Q-30 -23 0 -50Q30 -23 0 0M0 0L-20 -12M0 0L20 -12"/>:series(kind==='veins'?13:5,i=>{
        const y=-7-i*(kind==='veins'?3:9),w=kind==='point'||kind==='thick'?9:15;
        return <path d={`M-${w} ${y-8}Q-8 ${y} 0 ${y}Q8 ${y} ${w} ${y-8}`}/>})}
      {kind==='dotted'&&series(18,i=><circle cx={i*7%23-11} cy={-12-i*13%34} r="1" fill="#263422" stroke="none"/>)}</g>}
  </g>
}
function Bloom({kind}){
  if(kind==='ruby'||kind==='brush')return <g><path d="M-23 11L0 22L23 11L0 31Z" fill="#599144"/>{series(29,i=><g transform={`translate(0 19) rotate(${i*5-70})`}><path d={`M0 0Q-4 -18 0 ${-43+i%4*3}`} fill="none" stroke={kind==='ruby'?'#cb4357':'#faf7d3'} strokeWidth="2.3"/><circle cy={-43+i%4*3} r="1.8" fill="#fcb242"/></g>)}</g>;
  if(kind==='palm'||kind==='spike')return <g>{series(3,j=><g transform={`translate(0 27) rotate(${j*32-32})`}><path d="M0 0V-54" stroke="#668333" strokeWidth="3"/>{series(9,i=><ellipse cx={i%2?3:-3} cy={-13-i*5} rx="4" ry="5" fill={i%2?'#eebb46':'#d98831'}/>)}</g>)}{kind==='palm'&&<circle cy="-10" r="16" fill="url(#rust)"/>}</g>;
  const color={gold:'#ffbe29',violet:'#9992ec',magenta:'#ec81c1',scarlet:'#ea4f36',amber:'#f99a27',hibiscus:'#ffd34c',lime:'#cbdd64',trio:'#eef6bf'}[kind]||'#fffdef';
  const star=['scarlet','amber'].includes(kind),n=kind==='pair'?2:kind==='trio'?3:star||kind==='hibiscus'?1:5;
  return <g>{series(n,i=><g transform={`translate(${n===1?0:n===2?i*34-17:Math.sin(i*6.28/n)*20} ${n<3?0:-Math.cos(i*6.28/n)*19}) rotate(${i*23}) scale(${n===1?1:n===2?.5:.43})`}>
    {series(star?10:kind==='pair'||kind==='trio'?4:5,j=><path transform={`rotate(${j*(star?36:kind==='pair'||kind==='trio'?90:72)})`} d={star?'M0 5Q-12 -6 0 -34Q12 -6 0 5':'M0 5C-37 -24 -5 -45 13 -26Q23 -15 0 5'} fill={color} stroke="#94602f" strokeWidth="1.6"/>)}
    <circle r="10" fill={['pink','hibiscus'].includes(kind)?'#ad3543':'#ec9b22'}/>{series(7,j=><circle transform={`rotate(${j*51})`} cy="-7" r="2.5" fill="#ffe17b"/>)}</g>)}</g>
}
function Fruit({kind}){
  const shapes={horn:'M0 -23Q-10 14 29 30Q-24 25 -10 -22Z',chilli:'M0 -21Q23 -12 -10 30Q-21 -20 0 -21',pod:'M0 -22C-42 6 -5 32 20 20Q24 -6 0 -22',heart:'M0 -13C32 -38 40 7 0 26C-40 7 -32 -38 0 -13',prop:'M-5 -27Q-11 10 -4 34Q6 42 5 -26Z',long:'M-4 -30Q-4 10 5 36Q12 34 4 -30Z',short:'M-8 -19Q-13 7 -3 25Q9 31 9 -19Z'};
  const brown=['cluster','cone','wood'].includes(kind);
  return <g stroke="#62512c" strokeWidth="1.5"><path d="M-8 -33Q0 -30 0 -16" strokeWidth="4" fill="none"/>
    <g fill={brown||kind==='red'?'url(#rust)':'url(#green)'}>
    {shapes[kind]?<path d={shapes[kind]}/>:kind==='lobed'?series(3,i=><ellipse cx={i*13-13} rx="12" ry="17"/>):<ellipse rx={kind==='apple'?29:kind==='oval'||kind==='cone'?16:24} ry={kind==='apple'||kind==='fuzzy'?18:25}/>}
    {['cluster','cone'].includes(kind)&&series(18,i=><path transform={`translate(${(i%3-1)*(kind==='cone'?9:14)} ${-20+Math.floor(i/3)*8})`} d="M0 -7L7 0L0 8L-7 0Z"/>)}
    </g>{['prop','long','short'].includes(kind)&&<path fill="#ac713c" d="M-10 -28Q0 -38 10 -28L7 -16H-7Z"/>}
    {kind==='apple'&&<path d="M-33 -21L-12 -16L-8 -24L0 -16L17 -24L12 -15L32 -19L2 -6Z" fill="#87ac46"/>}
    {kind==='fuzzy'&&series(32,i=><path transform={`rotate(${i*11.25})`} d="M0 -20L0 -24" stroke="#b7a27c"/>)}</g>
}

function RootSystem({kind}){
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {kind==='stilt'?series(7,i=>{
      const x=35+i*31, y=235+i%3*7;
      const d=`M130 ${151+i%4*11}Q${x} 183 ${x} ${y}l${i%2?7:-9} 18`;
      return <><path d={d} stroke="#563829" strokeWidth="10"/><path d={d} stroke="url(#wood)" strokeWidth="6"/><path d={`M${x} ${y-12}q-14 10 -14 28m16 -23q14 10 15 24`} stroke="#815634" strokeWidth="4"/></>;
    }):kind==='board'?<path fill="url(#wood)" stroke="#693d26" d="M114 145Q109 209 42 237L119 226L119 264L142 228L224 247Q158 203 145 151Z"/>:
    <><path d={kind==='tap'?'M129 216L132 278':'M31 245Q86 250 127 225Q172 248 230 244'} stroke="#845534" strokeWidth="10"/>
    {series(13,i=>{
      const x=35+16*i,y=196+(i*17)%29;
      return <g stroke="#855631" strokeWidth="3">
        <path d={`M${kind==='tap'?130:x} ${kind==='tap'?223+i*3:245-Math.max(0,19-Math.abs(x-130)*.24)}Q${x+10} 255 ${x-6} ${271+i%4*5}m7 -17l12 10`}/>
        {['pencil','cone'].includes(kind)&&Math.abs(x-130)>18&&<path fill="url(#wood)" d={`M${x} 243l${kind==='cone'?-6:-2} 0L${x} ${kind==='cone'?y-12:y}L${x+3} 243Z`}/>}
        {kind==='knee'&&i%2===0&&i!==6&&<path strokeWidth="7" d={`M${x-9} 244Q${x-4} ${y-9} ${x+10} 242`}/>}
      </g>})}</>}
  </g>
}

function Plant({p,part,set}){
  const palm=p.form==='palm', low=p.form==='creeper',vine=p.form==='vine',pine=p.form==='pine', bush=['shrub','herb'].includes(p.form);
  const stem=palm?'M64 238Q127 249 190 233':low?'M25 226Q63 204 118 224T235 221':vine?'M130 224C222 180 48 168 143 118S90 69 145 31':bush?'M130 223Q106 158 57 119M130 215L129 93M130 211Q146 156 208 126':'M130 224Q122 138 135 61';
  const nodes=low?[[37,222],[71,218],[114,224],[155,230],[198,228],[224,221]]:vine?[[143,49],[110,84],[148,116],[101,151],[155,181]]:pine?[[69,159],[182,148],[87,115],[165,97],[131,63]]:[[56,115],[84,76],[131,50],[174,75],[204,113],[117,116],[159,111]];
  const cluster=nodes.map(([x,y])=>[x,y+(bush?47:0)]);
  const spots=[[59,248],palm?[142,236]:low?[121,219]:[131,169],[329,51],[329,147],[329,243]];
  const group=(i,children)=><g onClick={()=>set(i)} className={i===part?'selected':''}>{children}</g>;
  return <div className="diagram">
    <svg viewBox="0 0 390 295" aria-hidden="true">
      <defs>{[['green','#bece50','#398750','#155649'],['wood','#ce9656','#996336','#60402f'],['rust','#f7ae54','#bc5431','#7e3a2b'],['sky','#9adcd9','#d8f1de','#fff5cb']].map(([id,a,b,c])=><linearGradient key={id} id={id} x2={id==='sky'?'0%':'85%'} y2="100%"><stop stopColor={a}/><stop offset="55%" stopColor={b}/><stop offset="100%" stopColor={c}/></linearGradient>)}</defs>
      <path fill="url(#sky)" d="M0 0H390V295H0Z"/><circle cx="52" cy="48" r="27" fill="#fff3ac"/>
      <path fill="#fffce5" opacity=".8" d="M-10 67Q0 45 20 54Q38 31 61 61Q83 56 90 67ZM170 47Q193 25 207 34Q222 4 248 29Q270 27 281 47Z"/>
      <path fill="#84baa0" d="M0 186Q25 160 45 181Q97 162 127 183Q197 145 231 180Q274 160 390 178V230H0Z"/>
      <path fill={p.root==='tap'||low?'#e9c681':'#54b8ae'} d="M0 192H390V295H0Z"/>
      {series(12,i=><path stroke="#f5f7cb" strokeWidth="2" strokeLinecap="round" d={`M${(i*73)%238} ${197+i*7}h${8+i%4*6}`}/>)}
      <path d="M5 235Q95 207 251 230L239 276Q110 310 16 272Z" fill="#976544"/><ellipse cx="128" cy="232" rx="123" ry="15" fill="#d6ab6d"/>
      {series(25,i=><ellipse fill="#6d4938" opacity=".5" cx={24+(i*47)%208} cy={248+i*13%28} rx={i%4+1} ry="1.5"/>)}
      {vine&&<path stroke="#94785a" strokeWidth="20" d="M130 226V29"/>}
      {group(1,<g strokeLinecap="round" fill="none"><path d={stem} stroke={p.form==='herb'?'#598442':low?'#b05e45':'url(#wood)'} strokeWidth={palm||pine||p.form==='tree'?22:9}/>
        {!palm&&!low&&!vine&&cluster.map(([x,y],i)=><path key={i} d={`M129 ${bush?201:166}Q${x} ${y+50} ${x} ${y}`} stroke={bush?'#7a793a':'#895333'} strokeWidth={bush?6:11}/>)}
        {part===1&&<path className="flow" d={stem}/>}</g>)}
      {group(0,<><RootSystem kind={p.root}/>{part===0&&<path className="flow" d="M47 267Q87 251 128 232M218 267Q177 251 132 232"/>}</>)}
      {group(2,palm?series(9,i=><g transform={`translate(130 230) rotate(${i*16-64}) scale(1.12 ${3-Math.abs(i-4)*.29})`}><Leaf kind="frond"/></g>):cluster.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) scale(${low?.56:vine?.53:pine?.66:.77})`}>
        {series(low||vine?3:8,j=><g transform={`rotate(${low||vine?j*60-60:j*40-145}) scale(${.72+((i+j)*3%5)*.075})`}><Leaf kind={p.leaf==='red'&&i!==0?'oval':p.leaf}/></g>)}
      </g>))}
      {group(3,<g transform={`translate(${vine?107:78} ${low?181:palm?151:bush?122:87}) scale(.54)`}><Bloom kind={p.flower}/></g>)}
      {group(4,<g transform={`translate(${vine?134:178} ${low?206:palm?182:bush?167:131}) scale(${palm?.85:.63})`}><Fruit kind={p.fruit}/></g>)}
      {series(3,i=><g transform={`translate(329 ${51+i*96})`}>{group(i+2,<><circle r="43" fill={i===1?'#72ada1':'#fffbed'} stroke={part===i+2?'#e69a23':'#fff'} strokeWidth="4"/>
        <g className={part===i+2?'specimen':''}>{i===0?<g transform="translate(0 28) scale(.95)"><Leaf kind={p.leaf} detail/></g>:i===1?<Bloom kind={p.flower}/>:<Fruit kind={p.fruit}/>}</g></>)}</g>)}
    </svg>
    {spots.map(([x,y],i)=><button key={i} aria-label={p.labels[i][0]} style={{left:`${(i>1?x-38:x)/3.9}%`,top:`${y/2.95}%`}} aria-pressed={part===i} onClick={()=>set(i)}><span>{i+1}</span></button>)}
  </div>
}

export default function Anatomy({t,p}){
  const [part,set]=useState(0), labels=parts(p,t);
  return <><small>{t('Anatomi tanaman','Plant anatomy')} · <i>{p.sci}</i></small><h2>{p.name}</h2>
    <p>{t('Ketuk bagian tanaman atau gambar detailnya.','Tap a plant part or its close-up.')}</p>
    <Plant p={{...p,labels}} part={part} set={set}/>
    <div className="chips parts">{labels.map(([name],i)=><button key={i} aria-pressed={part===i} onClick={()=>set(i)}>{i+1}. {name}</button>)}</div>
    <article key={part} aria-live="polite"><h3>{labels[part][0]}</h3><p>{labels[part][1]}</p><button className="link" onClick={()=>set((part+1)%5)}>{t('Bagian berikutnya','Next part')} <ArrowRight size={17}/></button></article></>
}
