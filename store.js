import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { AppState, View, ActivityIndicator, Text, Button } from 'react-native';
import { supabase } from './supabase';

const Ctx = createContext(null);
export const addYear = (s) => {
  const [y, m, dd] = s.split('-').map(Number);
  const last = new Date(y + 1, m, 0).getDate();
  return fmtDate(new Date(y + 1, m - 1, Math.min(dd, last)));
};
export const nextDue = (s, every) => (every === 'weekly' ? addDays(s, 7) : every === 'yearly' ? addYear(s) : addMonth(s));
export const everyLabel = (every) => (every === 'weekly' ? 'Weekly' : every === 'yearly' ? 'Yearly' : 'Monthly');
export const useStore = () => useContext(Ctx);

const pad = (n) => String(n).padStart(2, '0');
export const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => fmtDate(new Date());
export const badDate = (s) => !/^\d{4}-\d{2}-\d{2}$/.test(s || '');
export const uid = () => Math.random().toString(36).slice(2, 9);
export const peso = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const defaultCycle = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  return d.getDate() <= 15
    ? { start: fmtDate(new Date(y, m, 1)), end: fmtDate(new Date(y, m, 15)) }
    : { start: fmtDate(new Date(y, m, 16)), end: fmtDate(new Date(y, m + 1, 0)) };
};

const initial = () => ({
  wallets: [
    { id: 'w1', name: 'Cash', start: 0 },
    { id: 'w2', name: 'GCash', start: 0 },
  ],
  cats: ['Food', 'Bills', 'Transport', 'Personal'].map((name, i) => ({ id: 'c' + i, name, limit: 0 })),
  txs: [],
  bills: [],
  debts: [],
  goals: [],
  cycle: defaultCycle(),
});

const effect = (t, wid) => {
  const a = Number(t.amount) || 0;
  if (t.type === 'income' || t.type === 'in') return t.wallet === wid ? a : 0;
  if (t.type === 'expense' || t.type === 'out') return t.wallet === wid ? -a : 0;
  if (t.type === 'transfer')
    return (t.wallet === wid ? -(a + (Number(t.fee) || 0)) : 0) + (t.to === wid ? a : 0);
  return 0;
};

export const balance = (d, w) => Number(w.start || 0) + d.txs.reduce((s, t) => s + effect(t, w.id), 0);

const cents = (n) => Math.round((Number(n) || 0) * 100);

export const minBalance = (d, w, txs = d.txs, start = w.start) => {
  const rows = [];
  for (const t of txs) {
    const delta = effect(t, w.id);
    if (delta) rows.push({ date: t.date || '', delta: cents(delta) });
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.delta - a.delta));
  let run = cents(start);
  let min = run;
  let date = '';
  for (const r of rows) {
    run += r.delta;
    if (run < min) {
      min = run;
      date = r.date;
    }
  }
  return { min: min / 100, date };
};

export const overdraftError = (d, txs, action = 'spend') => {
  for (const w of d.wallets) {
    const after = Number(w.start || 0) + txs.reduce((sum,t)=>sum+effect(t,w.id),0);
    if (after < -0.005) return `Not enough balance in ${w.name}.`;
  }
  return null;
};

export const spentInCycle = (d, catId) =>
  d.txs
    .filter((t) => t.type === 'expense' && t.date >= d.cycle.start && t.date <= d.cycle.end)
    .reduce((s, t) => {
      if (t.splits) return s + t.splits.filter((x) => !catId || x.cat === catId).reduce((a, x) => a + Number(x.amount), 0);
      return !catId || t.cat === catId ? s + Number(t.amount) : s;
    }, 0);

export const budgetError = (d, txs) => {
  const next = { ...d, txs };
  for (const c of d.cats) {
    const limit = Number(c.limit || 0);
    if (!(limit > 0)) continue;
    const before = spentInCycle(d, c.id);
    const after = spentInCycle(next, c.id);
    if (after > limit + 0.005 && after > before + 0.005) {
      return `Over your ${c.name} budget. You only have ${peso(Math.max(0, limit - before))} left of ${peso(limit)} this cycle.`;
    }
  }
  return null;
};

