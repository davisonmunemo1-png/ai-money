import { useEffect, useState } from 'react';
import { api } from '@appdeploy/client';
import { Database, Wallet, Link2, RefreshCw, Plus, ShieldCheck, CircleAlert } from 'lucide-react';

type Status = {neon: boolean; binance: boolean; userId: string};
type Balance = {asset: string; free: string; locked: string};
type Entry = {id: string; kind: 'income' | 'expense'; amount: number; label: string; date: string};
export function IntegrationCenter({signedIn, onSignIn, finance = false}: {
  signedIn: boolean; onSignIn: () => void; finance?: boolean;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [kind, setKind] = useState<'income'|'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [confirm, setConfirm] = useState(false);
  async function refresh() {
    setBusy(true); setNotice('');
    try {
      const r = await api.get('/api/connections'); setStatus(r.data);
      const ledger = await api.get('/api/finance/ledger'); setEntries(ledger.data.entries);
      if (r.data.binance) {
        try { const b = await api.get('/api/finance/balances'); setBalances(b.data.balances); }
        catch { setBalances(null); setNotice('Binance could not be reached. Check the configured account and regional availability.'); }
      } else setBalances(null);
    } catch { setNotice('Connection information is unavailable. Please retry.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { if (signedIn) void refresh(); }, [signedIn]);
  async function save() {
    if (!confirm || !label.trim() || !Number.isFinite(Number(amount)) || Number(amount)<=0) {
      setNotice('Enter a description and amount, then confirm the actual transaction.'); return;
    }
    setBusy(true);
    try {
      const r = await api.post('/api/finance/ledger', {kind, amount: Number(amount), label, confirmed: true});
      setEntries(r.data.entries); setEditing(false); setConfirm(false); setAmount(''); setLabel('');
      setNotice('Actual transaction recorded. No payment was made.');
    } catch { setNotice('Could not record the transaction. Please retry.'); }
    finally { setBusy(false); }
  }
  if (!signedIn) return <section className="panel integration-panel"><h2>Connect your workspace</h2>
    <p>Sign in to view integration status and maintain an actual-money ledger.</p>
    <button className="primary" onClick={onSignIn}>Sign in</button></section>;
  const income = entries.filter(e=>e.kind==='income').reduce((n,e)=>n+e.amount,0);
  const expense = entries.filter(e=>e.kind==='expense').reduce((n,e)=>n+e.amount,0);
  const usd = (n: number) => n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  return <>
    {notice && <div className="notice"><CircleAlert size={16}/>{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    {!finance ? <>
      <div className="integration-grid">
        <section className="panel integration-panel"><div className="integration-icon"><Database size={21}/></div>
          <h2>Neon Postgres</h2><span className="tag">{status?.neon?'Configured':'Setup required'}</span>
          <p>Stores signed-in workspace state when configured. The built-in workspace database is used until then.</p>
          <small>AppDeploy secret · NEON_DATABASE_URL</small>
        </section>
        <section className="panel integration-panel"><div className="integration-icon amber"><Wallet size={21}/></div>
          <h2>Binance</h2><span className="tag">{status?.binance?'Configured':'Setup required'}</span>
          <p>Read-only account balances for the designated owner. Orders and transfers are unavailable.</p>
          <small>AppDeploy secrets · BINANCE_API_KEY, BINANCE_API_SECRET, FINANCE_OWNER_ID</small>
        </section>
      </div>
      <section className="panel list-panel"><h2>Connection setup</h2>
        <p>Configure the app’s named secrets in the AppDeploy dashboard, then refresh. Use a newly issued Neon connection string if the previous one was shared in chat.</p>
        {status && <p>Your workspace ID · <code>{status.userId}</code></p>}
        <div className="command-actions"><a className="outline" href="https://dashboard.appdeploy.ai/" target="_blank" rel="noreferrer"><Link2 size={16}/> AppDeploy dashboard</a>
          <button className="outline" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={16}/> Refresh status</button></div>
        <p><ShieldCheck size={15}/> Financial activity requires your approval. Connected balances are read-only.</p>
      </section>
    </> : <>
      <div className="metrics actual-metrics"><div className="metric"><small>Recorded income</small><strong>{usd(income)}</strong></div>
        <div className="metric"><small>Recorded expenses</small><strong>{usd(expense)}</strong></div>
        <div className="metric m3"><small>Recorded net</small><strong>{usd(income-expense)}</strong></div></div>
      <section className="panel list-panel"><div className="panel-head"><h2>Binance balances</h2><button className="outline" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={15}/> Refresh</button></div>
        {!status?.binance ? <p>Configure the owner’s Binance connection in Settings to view balances.</p> : balances ? (balances.length ? balances.map(b=><div className="row" key={b.asset}><b>{b.asset}</b><span>{b.free} available · {b.locked} locked</span></div>) : <p>No nonzero balances returned.</p>) : <p>Balances are unavailable.</p>}
      </section>
      <section className="panel list-panel"><div className="panel-head"><h2>Actual transaction ledger</h2>
        <button className="outline" onClick={()=>setEditing(!editing)}><Plus size={16}/> Record actual</button></div>
        <p>Manually reported USD transactions. Recording an entry does not move money.</p>
        {editing && <div className="actual-form"><label>Type<select value={kind} onChange={e=>setKind(e.target.value as 'income'|'expense')}><option value="expense">Expense</option><option value="income">Income</option></select></label>
          <label>Description<input value={label} onChange={e=>setLabel(e.target.value)} maxLength={160}/></label>
          <label>Amount (USD)<input type="number" min=".01" step=".01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
          <label className="check-row"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I confirm this transaction actually occurred</label>
          <button className="primary" disabled={busy || !confirm} onClick={()=>void save()}>Save actual entry</button></div>}
        {entries.map(e=><div className="row" key={e.id}><span>{e.label} · {new Date(e.date).toLocaleDateString()}</span><b>{e.kind==='expense'?'−':'+'}{usd(e.amount)}</b></div>)}
      </section>
    </>}
  </>;
}

