import { useEffect, useState } from 'react';
import { api, auth } from '@appdeploy/client';
import { UsersRound, Search, Compass, CircleDollarSign, Workflow, Play, RefreshCw, ShieldCheck, Clock, Check, X, Sparkles, ExternalLink } from 'lucide-react';
import './staff.css';

type Task = {id:string; title:string; rationale:string; cost:number; risk:string; status:'pending'|'approved'|'declined'|'done'; outcome?:string};
type Cycle = {id:string; at:string; summary:string; roles:{name:string;finding:string}[]; tasks:Task[]; sources:{title:string;url:string}[]};
type Profile = {goal:string; budget:number; enabled:boolean; lastRun:number; cycles:Cycle[]};
const staff = [
  {name:'Market researcher', role:'Find demand signals and fresh opportunities.', icon:Search, color:'mint'},
  {name:'Strategy lead', role:'Compare ideas and choose practical experiments.', icon:Compass, color:'blue'},
  {name:'Finance analyst', role:'Evaluate virtual costs, returns and risks.', icon:CircleDollarSign, color:'gold'},
  {name:'Operations lead', role:'Turn decisions into actionable work plans.', icon:Workflow, color:'violet'}
];
export function StaffWorkspace({signedIn}: {signedIn:boolean}) {
  const [profile,setProfile]=useState<Profile|null>(null);
  const [goal,setGoal]=useState('Find a low-cost online business opportunity and improve it using results.');
  const [budget,setBudget]=useState('100');
  const [enabled,setEnabled]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [outcome,setOutcome]=useState('');
  const [editingTask,setEditingTask]=useState<string|null>(null);
  async function load() {
    try {
      const r=await api.get('/api/staff'); const p=r.data.profile as Profile|null;
      setProfile(p);
      if (p) {setGoal(p.goal);setBudget(String(p.budget));setEnabled(p.enabled);}
    } catch {setNotice('Staff workspace could not be loaded. Please retry.');}
  }
  useEffect(()=>{if(signedIn) void load();},[signedIn]);
  async function save() {
    if (!goal.trim() || !Number.isFinite(Number(budget)) || Number(budget)<1 || Number(budget)>1000000) {
      setNotice('Enter a goal and a virtual budget between $1 and $1,000,000.'); return false;
    }
    setBusy(true);setNotice('');
    try {
      const r=await api.put('/api/staff',{goal,budget:Number(budget),enabled});
      setProfile(r.data.profile);setNotice('Staff settings saved.');return true;
    } catch {setNotice('Could not save staff settings. Please retry.');return false;}
    finally {setBusy(false);}
  }
  async function run() {
    if (!profile || profile.goal!==goal || profile.budget!==Number(budget) || profile.enabled!==enabled) {
      const saved=await save(); if (!saved) return;
    }
    setBusy(true);setNotice('');
    try {const r=await api.post('/api/staff/run',{});setProfile(r.data.profile);setNotice('Staff cycle completed. Review the proposed tasks below.');}
    catch {setNotice('Cycle could not finish. Please retry after a minute.');}
    finally {setBusy(false);}
  }
  async function decide(id:string,status:'approved'|'declined'|'done') {
    if (status==='done' && !outcome.trim()) {setNotice('Describe the outcome first.');return;}
    setBusy(true);setNotice('');
    try {
      const r=await api.post('/api/staff/decision',{id,status,outcome:status==='done'?outcome:undefined});
      setProfile(r.data.profile);setEditingTask(null);setOutcome('');
      setNotice(status==='done'?'Outcome saved for the next cycle.':'Decision recorded. No external action was taken.');
    } catch {setNotice('Could not record the decision. Refresh and retry.');}
    finally {setBusy(false);}
  }
  if (!signedIn) return <>
    <div className="page-heading"><div><div className="eyebrow">AUTONOMOUS OPERATIONS</div><h1>AI staff</h1><p>Your specialist business team.</p></div></div>
    <section className="panel staff-signin"><UsersRound size={28}/><h2>Sign in to activate your team</h2><p>Staff profiles, reports and approvals are saved to your workspace.</p>
      <button className="primary" onClick={()=>void auth.signInWithRedirect().catch(()=>setNotice('Sign-in could not start. Please retry.'))}>Sign in</button>{notice && <p>{notice}</p>}</section>
  </>;
  const tasks=profile?.cycles.flatMap(c=>c.tasks) || [];
  const pending=tasks.filter(t=>t.status==='pending').length;
  return <>
    <div className="page-heading"><div><div className="eyebrow">AUTONOMOUS OPERATIONS</div><h1>AI staff command center</h1><p>Specialists research, evaluate and prepare your next business decisions.</p></div></div>
    {notice && <div className="notice">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    <section className="staff-banner"><div><span className="hero-badge"><Sparkles size={13}/> STAFF CONTROL</span><h2>Run your virtual team.</h2>
      <p>Research and planning can run on a daily schedule. Spending, publishing and customer contact remain under your control.</p></div>
      <button className="primary" disabled={busy} onClick={()=>void run()}><Play size={16}/> {busy?'Working…':'Run staff cycle'}</button></section>
    <div className="section-title"><h2>Specialist team</h2><span className="tag muted">4 roles</span></div>
    <div className="staff-cards">{staff.map(({name,role,icon:Icon,color},i)=><section className={'staff-card '+color} key={name}>
      <div className="staff-icon"><Icon size={22}/></div><span className="staff-number">0{i+1}</span>
      <h2>{name}</h2><p>{role}</p><small><i/> {busy?'Working':'Ready'}</small>
    </section>)}</div>
    <section className="panel list-panel staff-config"><div className="panel-head"><div><div className="eyebrow"><Clock size={14}/> AUTONOMY SETTINGS</div><h2>Team objectives</h2></div></div>
      <label>Business objective<textarea value={goal} maxLength={1000} onChange={e=>setGoal(e.target.value)}/></label>
      <label>Virtual budget (USD)<input type="number" min="1" max="1000000" value={budget} onChange={e=>setBudget(e.target.value)}/></label>
      <label className="check-row"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Enable daily autonomous research</label>
      <p>Scheduled cycles use AI credits and live search. Runs are best effort, with an hourly scheduler checking for teams due for a daily cycle.</p>
      <button className="outline" disabled={busy} onClick={()=>void save()}><Check size={16}/> Save settings</button>
    </section>
    <section className="panel list-panel"><div className="panel-head"><div><div className="eyebrow"><ShieldCheck size={14}/> HUMAN REVIEW</div><h2>Approval queue</h2></div><span className="tag">{pending} pending</span></div>
      {!tasks.length && <p>Run a staff cycle to generate proposals.</p>}
      {tasks.filter(t=>t.status!=='declined').map(t=><div className="staff-task" key={t.id}>
        <div className="panel-head"><b>{t.title}</b><span className="tag muted">{t.status}</span></div>
        <p>{t.rationale}</p><p>Virtual cost · ${t.cost.toFixed(2)} · Risk: {t.risk}</p>
        {t.status==='pending' && <div className="command-actions"><button className="primary" disabled={busy} onClick={()=>void decide(t.id,'approved')}><Check size={15}/> Approve plan</button>
          <button className="outline" disabled={busy} onClick={()=>void decide(t.id,'declined')}><X size={15}/> Decline</button></div>}
        {t.status==='approved' && (editingTask===t.id ? <div className="actual-form"><input placeholder="Describe the result" value={outcome} maxLength={1000} onChange={e=>setOutcome(e.target.value)}/>
          <button className="primary" disabled={busy} onClick={()=>void decide(t.id,'done')}>Save outcome</button></div> :
          <button className="outline" onClick={()=>setEditingTask(t.id)}>Record outcome</button>)}
        {t.outcome && <p>Outcome · {t.outcome}</p>}
      </div>)}
      <p>Approvals record plans only. No purchases, publishing, outreach or trades are executed.</p>
    </section>
    <section className="panel list-panel"><div className="panel-head"><div><div className="eyebrow"><RefreshCw size={14}/> ACTIVITY</div><h2>Research history</h2></div>
      <button className="outline" onClick={()=>void load()}>Refresh</button></div>
      {!profile?.cycles.length && <p>No completed cycles yet.</p>}
      {profile?.cycles.map(c=><details className="staff-report" key={c.id}><summary>{new Date(c.at).toLocaleString()} · Staff report</summary>
        <p>{c.summary}</p>{c.roles.map((r,i)=><div className="staff-task" key={i}><b>{r.name}</b><p>{r.finding}</p></div>)}
        {c.sources.map((s,i)=><a className="source" key={i} href={s.url} target="_blank" rel="noreferrer">{s.title}<ExternalLink size={13}/></a>)}
      </details>)}
    </section>
  </>;
}

