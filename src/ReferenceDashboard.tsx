import { useState, type ReactNode } from 'react';
import { Activity, ArrowRight, Bot, CircleDollarSign, Compass, Play, Search, ShieldCheck, UsersRound, Wallet, Workflow, Link2, TrendingUp } from 'lucide-react';
import { CoreOrb } from './JarvisConsole';
import './reference.css';

export function ReferenceHeader({navigate, pages}: {navigate:(page:string)=>void; pages:string[]}) {
  const [query,setQuery]=useState('');
  const matches=pages.filter(p=>p.toLowerCase().includes(query.toLowerCase()));
  return <>
    <div className="ref-brand"><span><Activity size={24}/></span><div>AI Money Builder<small>Business command center</small></div></div>
    <div className="ref-search"><Search size={17}/><input aria-label="Search workspace" placeholder="Search workspace…" value={query} onChange={e=>setQuery(e.target.value)}/>
      {query && <div className="ref-results">{matches.length ? matches.map(p=><button key={p} onClick={()=>{navigate(p);setQuery('');}}>{p}<ArrowRight size={14}/></button>) : <p>No matching pages</p>}</div>}
    </div>
  </>;
}

export function ReferenceDashboard({budget,spend,revenue,balance,completed,steps,chart,strategy,sources,approvals,navigate,onStart,onReview}: {
  budget:number; spend:number; revenue:number; balance:number; completed:number; steps:number;
  chart:ReactNode; strategy:ReactNode; sources:{title:string;url:string}[]; approvals:number;
  navigate:(p:string)=>void; onStart:()=>void; onReview:()=>void;
}) {
  const [focus,setFocus]=useState('JARVIS');
  const usd=(n:number)=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  const usage=Math.min(100,Math.max(0,spend/budget*100));
  const progress=steps?Math.min(100,completed/steps*100):0;
  const focusCopy:Record<string,{title:string;body:string;action:string;page:string}> = {
    JARVIS:{title:'JARVIS command center',body:'Your personal business assistant is ready for voice commands and planning.',action:'Open JARVIS',page:'JARVIS assistant'},
    Business:{title:'AI business owner',body:'Research opportunities and build a strategy around your starting capital.',action:'Start AI Business',page:''},
    Staff:{title:'Autonomous AI staff',body:'Review specialist findings, schedule research and approve proposed plans.',action:'Open AI staff',page:'AI staff'}
  };
  const selected=focusCopy[focus];
  return <>
    <div className="ref-title"><div><div className="eyebrow">BUSINESS WORKSPACE</div><h1>Command dashboard</h1></div><span className="tag muted">Virtual workspace</span></div>
    <div className="ref-layout">
      <div className="ref-left">
        <section className="ref-capital">
          <div className="ref-card-label"><Wallet size={19}/> Available capital <span>Virtual</span></div>
          <strong>{usd(balance)}</strong><p>Starting allocation · {usd(budget)}</p>
          <svg className="ref-landscape" viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="refWave" x2="0" y2="1"><stop stopColor="#55cdb3" stopOpacity=".55"/><stop offset="1" stopColor="#173f4a" stopOpacity="0"/></linearGradient></defs>
            <path d="M0 78 Q55 32 105 59 T209 42 T305 47 T400 14 V110 H0Z" fill="url(#refWave)"/>
            <path d="M0 91 Q62 61 111 78 T220 61 T313 66 T400 35 V110 H0Z" fill="#163c50"/>
            <path d="M0 101 Q65 82 122 91 T229 76 T332 82 T400 61 V110 H0Z" fill="#102c40"/>
          </svg>
        </section>
        <section className="ref-gauge mint-gauge">
          <div className="ref-card-label"><TrendingUp size={19}/> Revenue <span>Virtual</span></div>
          <strong>{usd(revenue)}</strong><p>Recorded simulation earnings</p>
          <div className="ref-meter"><i style={{width:Math.min(100,revenue/Math.max(budget,1)*100)+'%'}}/></div>
          <small>{Math.round(revenue/Math.max(budget,1)*100)}% of starting capital</small>
        </section>
        <section className="ref-gauge amber-gauge">
          <div className="ref-card-label"><CircleDollarSign size={19}/> Budget usage</div>
          <div className="ref-gauge-body"><div className="ref-ring" style={{background:'conic-gradient(#f6ad61 '+usage+'%, #624632 0)'}}><div>{Math.round(usage)}%</div></div>
            <div><strong>{usd(spend)}</strong><p>Virtual spending</p></div></div>
          <button className="text-button" onClick={()=>navigate('Money tracker')}>Open ledger <ArrowRight size={14}/></button>
        </section>
      </div>
      <div className="ref-right">
        <section className="ref-command">
          <div className="ref-tabs">{Object.keys(focusCopy).map(f=><button className={focus===f?'chosen':''} key={f} onClick={()=>setFocus(f)}>{f}</button>)}</div>
          <div className="ref-command-core"><CoreOrb/></div>
          <div className="ref-command-copy"><div className="eyebrow"><i/> COMMAND CENTER</div><h2>{selected.title}</h2><p>{selected.body}</p>
            <button className="primary" onClick={()=>selected.page?navigate(selected.page):onStart()}>{focus==='Business' && <Play size={15}/>} {selected.action} <ArrowRight size={15}/></button>
          </div>
        </section>
        <div className="ref-controls">
          {[{name:'AI staff',desc:'Specialist team',icon:UsersRound,color:'staff'},{name:'Connections hub',desc:'Personal services',icon:Link2,color:'connect'},
            {name:'Execution plan',desc:Math.round(progress)+'% complete',icon:Workflow,color:'plan'},{name:'Opportunities',desc:'Research ideas',icon:Compass,color:'ideas'}].map(({name,desc,icon:Icon,color})=>
              <button className={'ref-control '+color} key={name} onClick={()=>navigate(name)}><span><Icon size={19}/></span><b>{name}</b><small>{desc}</small></button>)}
        </div>
      </div>
    </div>
    <div className="ref-details">
      <section className="panel growth"><div className="panel-head"><div><div className="eyebrow"><Activity size={14}/> PERFORMANCE</div><h2>Capital growth</h2></div><span className="tag muted">Simulation</span></div>
        {chart}<div className="chart-foot"><span><i/> Balance</span><b className="green">{usd(balance-budget)} net change</b></div></section>
      {strategy}
    </div>
    <div className="lower-grid"><section className="panel"><div className="eyebrow">RESEARCH</div><h2>Research sources</h2>
      {sources.length?sources.map((s,i)=><a className="source" key={i} href={s.url} target="_blank" rel="noreferrer">{s.title}<ArrowRight size={14}/></a>):<p>Start AI Business to collect current research sources.</p>}</section>
      <section className="panel"><div className="eyebrow"><ShieldCheck size={14}/> HUMAN CONTROL</div><h2>Approval queue</h2><p>{approvals} actions approved for review.</p>
        <button className="text-button" onClick={onReview}>Review an action <ArrowRight size={14}/></button></section></div>
  </>;
}

