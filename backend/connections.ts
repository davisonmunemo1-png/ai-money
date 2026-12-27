import { db, secrets, json, error } from '@appdeploy/sdk';
import type { RouterContext } from '@appdeploy/sdk';
import { neon } from '@neondatabase/serverless';
import { createHmac, randomUUID } from 'node:crypto';

async function setting(name: string): Promise<string | null> {
  try { return await secrets.readSecret(name); } catch { return null; }
}
export async function neonClient() {
  const url = await setting('NEON_DATABASE_URL');
  return url ? neon(url) : null;
}
export async function readWorkspace(id: string) {
  const sql = await neonClient();
  if (sql) {
    await sql`CREATE TABLE IF NOT EXISTS money_builder_workspaces (user_id text PRIMARY KEY, state jsonb NOT NULL)`;
    const rows = await sql`SELECT state FROM money_builder_workspaces WHERE user_id = ${id}`;
    if (rows.length) return rows[0].state;
  }
  const [record] = await db.get<{state: unknown}>('workspaces', [id], {consistent: true});
  return record?.state || null;
}
export async function saveWorkspace(id: string, state: unknown) {
  const sql = await neonClient();
  if (sql) {
    await sql`CREATE TABLE IF NOT EXISTS money_builder_workspaces (user_id text PRIMARY KEY, state jsonb NOT NULL)`;
    await sql`INSERT INTO money_builder_workspaces (user_id, state) VALUES (${id}, ${JSON.stringify(state)}::jsonb)
      ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state`;
    return;
  }
  const [existing] = await db.get('workspaces', [id], {consistent: true});
  if (existing) await db.update('workspaces', [{id, record: {state}}]);
  else await db.add('workspaces', [{id, state}]);
}
export async function connectionStatus(ctx: RouterContext) {
  const names = await secrets.listSecretNames();
  const owner = await setting('FINANCE_OWNER_ID');
  return json({
    neon: names.includes('NEON_DATABASE_URL'),
    binance: names.includes('BINANCE_API_KEY') && names.includes('BINANCE_API_SECRET') && !!owner && owner === ctx.user!.userId,
    userId: ctx.user!.userId
  });
}
export async function accountBalances(ctx: RouterContext) {
  const owner = await setting('FINANCE_OWNER_ID');
  if (!owner || owner !== ctx.user!.userId) return error('Account connection is unavailable for this workspace', 403);
  const key = await setting('BINANCE_API_KEY');
  const secret = await setting('BINANCE_API_SECRET');
  if (!key || !secret) return error('Binance is not configured', 503);
  try {
    const query = 'timestamp=' + Date.now() + '&recvWindow=5000';
    const signature = createHmac('sha256', secret).update(query).digest('hex');
    const response = await fetch('https://api.binance.com/api/v3/account?' + query + '&signature=' + signature, {
      headers: {'X-MBX-APIKEY': key}, signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return error('Binance account is unavailable in this region or the connection was rejected', 502);
    const data = await response.json() as {balances: {asset: string; free: string; locked: string}[]};
    return json({balances: data.balances.filter(b => Number(b.free) > 0 || Number(b.locked) > 0), checkedAt: new Date().toISOString()});
  } catch { return error('Unable to read Binance account', 502); }
}
type ActualEntry = {id: string; kind: 'income' | 'expense'; amount: number; label: string; date: string};
export async function actualLedger(ctx: RouterContext) {
  const [record] = await db.get<{entries: ActualEntry[]}>('actual_ledgers', [ctx.user!.userId], {consistent: true});
  return json({entries: record?.entries || []});
}
export async function recordActual(ctx: RouterContext) {
  const b = ctx.body as {kind: 'income' | 'expense'; amount: number; label: string; confirmed: boolean};
  if (!b || !b.confirmed || !['income','expense'].includes(b.kind) || !Number.isFinite(b.amount) || b.amount <= 0 || b.amount > 100000000 || typeof b.label !== 'string' || !b.label.trim() || b.label.length > 160)
    return error('Confirm a valid actual transaction first', 400);
  const id = ctx.user!.userId;
  const [record] = await db.get<{entries: ActualEntry[]}>('actual_ledgers', [id], {consistent: true});
  const entries = [...(record?.entries || []), {id: randomUUID(), kind: b.kind, amount: b.amount, label: b.label.trim(), date: new Date().toISOString()}];
  if (entries.length > 500) return error('Ledger limit reached', 400);
  if (record) await db.update('actual_ledgers', [{id, record: {entries}}]);
  else await db.add('actual_ledgers', [{id, entries}]);
  return json({entries});
}

