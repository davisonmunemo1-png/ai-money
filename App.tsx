import { useEffect, useState } from 'react';
import { api, auth } from '@appdeploy/client';
import {
  LayoutDashboard,
  Compass,
  Wallet,
  ListChecks,
  Bot,
  Settings,
  Plus,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Activity,
  CircleDollarSign,
  TrendingUp,
  Layers3,
  Menu,
  X,
  Play,
  Check,
  ExternalLink,
  RefreshCw,
  Globe,
  CircleAlert,
} from 'lucide-react';
import './index.css';
import { ReferenceDashboard, ReferenceHeader } from './ReferenceDashboard';
import { ConnectionsHub } from './ConnectionsHub';
import { Link2 } from 'lucide-react';
import { StaffWorkspace } from './StaffWorkspace';
import { UsersRound } from 'lucide-react';
import { IntegrationCenter } from './IntegrationCenter';
import { CoreOrb, JarvisConsole, installApp } from './JarvisConsole';

type Idea = {
  name: string;
  category: string;
  why: string;
  cost: number;
  revenue: number;
  risk: string;
  steps: string[];
};
type Source = { title: string; url: string };
type Run = {
  budget: number;
  selected: Idea;
  alternatives: Idea[];
  sources: Source[];
  date: string;
  live: boolean;
};
type Entry = { kind: 'spend' | 'revenue'; amount: number; label: string };
type State = {
  run: Run;
  entries: Entry[];
  completed: number[];
  approvals: string[];
};
const sample: Idea = {
  name: 'Digital Template Studio',
  category: 'Digital products',
  why: 'Create reusable productivity templates for a specific audience. Low upfront costs and repeatable delivery make this a practical starting experiment.',
  cost: 15,
  revenue: 120,
  risk: 'Demand is unproven. Validate interest before spending.',
  steps: [
    'Research a niche and identify a recurring problem',
    'Create a useful first template',
    'Review the listing and approve publication',
    'Measure interest and improve the offer',
  ],
};
const initial: State = {
  run: {
    budget: 100,
    selected: sample,
    alternatives: [],
    sources: [],
    date: '',
    live: false,
  },
  entries: [],
  completed: [],
  approvals: [],
};
const nav = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Opportunities', icon: Compass },
  { name: 'Money tracker', icon: Wallet },
  { name: 'Financial accounts', icon: CircleDollarSign },
  { name: 'Connections hub', icon: Link2 },
  { name: 'Execution plan', icon: ListChecks },
  { name: 'JARVIS assistant', icon: Bot },
  { name: 'AI staff', icon: UsersRound },
];
const money = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(n);
function Chart({ budget, entries }: { budget: number; entries: Entry[] }) {
  const values = [budget];
  entries.forEach(e =>
    values.push(
      values[values.length - 1] + (e.kind === 'revenue' ? e.amount : -e.amount)
    )
  );
  const max = Math.max(budget * 1.25, ...values, 1);
  const min = Math.min(0, ...values);
  const pts = values.map((v, i) => [
    48 + (i / Math.max(values.length - 1, 1)) * 520,
    160 - ((v - min) / (max - min)) * 132,
  ]);
  const line = pts.map(p => p.join(',')).join(' ');
  const area = pts.length > 1 ? '48,160 ' + line + ' 568,160' : '';
  return (
    <div className="chart">
      <svg
        viewBox="0 0 600 190"
        role="img"
        aria-label="Virtual balance history"
      >
        <defs>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#20d99a" stopOpacity=".28" />
            <stop offset="1" stopColor="#20d99a" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map(i => (
          <g key={i}>
            <line
              x1="48"
              x2="568"
              y1={28 + i * 44}
              y2={28 + i * 44}
              stroke="#263847"
              strokeDasharray="4 5"
            />
            <text
              x="40"
              y={32 + i * 44}
              textAnchor="end"
              fill="#8295a7"
              fontSize="10"
            >
              ${Math.round(max - ((max - min) * i) / 3)}
            </text>
          </g>
        ))}
        {area && <polygon points={area} fill="url(#area)" />}
        {pts.length > 1 ? (
          <polyline
            points={line}
            stroke="#36dda1"            strokeWidth="2.5"
            fill="none"
            strokeLinejoin="round"
          />
        ) : (
          <line
            x1="48"
            x2="568"
            y1={pts[0][1]}
            y2={pts[0][1]}
            stroke="#36dda1"
            strokeWidth="2.5"
          />
        )}
        <circle
          cx={pts.length > 1 ? pts[pts.length - 1][0] : 568}
          cy={pts[pts.length - 1][1]}
          r="4"
          fill="#4cf4b4"
        />
        <text x="48" y="184" fill="#8295a7" fontSize="10">
          Starting capital
        </text>
        <text x="568" y="184" textAnchor="end" fill="#8295a7" fontSize="10">
          Current
        </text>
      </svg>
    </div>
  );
}
function App() {
  const [state, setState] = useState<State>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('money-builder-v1') || 'null') ||
        initial
      );
    } catch {
      return initial;
    }
  });
  const [user, setUser] = useState<{ name?: string; userId: string } | null>(
    null  );
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState('Overview');  const [budget, setBudget] = useState('100');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');  const [modal, setModal] = useState<
    'start' | 'entry' | 'approval' | 'settings' | null  >(null);
  const [kind, setKind] = useState<'spend' | 'revenue'>('spend');
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [action, setAction] = useState('Publish listing');
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState<{ role: string; text: string }[]>([]);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    auth
      .getUser()
      .then(async u => {
        setUser(u);
        if (u) {
          try {
            const r = await api.get('/api/state');
            if (r.data.state) setState(r.data.state);
          } catch {
            setNotice(
              'Cloud save is unavailable. Local simulation remains available.'
            );
          }
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem('money-builder-v1', JSON.stringify(state));
    if (user) {
      api
        .put('/api/state', { state })
        .catch(() =>
          setNotice('Cloud save failed. Your local copy is retained.')
        );
    }
  }, [state, ready, user]);
  const { run, entries } = state;
  const spend = entries
    .filter(e => e.kind === 'spend')
    .reduce((a, e) => a + e.amount, 0);
  const revenue = entries
    .filter(e => e.kind === 'revenue')
    .reduce((a, e) => a + e.amount, 0);
  const balance = run.budget - spend + revenue;
  function navigate(p: string) {
    setPage(p);
    setMenu(false);
  }
  async function start() {
    const b = Number(budget);
    if (!Number.isFinite(b) || b < 1 || b > 1000000) {
      setNotice('Enter a budget between $1 and $1,000,000.');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const r = await api.post('/api/research', { budget: b });
      setState({ run: r.data.run, entries: [], completed: [], approvals: [] });
      setPage('Overview');
      setModal(null);
      setNotice('Research complete. New simulation created.');
    } catch {
      setNotice(
        'Live research or AI is unavailable. Please try again. Your current simulation is unchanged.'
      );
    } finally {
      setBusy(false);
    }
  }
  function addEntry() {
    const n = Number(amount);
    if (
      !label.trim() ||
      !Number.isFinite(n) ||
      n <= 0 ||
      (kind === 'spend' && n > balance)
    ) {
      setNotice(
        'Enter a description and a positive amount within the available balance.'
      );
      return;
    }
    setState(s => ({
      ...s,
      entries: [...s.entries, { kind, amount: n, label: label.trim() }],
    }));
    setModal(null);
    setAmount('');
    setLabel('');
    setNotice('Virtual transaction recorded.');
  }
  async function ask(input = message) {
    if (!input.trim() || busy) return;
    const q = input.trim();
    setMessage('');
    setChat(c => [...c, { role: 'You', text: q }]);
    setBusy(true);
    try {
      const r = await api.post('/api/assistant', {
        message: q,
        context: {
          strategy: run.selected.name,
          budget: run.budget,
          balance,
          spend,
          revenue,
        },
      });
      setChat(c => [...c, { role: 'JARVIS', text: r.data.reply }]);
    } catch {
      setChat(c => [
        ...c,
        {
          role: 'JARVIS',
          text: 'The AI service is unavailable. Please try again.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }
  const strategy = (
    <section className="panel strategy">
      <div className="panel-head">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> AI RECOMMENDATION
          </div>
          <h2>Selected strategy</h2>
        </div>
        <span className="square">
          <Layers3 size={20} />
        </span>
      </div>
      <div className="strategy-name">{run.selected.name}</div>
      <span className="tag">{run.selected.category}</span>
      <p>{run.selected.why}</p>
      <div className="mini-grid">
        <div>
          <small>Estimated cost</small>
          <strong>{money(run.selected.cost)}</strong>
        </div>
        <div>
          <small>Revenue scenario</small>
          <strong className="green">{money(run.selected.revenue)}</strong>
        </div>      </div>
      <button
        className="text-button"
        onClick={() => navigate('Execution plan')}
      >
        View execution plan <ArrowRight size={16} />
      </button>
    </section>
  );
  return (
    <div className="shell">
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <div className="brand-mark">
            <Activity size={25} />
          </div>
          <div>
            AI Money <span>Builder</span>
            <small>BUSINESS WORKSPACE</small>
          </div>
          <button className="mobile-close" onClick={() => setMenu(false)}>
            <X size={20} />
          </button>
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav>
          {nav.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={page === name ? 'nav active' : 'nav'}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              {name}
              {name === 'JARVIS assistant' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="mode-card">
            <div className="mode-icon">
              <ShieldCheck size={19} />
            </div>
            <div>
              <b>Simulation mode</b>
              <small>Virtual funds only</small>
            </div>          </div>
          <button className="nav" onClick={() => navigate('Settings')}>            <Settings size={19} /> Settings
          </button>          <div className="profile">            <div className="avatar">{user?.name?.[0] || 'O'}</div>
            <div>
              <b>{user?.name || 'Business owner'}</b>
              <small>{user ? 'Cloud workspace' : 'Local workspace'}</small>
            </div>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <main>
        <header>
          <div className="crumb">
            <button className="menu-button" onClick={() => setMenu(true)}>
              <Menu size={20} />
            </button>
            <ReferenceHeader navigate={navigate} pages={[...nav.map(n=>n.name),'Settings']}/>
          </div>
          <div className="header-right">
            <button className="install-button" onClick={() => void installApp()}>Install app</button>
            <span className="status">
              <i /> Simulation active
            </span>
            <button
              className="icon-button"
              onClick={() => navigate('Settings')}
              aria-label="Settings"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>
        <div className="content">
          {notice && (
            <div className="notice">
              <CircleAlert size={16} />
              {notice}
              <button onClick={() => setNotice('')}>
                <X size={16} />
              </button>
            </div>
          )}
          {page === 'Overview' && (
            <ReferenceDashboard budget={run.budget} spend={spend} revenue={revenue} balance={balance}
              completed={state.completed.length} steps={run.selected.steps.length}
              chart={<Chart budget={run.budget} entries={entries}/>} strategy={strategy}
              sources={run.sources} approvals={state.approvals.length}
              navigate={navigate} onStart={()=>setModal('start')} onReview={()=>setModal('approval')}/>
          )}
          {page === 'Opportunities' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">RESEARCH WORKSPACE</div>
                  <h1>Opportunities</h1>
                  <p>Compare the current strategy and alternatives.</p>
                </div>
                <button className="primary" onClick={() => setModal('start')}>
                  <RefreshCw size={16} /> Research ideas
                </button>
              </div>
              {[run.selected, ...run.alternatives].map((idea, i) => (
                <section className="panel list-panel" key={i}>
                  <span className="tag">                    {i === 0 ? 'Selected strategy' : idea.category}                  </span>
                  <h2>{idea.name}</h2>                  <p>{idea.why}</p>                  <div className="mini-grid">
                    <div>
                      <small>Estimated cost</small>
                      <strong>{money(idea.cost)}</strong>
                    </div>
                    <div>
                      <small>Revenue scenario</small>
                      <strong>{money(idea.revenue)}</strong>
                    </div>
                  </div>
                  <p>
                    <b>Risk</b> · {idea.risk}
                  </p>
                </section>
              ))}
              <section className="panel">
                <h2>Sources</h2>
                {run.sources.length ? (
                  run.sources.map((s, i) => (
                    <a
                      className="source"
                      key={i}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {s.title}
                      <ExternalLink size={14} />
                    </a>
                  ))
                ) : (
                  <p>No live sources yet.</p>
                )}
              </section>
            </>
          )}
          {page === 'Money tracker' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">VIRTUAL LEDGER</div>
                  <h1>Money tracker</h1>
                  <p>Record simulated activity and track net results.</p>
                </div>
                <button className="primary" onClick={() => setModal('entry')}>
                  <Plus size={17} /> Add transaction
                </button>
              </div>
              <div className="metrics">
                <div className="metric">
                  <small>Balance</small>
                  <strong>{money(balance)}</strong>
                </div>
                <div className="metric">
                  <small>Spending</small>
                  <strong>{money(spend)}</strong>
                </div>
                <div className="metric">
                  <small>Revenue</small>
                  <strong>{money(revenue)}</strong>
                </div>
                <div className="metric">
                  <small>Net profit / loss</small>
                  <strong>{money(revenue - spend)}</strong>
                </div>
              </div>
              <section className="panel list-panel">
                <h2>Balance history</h2>
                <Chart budget={run.budget} entries={entries} />
              </section>
              <section className="panel list-panel">
                <h2>Transactions</h2>
                {entries.length ? (
                  entries.map((e, i) => (
                    <div className="row" key={i}>
                      <span>
                        {e.label} <span className="tag muted">{e.kind}</span>
                      </span>
                      <b>
                        {e.kind === 'spend' ? '−' : '+'}
                        {money(e.amount)}
                      </b>
                    </div>
                  ))
                ) : (
                  <p>No virtual transactions yet.</p>
                )}
              </section>
            </>
          )}
          {page === 'Execution plan' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">EXECUTION WORKSPACE</div>
                  <h1>Execution plan</h1>
                  <p>{run.selected.name}</p>
                </div>
                <button
                  className="outline"
                  onClick={() => setModal('approval')}
                >
                  <ShieldCheck size={16} /> Review action
                </button>
              </div>
              <section className="panel">
                <h2>Action checklist</h2>
                {run.selected.steps.map((step, i) => (
                  <label className="check-row" key={i}>
                    <input
                      type="checkbox"
                      checked={state.completed.includes(i)}
                      onChange={e =>
                        setState(s => ({
                          ...s,
                          completed: e.target.checked
                            ? [...s.completed, i]
                            : s.completed.filter(n => n !== i),
                        }))
                      }
                    />
                    <span>{step}</span>
                  </label>
                ))}
                <p>
                  <b>Risk to watch</b> · {run.selected.risk}
                </p>
              </section>
              <section className="panel list-panel">
                <h2>Review results</h2>
                <p>
                  Ask JARVIS to review the virtual ledger and suggest the next
                  experiment.
                </p>
                <button
                  className="text-button"
                  onClick={() => {
                    navigate('JARVIS assistant');
                    setMessage(
                      'Review my results and suggest the next experiment.'
                    );
                  }}
                >
                  Open JARVIS <ArrowRight size={16} />
                </button>
              </section>
            </>          )}
          {page === 'Financial accounts' && (
            <>
              <div className="page-heading"><div><div className="eyebrow">REAL MONEY WORKSPACE</div><h1>Financial accounts</h1><p>Connected balances and actual transactions.</p></div></div>
              <IntegrationCenter signedIn={!!user} finance onSignIn={()=>void auth.signInWithRedirect().catch(()=>setNotice('Sign-in could not start. Please retry.'))}/>
            </>
          )}
          {page === 'Settings' && (
            <>
              <div className="page-heading"><div><div className="eyebrow">WORKSPACE CONTROL</div><h1>Settings & connections</h1><p>Manage your account, storage and financial connections.</p></div></div>
              <section className="panel account-settings"><div><h2>Workspace account</h2><p>{user ? 'Signed in for cloud storage.' : 'Sign in to save your workspace and access financial accounts.'}</p></div>
                <button className="outline" onClick={()=>{if(user) void auth.signOut().then(()=>{setUser(null); navigate('Overview');}); else void auth.signInWithRedirect().catch(()=>setNotice('Sign-in could not start. Please retry.'));}}>{user?'Sign out':'Sign in'}</button>
              </section>
              <IntegrationCenter signedIn={!!user} onSignIn={()=>void auth.signInWithRedirect().catch(()=>setNotice('Sign-in could not start. Please retry.'))}/>
              <section className="panel list-panel"><h2>Desktop app</h2><p>Install AI Money Builder from your browser for a standalone window.</p><button className="outline" onClick={()=>void installApp()}>Install app</button></section>
            </>
          )}
          {page === 'Connections hub' && <ConnectionsHub signedIn={!!user} onFinance={()=>navigate('Financial accounts')}/>}
          {page === 'AI staff' && <StaffWorkspace signedIn={!!user}/>}
          {page === 'JARVIS assistant' && (
            <JarvisConsole chat={chat} busy={busy} initialText={message}
              onAsk={q => void ask(q)} onNavigate={navigate} onStart={() => setModal('start')} />
          )}
        </div>
      </main>
      {modal && (
        <div className="overlay" onMouseDown={() => !busy && setModal(null)}>
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            onMouseDown={e => e.stopPropagation()}
          >
            <button className="close" onClick={() => setModal(null)}>
              <X size={19} />
            </button>
            {modal === 'start' && (
              <>
                <div className="eyebrow">
                  <Sparkles size={15} /> NEW SIMULATION
                </div>
                <h2>Start AI Business</h2>
                <p>
                  Set your virtual starting capital. Research will compare
                  opportunities and generate a new plan. Starting a new run
                  replaces the current simulation.
                </p>
                <label>
                  Starting budget (USD)
                  <input
                    type="number"
                    min="1"
                    max="1000000"                    value={budget}                    onChange={e => setBudget(e.target.value)}
                  />                </label>
                <div className="presets">
                  {[10, 50, 100, 500].map(n => (
                    <button
                      key={n}
                      onClick={() => setBudget(String(n))}
                      className={budget === String(n) ? 'chosen' : ''}
                    >
                      ${n}
                    </button>
                  ))}
                </div>
                <button
                  className="primary wide"
                  disabled={busy}                  onClick={() => void start()}
                >
                  {busy ? 'Researching opportunities…' : 'Research & start'}{' '}
                  <ArrowRight size={16} />
                </button>
              </>
            )}
            {modal === 'entry' && (
              <>
                <h2>Add virtual transaction</h2>
                <label>
                  Type
                  <select
                    value={kind}
                    onChange={e =>
                      setKind(e.target.value as 'spend' | 'revenue')
                    }
                  >
                    <option value="spend">Spending</option>
                    <option value="revenue">Revenue</option>
                  </select>
                </label>
                <label>
                  Description
                  <input
                    value={label}
                    onChange={e => setLabel(e.target.value)}
                  />
                </label>
                <label>
                  Amount (USD)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                  />
                </label>
                <button className="primary wide" onClick={addEntry}>
                  Record transaction
                </button>
              </>
            )}
            {modal === 'approval' && (
              <>
                <div className="eyebrow">
                  <ShieldCheck size={15} /> HUMAN CONTROL
                </div>
                <h2>Review action</h2>
                <p>
                  Approval records your decision only. No external action will
                  run.
                </p>
                <label>
                  Action
                  <select
                    value={action}
                    onChange={e => setAction(e.target.value)}
                  >
                    {[
                      'Publish listing',
                      'Contact customer',
                      'Make purchase',
                      'Spend budget',
                    ].map(a => (
                      <option key={a}>{a}</option>                    ))}
                  </select>
                </label>
                <button
                  className="primary wide"
                  onClick={() => {
                    setState(s => ({
                      ...s,
                      approvals: [...s.approvals, action],
                    }));
                    setModal(null);
                    setNotice(
                      'Approval recorded for ' +
                        action +
                        '. No external action was taken.'
                    );
                  }}
                >
                  <Check size={16} /> Approve action
                </button>
              </>
            )}
            {modal === 'settings' && (
              <>
                <h2>Workspace settings</h2>
                <p>
                  Sign in to save your workspace in the cloud. Without sign-in,
                  your simulation is stored in this browser.
                </p>
                <button
                  className="primary wide"
                  onClick={() => {
                    if (user) {
                      void auth.signOut().then(() => {
                        setUser(null);
                        setModal(null);
                      });
                    } else {
                      void auth
                        .signInWithRedirect()
                        .catch(() =>
                          setNotice('Sign-in could not start. Please retry.')
                        );
                    }
                  }}
                >
                  {user ? 'Sign out' : 'Sign in for cloud storage'}
                </button>
                <p>
                  Real financial integrations and remote device control are not connected. Voice commands and app links are available in JARVIS.
                </p>
              </>
            )}
            {notice && <div className="dialog-notice">{notice}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
export default App;