export const daysUntil = (s) => Math.round((new Date(s) - new Date(today())) / 864e5);
export const addDays = (s, n) => {
  const d = new Date(s + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return fmtDate(d);
};
export const addMonth = (s) => {
  const [y, m, dd] = s.split('-').map(Number);
  const last = new Date(y, m + 1, 0).getDate();
  return fmtDate(new Date(y, m, Math.min(dd, last)));
};
export const occurrences = (b, from, to) => {
  const out = [];
  let d = b.next;
  for (let i = 0; i < 200 && d <= to; i++) {
    if (d >= from) out.push(d);
    d = nextDue(d, b.every);
  }
  return out;
};

export const cycleInfo = (d) => {
  const limit = d.cats.reduce((a, c) => a + Number(c.limit || 0), 0);
  const spent = spentInCycle(d);
  const days = Math.max(1, Math.round((new Date(d.cycle.end) - new Date(today())) / 864e5) + 1);
  return { limit, spent, remaining: limit - spent, days, perDay: Math.max(0, limit - spent) / days };
};

const dropUnusedGifts = (d) => {
  const used =
    d.txs.some((t) => t.cat === 'c4' || (t.splits || []).some((x) => x.cat === 'c4')) || d.bills.some((b) => b.cat === 'c4');
  return { ...d, cats: d.cats.filter((c) => !(c.id === 'c4' && c.name === 'Gifts' && !Number(c.limit) && !used)) };
};

export const paid = (debt) => Number(debt.paidAmount || 0);

export const PLANS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'flexible', label: 'Flexible \u2014 anytime, any amount' },
];
const PLAN_WORD = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' };

export const periodsLeft = (plan, due) => {
  const n = daysUntil(due);
  if (n <= 0) return 1;
  if (plan === 'daily') return n;
  let d = today();
  let k = 0;
  while (d < due && k < 1200) {
    d = plan === 'weekly' ? addDays(d, 7) : plan === 'yearly' ? addYear(d) : addMonth(d);
    k++;
  }
  return Math.max(1, k);
};

export const suggestedInstallment = (debt) => {
  if (!debt.plan || debt.plan === 'flexible' || !debt.due) return null;
  const remaining = debt.amount - paid(debt);
  if (remaining <= 0.005) return null;
  const periods = periodsLeft(debt.plan, debt.due);
  return { amount: remaining / periods, periods, word: PLAN_WORD[debt.plan] };
};

