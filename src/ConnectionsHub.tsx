import { useEffect, useState } from 'react';
import { api } from '@appdeploy/client';
import { Landmark, Mail, Calendar, Folder, Play, Linkedin, Camera, MessageCircle, Globe, Wallet, CreditCard, Coins, Star, ExternalLink, Search, Send, Link2, RefreshCw } from 'lucide-react';
import './hub.css';

type Provider = {id:string; name:string; group:string; url:string; icon:typeof Globe; color:string; detail:string; compose?:'mail'|'calendar'|'x'};
const providers: Provider[] = [
  {id:'binance',name:'Binance',group:'Finance',url:'https://www.binance.com/',icon:Coins,color:'gold',detail:'Exchange account · read-only when configured'},
  {id:'coinbase',name:'Coinbase',group:'Finance',url:'https://www.coinbase.com/',icon:Coins,color:'blue',detail:'Crypto account shortcut'},
  {id:'paypal',name:'PayPal',group:'Finance',url:'https://www.paypal.com/',icon:CreditCard,color:'blue',detail:'Payments account shortcut'},
  {id:'wise',name:'Wise',group:'Finance',url:'https://wise.com/',icon:Landmark,color:'mint',detail:'Money account shortcut'},
  {id:'stripe',name:'Stripe',group:'Finance',url:'https://dashboard.stripe.com/',icon:Wallet,color:'violet',detail:'Payments dashboard shortcut'},
  {id:'gmail',name:'Gmail',group:'Google',url:'https://mail.google.com/',icon:Mail,color:'red',detail:'Open inbox or prepare an email',compose:'mail'},
  {id:'calendar',name:'Google Calendar',group:'Google',url:'https://calendar.google.com/',icon:Calendar,color:'blue',detail:'Open calendar or prepare an event',compose:'calendar'},
  {id:'drive',name:'Google Drive',group:'Google',url:'https://drive.google.com/',icon:Folder,color:'gold',detail:'Open your files'},
  {id:'youtube',name:'YouTube',group:'Google',url:'https://www.youtube.com/',icon:Play,color:'red',detail:'Open YouTube'},
  {id:'linkedin',name:'LinkedIn',group:'Social',url:'https://www.linkedin.com/',icon:Linkedin,color:'blue',detail:'Open professional network'},
  {id:'instagram',name:'Instagram',group:'Social',url:'https://www.instagram.com/',icon:Camera,color:'violet',detail:'Open Instagram'},
  {id:'x',name:'X',group:'Social',url:'https://x.com/',icon:MessageCircle,color:'mint',detail:'Open X or prepare a post',compose:'x'},
  {id:'facebook',name:'Facebook',group:'Social',url:'https://www.facebook.com/',icon:Globe,color:'blue',detail:'Open Facebook'},
  {id:'discord',name:'Discord',group:'Social',url:'https://discord.com/app',icon:MessageCircle,color:'violet',detail:'Open Discord'},
  {id:'slack',name:'Slack',group:'Social',url:'https://app.slack.com/',icon:Link2,color:'mint',detail:'Open Slack'},
];
type Quote = {symbol:string; price:number};
export function ConnectionsHub({signedIn,onFinance}: {signedIn:boolean; onFinance:()=>void}) {
  const [favorites,setFavorites]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('hub-favorites')||'[]');}catch{return [];}});
  const [group,setGroup]=useState('All');
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [binance,setBinance]=useState(false);
  const [quotes,setQuotes]=useState<Quote[]>([]);
  const [quoteTime,setQuoteTime]=useState('');
  const [loading,setLoading]=useState(false);
  const [compose,setCompose]=useState<'mail'|'calendar'|'x'|null>(null);
  const [subject,setSubject]=useState('');
  const [body,setBody]=useState('');
  const [recipient,setRecipient]=useState('');
  const [date,setDate]=useState('');
  useEffect(()=>{
    if(signedIn) {
      void api.get('/api/hub').then(r=>{setFavorites(r.data.favorites);localStorage.setItem('hub-favorites',JSON.stringify(r.data.favorites));}).catch(()=>setNotice('Cloud shortcuts unavailable.'));
      void api.get('/api/connections').then(r=>setBinance(r.data.binance)).catch(()=>{});
    }
  },[signedIn]);
  async function favorite(id:string) {
    const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];
    setFavorites(next);localStorage.setItem('hub-favorites',JSON.stringify(next));
    if(signedIn) {
      try {await api.put('/api/hub',{favorites:next});}
      catch {setNotice('Shortcut saved locally. Cloud sync failed.');}
    }
  }
  async function loadQuotes() {
    setLoading(true);setNotice('');
    try {const r=await api.get('/api/market-quotes');setQuotes(r.data.quotes);setQuoteTime(r.data.checkedAt);}
    catch {setNotice('Market data is unavailable. Sign in and retry.');}
    finally {setLoading(false);}
  }
  function openComposer(type:'mail'|'calendar'|'x') {
    setCompose(type);setSubject('');setBody('');setRecipient('');setDate('');
  }
  function draftUrl() {
    if(compose==='mail') return 'https://mail.google.com/mail/?'+new URLSearchParams({view:'cm',fs:'1',to:recipient,su:subject,body}).toString();
    if(compose==='x') return 'https://twitter.com/intent/tweet?'+new URLSearchParams({text:body}).toString();
    const start=new Date(date);
    if(!date || !Number.isFinite(start.getTime())) return '';
    const format=(d:Date)=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:subject,details:body,dates:format(start)+'/'+format(new Date(start.getTime()+3600000))}).toString();
  }
  const visible=providers.filter(p=>(group==='All'||group==='Favorites'&&favorites.includes(p.id)||p.group===group) && (p.name+' '+p.group).toLowerCase().includes(query.toLowerCase()));
  return <>
    <div className="page-heading"><div><div className="eyebrow">PERSONAL WORKSPACE</div><h1>Connections hub</h1><p>Finance, Google and social services in one place.</p></div></div>
    {notice && <div className="notice">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    <section className="hub-banner"><div><span className="hero-badge"><Link2 size={14}/> SERVICE DIRECTORY</span><h2>Your connected workspace</h2>
      <p>Pin services for quick access, prepare drafts and view available account integrations.</p></div><div className="hub-art"><Link2 size={45}/></div></section>
    <div className="hub-toolbar"><div className="hub-tabs">{['All','Favorites','Finance','Google','Social'].map(g=><button className={group===g?'selected':''} key={g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
      <label className="hub-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a service"/></label></div>
    <div className="hub-grid">{visible.map(({id,name,group:category,icon:Icon,color,detail,url,compose:action})=><section className="hub-card" key={id}>
      <div className="hub-card-top"><span className={'hub-icon '+color}><Icon size={22}/></span><button className={'favorite '+(favorites.includes(id)?'pinned':'')} aria-label={'Favorite '+name} onClick={()=>void favorite(id)}><Star size={17} fill={favorites.includes(id)?'currentColor':'none'}/></button></div>
      <div className="eyebrow">{category}</div><h2>{name}</h2><p>{detail}</p>
      <div className="hub-actions"><a className="outline" href={url} target="_blank" rel="noreferrer">Open <ExternalLink size={14}/></a>
      {id==='binance' && binance && <button className="outline" onClick={onFinance}>Balances</button>}
      {action && <button className="outline" onClick={()=>openComposer(action)}><Send size={14}/> Draft</button>}</div>
      <small className="hub-status"><i/> {id==='binance'&&binance?'Account configured':'External shortcut'}</small>
    </section>)}</div>
    {!visible.length && <section className="panel"><p>No matching services. Try another category or pin a favorite.</p></section>}
    <section className="panel list-panel"><div className="panel-head"><div><div className="eyebrow">PUBLIC MARKET DATA</div><h2>Crypto price watch</h2></div>
      <button className="outline" disabled={loading} onClick={()=>void loadQuotes()}><RefreshCw size={15}/> {loading?'Loading':'Refresh prices'}</button></div>
      {quotes.length ? <><div className="quote-grid">{quotes.map(q=><div className="metric" key={q.symbol}><small>{q.symbol} / USD</small><strong>{q.price.toLocaleString('en-US',{style:'currency',currency:'USD'})}</strong></div>)}</div>
      <p>Coinbase spot prices · {new Date(quoteTime).toLocaleString()}</p></> : <p>Refresh to fetch public Coinbase spot prices. These are market quotes, not account balances.</p>}
    </section>
    <p className="hub-disclaimer">External shortcuts open the provider’s site. They do not grant AI access to private accounts. Drafts open for your review before sending or publishing.</p>
    {compose && <div className="overlay" onMouseDown={()=>setCompose(null)}><div className="dialog" role="dialog" aria-modal="true" onMouseDown={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>setCompose(null)}>×</button><div className="eyebrow">DRAFT FOR REVIEW</div>
      <h2>{compose==='mail'?'Email draft':compose==='calendar'?'Calendar event':'X post draft'}</h2>
      {compose==='mail' && <label>Recipient<input type="email" value={recipient} onChange={e=>setRecipient(e.target.value)}/></label>}
      {compose!=='x' && <label>Title / subject<input value={subject} onChange={e=>setSubject(e.target.value)}/></label>}
      {compose==='calendar' && <label>Start time (one hour event)<input type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/></label>}
      <label>{compose==='x'?'Post text':'Details'}<textarea value={body} maxLength={compose==='x'?280:5000} onChange={e=>setBody(e.target.value)}/></label>
      <p>Review and send from the provider. Nothing is published here.</p>
      {draftUrl() ? <a className="primary wide" href={draftUrl()} target="_blank" rel="noreferrer" onClick={()=>setCompose(null)}>Open draft <ExternalLink size={15}/></a> : <button className="primary wide" disabled>Choose a start time</button>}
    </div></div>}
  </>;
}

