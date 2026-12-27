import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Send, MonitorDown, Sparkles, Globe, Mail, Calendar, ExternalLink, Activity } from 'lucide-react';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{outcome: string}> };
let installEvent: InstallEvent | null = null;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installEvent = event as InstallEvent;
});
export async function installApp() {
  if (installEvent) {
    const event = installEvent;
    installEvent = null;
    await event.prompt();
    await event.userChoice;
  } else {
    window.alert('To install AI Money Builder, use the install icon in your browser address bar or the browser menu and choose Install app. On iPhone, use Share → Add to Home Screen.');
  }
}

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: {results: { [index: number]: { [index: number]: {transcript: string} }; length: number }}) => void) | null;
  onerror: ((event: {error: string}) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

export function CoreOrb({ active = false }: {active?: boolean}) {
  return <div className={'core-orb' + (active ? ' core-active' : '')} aria-hidden="true">
    <svg viewBox="0 0 300 300">
      <defs>
        <radialGradient id="coreGlow"><stop stopColor="#4fffd0" stopOpacity=".48"/><stop offset=".48" stopColor="#00b99c" stopOpacity=".14"/><stop offset="1" stopColor="#00b99c" stopOpacity="0"/></radialGradient>
        <radialGradient id="coreBody" cx=".38" cy=".32"><stop stopColor="#74ffe0"/><stop offset=".18" stopColor="#14c9ad"/><stop offset=".55" stopColor="#086a63"/><stop offset="1" stopColor="#052d35"/></radialGradient>
        <linearGradient id="coreRing" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#79ffe3"/><stop offset=".5" stopColor="#1a987f"/><stop offset="1" stopColor="#1c5158"/></linearGradient>
        <clipPath id="coreClip"><circle cx="150" cy="150" r="72"/></clipPath>
      </defs>
      <circle cx="150" cy="150" r="148" fill="url(#coreGlow)"/>
      <g fill="none" stroke="url(#coreRing)">
        <circle cx="150" cy="150" r="126" opacity=".45" strokeDasharray="2 5"/>
        <circle cx="150" cy="150" r="112" opacity=".7"/>
        <circle cx="150" cy="150" r="101" opacity=".55" strokeDasharray="22 7 3 7"/>
        <circle cx="150" cy="150" r="89" opacity=".8"/>
        {Array.from({length: 72}, (_,i) => <line key={i} x1="150" x2="150" y1="33" y2={i%3===0?40:37} transform={'rotate('+i*5+' 150 150)'} opacity={i%3===0?'.95':'.4'}/>)}
        <path d="M45 111 A112 112 0 0 1 116 44 M255 189 A112 112 0 0 1 184 256" strokeWidth="3" strokeLinecap="round"/>
      </g>
      <circle cx="150" cy="150" r="72" fill="url(#coreBody)" stroke="#54eec6"/>
      <g clipPath="url(#coreClip)" fill="none" stroke="#6affdb" strokeWidth=".8" opacity=".55" transform="rotate(-22 150 150)">
        {Array.from({length: 11}, (_,i)=><ellipse key={i} cx="150" cy="150" rx={8+i*6.3} ry="72"/>)}
        {Array.from({length: 9}, (_,i)=><ellipse key={i} cx="150" cy={94+i*14} rx={Math.sqrt(72*72-Math.pow(56-i*14,2))} ry={7+i%3*2}/>)}
      </g>
      <ellipse cx="150" cy="150" rx="94" ry="24" transform="rotate(-32 150 150)" fill="none" stroke="#6dfdd5" opacity=".8"/>
      <circle cx="230" cy="100" r="3.5" fill="#9effdf"/>
      <circle cx="54" cy="180" r="3" fill="#44d6ae"/>
    </svg>
  </div>;
}

export function JarvisConsole({chat, busy, onAsk, onNavigate, onStart, initialText}: {
  chat: {role: string; text: string}[]; busy: boolean; initialText: string;
  onAsk: (text: string) => void; onNavigate: (page: string) => void; onStart: () => void;
}) {
  const [input, setInput] = useState(initialText);
  const [listening, setListening] = useState(false);
  const [voice, setVoice] = useState(false);
  const [hint, setHint] = useState('');
  const [pendingLink, setPendingLink] = useState<{name: string; url: string} | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const lastSpoken = useRef(chat.length);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  useEffect(() => {
    if (chat.length > lastSpoken.current && chat[chat.length-1]?.role === 'JARVIS' && voiceRef.current && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(chat[chat.length-1].text));
    }
    lastSpoken.current = chat.length;
  }, [chat]);
  useEffect(() => () => { recognition.current?.abort(); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  function dispatch(raw: string) {
    const q = raw.trim();
    if (!q) return;
    const command = q.toLowerCase().replace(/[.!?]+$/,'');
    const pages: Record<string,string> = {'open overview':'Overview','open opportunities':'Opportunities','open money tracker':'Money tracker','open execution plan':'Execution plan'};
    if (pages[command]) { onNavigate(pages[command]); return; }
    const apps: Record<string, {name: string; url: string}> = {
      'open email': {name: 'Email', url: 'mailto:'},
      'open calendar': {name: 'Calendar', url: 'https://calendar.google.com'},
      'open web': {name: 'Web browser', url: 'https://www.google.com'}
    };
    if (apps[command]) { setPendingLink(apps[command]); setInput(''); return; }
    if (command === 'start ai business') { onStart(); return; }
    setInput(''); onAsk(q);
  }
  function listen() {
    if (listening) { recognition.current?.stop(); setListening(false); return; }
    const Speech = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
    if (!Speech) { setHint('Voice input is unavailable in this browser. Try a supported desktop browser or type your request.'); return; }
    const rec = new Speech();
    recognition.current = rec; rec.lang = 'en-US'; rec.continuous = false; rec.interimResults = false;
    rec.onresult = event => { setListening(false); dispatch(event.results[0][0].transcript); };
    rec.onerror = event => { setHint('Microphone unavailable: '+event.error+'. Check browser microphone permission or type a request.'); setListening(false); };
    rec.onend = () => setListening(false);
    try { setHint(''); rec.start(); setListening(true); } catch { setHint('Could not start the microphone.'); setListening(false); }
  }
  return <>
    <div className="page-heading"><div><div className="eyebrow">PERSONAL OPERATIONS</div><h1>JARVIS command center</h1><p>Your business copilot and voice workspace.</p></div>
      <button className="outline" onClick={()=>void installApp()}><MonitorDown size={17}/> Install app</button></div>
    <section className="command-surface">
      <div className="command-visual"><CoreOrb active={listening || busy}/><div className="core-caption"><i/> {listening?'Listening':busy?'Thinking':'Core ready'}</div></div>
      <div className="command-copy"><div className="eyebrow"><Activity size={14}/> JARVIS / VOICE INTERFACE</div>
        <h2>{listening?'Listening to you…':'At your command.'}</h2>
        <p>Discuss your strategy, review results, or navigate your workspace with voice commands.</p>
        <div className="command-actions">
          <button className="primary" disabled={busy} onClick={listen}>{listening?<MicOff size={17}/>:<Mic size={17}/>} {listening?'Stop listening':'Activate microphone'}</button>
          <button className="outline" onClick={()=>{setVoice(!voice); if (voice && 'speechSynthesis' in window) window.speechSynthesis.cancel();}}>{voice?<Volume2 size={17}/>:<VolumeX size={17}/>} Voice replies {voice?'on':'off'}</button>
        </div>
        {hint && <p className="voice-hint" role="status">{hint}</p>}
        {pendingLink && <div className="pending-link"><p>Open {pendingLink.name}?</p>
          <a className="primary" href={pendingLink.url} target="_blank" rel="noreferrer" onClick={()=>setPendingLink(null)}>Confirm open</a>
          <button className="outline" onClick={()=>setPendingLink(null)}>Cancel</button></div>}
      </div>
    </section>
    <div className="command-grid">
      <section className="panel"><div className="eyebrow"><Sparkles size={14}/> CONVERSATION</div><h2>Command log</h2>
        <div className="chat command-log">{chat.length?chat.map((c,i)=><div className={'bubble '+(c.role==='You'?'mine':'')} key={i}><b>{c.role}</b><p>{c.text}</p></div>):<p>Ask JARVIS to review your strategy or suggest the next experiment.</p>}</div>
        <form className="chat-form" onSubmit={e=>{e.preventDefault(); dispatch(input);}}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Enter a command…" aria-label="JARVIS command"/><button className="primary" disabled={busy || !input.trim()}><Send size={16}/> Send</button></form>
      </section>
      <section className="panel"><div className="eyebrow">WORKSPACE ACTIONS</div><h2>Quick commands</h2>
        {['Open money tracker','Open opportunities','Open execution plan','Start AI Business'].map(c=><button className="command-row" key={c} onClick={()=>dispatch(c)}>{c}<span>↗</span></button>)}
        <div className="eyebrow launch-label">APP LINKS</div>
        <div className="launches">{[{name:'Web',url:'https://www.google.com',icon:Globe},{name:'Email',url:'mailto:',icon:Mail},{name:'Calendar',url:'https://calendar.google.com',icon:Calendar}].map(({name,url,icon:Icon})=><a key={name} href={url} target="_blank" rel="noreferrer"><Icon size={15}/>{name}<ExternalLink size={12}/></a>)}</div>
        <p className="device-note">App links use your device’s available handlers. JARVIS cannot remotely control your PC or phone.</p>
      </section>
    </div>
  </>;
}