// Supabase is authoritative; never replay local wallet movements.
export function StoreProvider({ userId, children }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const seq = ++generation.current;
    const read = async (table, key) => {
      const rows = [];
      for (let offset = 0;; offset += 500) {
        const {data, error} = await supabase.from(table).select('*').eq('user_id', userId).order(key).range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data); if (data.length < 500) return rows;
      }
    };
    try {
      const [w,c,t,b,l,g,u] = await Promise.all([read('wallets','wallet_id'),read('budget_categories','category_id'),read('transactions','transaction_id'),read('bills','bill_id'),read('liabilities','liabilities_id'),read('savings_goals','goal_id'),read('users','user_id')]);
      if (!u.length) throw new Error('Profile not found.');
      const extras = await supabase.from('transactions').select('splits,transfer_fee').eq('user_id',userId).limit(1);
      const id = x => x == null ? null : String(x);
      const cats = c.map(x=>({id:id(x.category_id),name:x.name,limit:Number(x.budget_limit||0)}));
      const txs = t.map(x=>({id:id(x.transaction_id),type:({'Income':'income','Expense':'expense','Split expense':'expense','Transfer':'transfer'})[x.transaction_type],wallet:id(x.wallet_id),to:id(x.destination_wallet_id),cat:id(x.category_id),amount:Number(x.amount),fee:Number(x.transfer_fee||0),note:x.note||'',date:x.transaction_date,splits:Object.keys(x.splits||{}).length ? Object.entries(x.splits).map(([name,amount])=>({cat:cats.find(c=>c.name===name)?.id,amount:Number(amount)})) : null}));
      const wallets=w.map(x=>({id:id(x.wallet_id),name:x.name,start:Number(x.balance||0)-txs.reduce((sum,t)=>sum+effect(t,id(x.wallet_id)),0)}));
      const now=new Date();
      const cycle={start:u[0].cycle_start||fmtDate(new Date(now.getFullYear(),now.getMonth(),1)),end:u[0].cycle_end||fmtDate(new Date(now.getFullYear(),now.getMonth()+1,0))};
      if(seq===generation.current){setData({wallets,cats,txs,cycle,profile:u[0],supportsExtras:!extras.error,bills:b.map(x=>({id:id(x.bill_id),name:x.name,amount:Number(x.amount),wallet:id(x.wallet_id),cat:id(x.category_id),every:x.repeats.toLowerCase(),next:x.due_date})),debts:l.map(x=>({id:id(x.liabilities_id),person:x.person,kind:x.type==='I lent'?'lent':'borrowed',wallet:id(x.wallet_id),amount:Number(x.amount),due:x.due_date||'',plan:(x.payment_plan||'Flexible').toLowerCase(),paidAmount:Number(x.paid_amount||0),payments:[]})),goals:g.map(x=>({id:id(x.goal_id),name:x.name,target:Number(x.target_amount),saved:Number(x.saved_amount||0),date:x.target_date}))});setError('');}
      return true;
    } catch(e){if(seq===generation.current)setError('Unable to refresh shared data. Retry before making another change.');return false;}
  },[userId]);
  useEffect(()=>{refresh();const timer=setInterval(()=>{if(!busy.current)refresh();},15000);const sub=AppState.addEventListener('change',s=>{if(s==='active'&&!busy.current)refresh();});return()=>{generation.current++;clearInterval(timer);sub.remove();};},[refresh]);
  const save=async(action,fields, rpc='piggypal_save')=>{
    if(busy.current)return 'Please wait for the current save.';
    if(error)return 'Refresh shared data before saving.';
    busy.current=true;
    try {const {error:e}=await supabase.rpc(rpc,rpc==='piggypal_save'?{action,fields}:fields);if(e)throw e;await refresh();return null;}
    catch(e){return e.message?.includes('PIGGY_INSUFFICIENT_BALANCE')?'Insufficient wallet balance.':e.message||'Unable to save.';}
    finally{busy.current=false;}
  };
  if(!data)return <View style={{flex:1,justifyContent:'center'}}>{error?<><Text>{error}</Text><Button title="Retry" onPress={refresh}/></>:<ActivityIndicator/>}</View>;
  const wallet=id=>data.wallets.find(w=>w.id===id)?.name;
  const cat=id=>data.cats.find(c=>c.id===id)?.name||'Uncategorized';
  const cap=s=>s? s[0].toUpperCase()+s.slice(1):'Flexible';
  const write=(key,x,old)=>{
    const id=old?.id||'';
    switch(key){
      case 'wallets':return save(old?'wallet_edit':'wallet_add',{id,name:x.name,balance:old?balance(data,x):x.start});
      case 'cats':return save(old?'category_edit':'category_add',{old:old?.name,name:x.name,limit:x.limit});
      case 'txs':if((x.splits||x.fee>0)&&data.supportsExtras!==true)return Promise.resolve('Split expenses and transfer fees require verification of the shared database migration.');return save(old?'transaction_edit':'transaction',{id,type:x.splits?'Split expense':({income:'Income',expense:'Expense',transfer:'Transfer'})[x.type],wallet:wallet(x.wallet),to_wallet:wallet(x.to),category:cat(x.cat),amount:x.amount,fee:x.fee||0,note:x.note||'',date:x.date,splits:Object.fromEntries((x.splits||[]).map(s=>[cat(s.cat),s.amount]))});
      case 'bills':return save(old?'bill_edit':'bill_add',{id,name:x.name,amount:x.amount,wallet:wallet(x.wallet||old?.wallet||data.wallets[0]?.id),category:cat(x.cat),repeats:cap(x.every),date:x.next});
      case 'debts':return save(old?'liabilities_edit':'liabilities_add',{id,type:x.kind==='lent'?'I lent':'I borrowed',person:x.person,amount:x.amount,wallet:wallet(x.wallet),date:x.due||'',payment_plan:cap(x.plan)});
      case 'goals':return save(old?'goal_edit':'goal_add',{id,name:x.name,target:x.target,date:x.date});
      default:return Promise.resolve('Unsupported operation.');
    }
  };
  const add=(key,x)=>write(key,x);
  const patch=(key,id,fn)=>{const old=data[key].find(x=>x.id===id);return old?write(key,fn(old),old):Promise.resolve('Record no longer exists.');};
  const remove=(key,id)=>{const old=data[key].find(x=>x.id===id);if(!old)return Promise.resolve('Record no longer exists.');if(key==='wallets'&&old.name.toLowerCase()==='cash')return Promise.resolve('Cash cannot be deleted.');return save(({wallets:'delete_wallet',cats:'category_delete',txs:'transaction_delete',bills:'bill_delete',debts:'liabilities_delete',goals:'goal_delete'})[key],{id,name:old.name});};
  return <Ctx.Provider value={{data,add,patch,remove,setCycle:cycle=>save('cycle',cycle),resetData:password=>save('',{password},'piggypal_clear_verified'),payBill:(id,w)=>save('bill_pay',{id,wallet:wallet(w)}),payDebt:(id,amount,w)=>save('liabilities_payment',{id,amount,wallet:wallet(w)}),fundGoal:(id,amount,w)=>save('goal_funds',{id,amount,wallet:wallet(w)})}}>{error?<View><Text>{error}</Text><Button title="Retry refresh" onPress={refresh}/></View>:null}{children}</Ctx.Provider>;
}
