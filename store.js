import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
    const before = minBalance(d, w);
    const after = minBalance(d, w, txs);
    if (after.min < -0.005 && after.min < before.min - 0.005) {
      const on = after.date ? ` on ${after.date}` : '';
      return action === 'remove'
        ? `Can't do that: it would put ${w.name} below ${peso(0)}${on}.`
        : `Not enough balance in ${w.name}${on}. This would put it below ${peso(0)}.`;
    }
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

export const paid = (debt) => debt.payments.reduce((s, p) => s + Number(p.amount), 0);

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

export function StoreProvider({ userId, children }) {
  const KEY = 'piggypal-v1-' + userId;
  const [data, setData] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setData(v ? dropUnusedGifts({ ...initial(), ...JSON.parse(v) }) : initial()))
      .catch(() => setData(initial()));
  }, [KEY]);

  useEffect(() => {
    if (data) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [data]);

  if (!data) return null;

  const add = (key, item) => {
    const id = uid();
    setData((d) => ({ ...d, [key]: [...d[key], { id, ...item }] }));
    return id;
  };
  const removeTxsBy = (field, id) => setData((d) => ({ ...d, txs: d.txs.filter((t) => t[field] !== id) }));
  const patch = (key, id, fn) =>
    setData((d) => ({ ...d, [key]: d[key].map((x) => (x.id === id ? fn(x) : x)) }));
  const remove = (key, id) => setData((d) => ({ ...d, [key]: d[key].filter((x) => x.id !== id) }));
  const setCycle = (cycle) => setData((d) => ({ ...d, cycle }));
  const addCat = (name) => {
    const n = name.trim();
    const hit = data.cats.find((c) => c.name.toLowerCase() === n.toLowerCase());
    return hit ? hit.id : add('cats', { name: n, limit: 0 });
  };
  const resetData = () => {
    const fresh = initial();
    setData(fresh);
    AsyncStorage.setItem(KEY, JSON.stringify(fresh)).catch(() => {});
  };

  return <Ctx.Provider value={{ data, add, patch, remove, setCycle, removeTxsBy, addCat, resetData }}>{children}</Ctx.Provider>;
}