import { db, json, error } from '@appdeploy/sdk';
import type { RouterContext } from '@appdeploy/sdk';

const ids = ['binance','coinbase','paypal','wise','stripe','gmail','calendar','drive','youtube','linkedin','instagram','x','facebook','discord','slack'];
export async function getHub(ctx: RouterContext) {
  const [record] = await db.get<{favorites:string[]}>('connection_hubs',[ctx.user!.userId],{consistent:true});
  return json({favorites:record?.favorites || []});
}
export async function saveHub(ctx: RouterContext) {
  const b=ctx.body as {favorites:string[]};
  if (!b || !Array.isArray(b.favorites) || b.favorites.some(id=>!ids.includes(id))) return error('Invalid service selection',400);
  const favorites=[...new Set(b.favorites)];
  const id=ctx.user!.userId;
  const [record]=await db.get('connection_hubs',[id],{consistent:true});
  if(record) await db.update('connection_hubs',[{id,record:{favorites}}]);
  else await db.add('connection_hubs',[{id,favorites}]);
  return json({favorites});
}
export async function marketQuotes() {
  try {
    const quotes=await Promise.all(['BTC','ETH','SOL'].map(async symbol=>{
      const response=await fetch('https://api.coinbase.com/v2/prices/'+symbol+'-USD/spot',{signal:AbortSignal.timeout(6000)});
      if(!response.ok) throw new Error('Quote unavailable');
      const body=await response.json() as {data:{amount:string}};
      const price=Number(body.data.amount);
      if(!Number.isFinite(price) || price<=0) throw new Error('Invalid quote');
      return {symbol,price};
    }));
    return json({quotes,checkedAt:new Date().toISOString(),source:'https://www.coinbase.com/price'});
  } catch {return error('Market quotes are temporarily unavailable',503);}
}

