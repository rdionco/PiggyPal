import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text, TextInput } from '../Typography';
import { Ionicons } from '@expo/vector-icons';
import { Screen, Card, Btn, Empty, FormModal, ConfirmModal, CategoryModal, Chip, ChipRow, C, prettyDate } from '../ui';
import { useStore, peso, today, badDate, overdraftError, budgetError, balance } from '../store';

const TYPES = [['all', 'All'], ['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer'], ['other', 'Other']];

export default function Transactions() {
  const { data, add, patch, remove } = useStore();
  const [form, setForm] = useState(null);
  const [q, setQ] = useState('');
  const [ft, setFt] = useState('all');
  const [fw, setFw] = useState('all');
  const [fc, setFc] = useState('all');
  const [cyc, setCyc] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [managing, setManaging] = useState(false);

  const wName = (id) => (data.wallets.find((w) => w.id === id) || {}).name || '?';
  const cName = (id) => (data.cats.find((c) => c.id === id) || {}).name || 'Uncategorized';
  const isCash = (id) => ((data.wallets.find((w) => w.id === id) || {}).name || '').trim().toLowerCase() === 'cash';
  const cashIds = data.wallets.filter((w) => w.name.trim().toLowerCase() === 'cash').map((w) => w.id);
  const wOpts = data.wallets.map((w) => ({ value: w.id, label: w.name, right: peso(balance(data, w)) }));
  const cOpts = data.cats.map((c) => ({ value: c.id, label: c.name }));
  const catOpts = [{ value: '', label: 'Uncategorized' }, ...cOpts];
  const e = form && form.item;
  const sp = (i, k) => (e && e.splits && e.splits[i] ? e.splits[i][k] : undefined);

  const title = (t) =>
    t.type === 'transfer' ? `${wName(t.wallet)} to ${wName(t.to)}` : t.note || (t.splits ? 'Split expense' : t.cat ? cName(t.cat) : t.type);

  const list = [...data.txs]
    .filter((t) => {
      const group = ['in', 'out'].includes(t.type) ? 'other' : t.type;
      if (ft !== 'all' && group !== ft) return false;
      if (fw !== 'all' && t.wallet !== fw && t.to !== fw) return false;
      if (fc !== 'all' && t.cat !== fc && !(t.splits && t.splits.some((x) => x.cat === fc))) return false;
      if (cyc && !(t.date >= data.cycle.start && t.date <= data.cycle.end)) return false;
      if (q && !`${title(t)} ${wName(t.wallet)}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const save = (v) => {
    if (!v.wallet) return 'Add a wallet first.';
    if (badDate(v.date)) return 'Use the date format YYYY-MM-DD.';
    let rec = { type: v.type, wallet: v.wallet, note: v.note, date: v.date, to: null, fee: 0, cat: null, splits: null, amount: 0 };
    if (v.type === 'split') {
      const splits = [[v.c1, v.a1], [v.c2, v.a2], [v.c3, v.a3]]
        .filter(([c, a]) => c && Number(a) > 0)
        .map(([c, a]) => ({ cat: c, amount: Number(a) }));
      if (splits.length < 2) return 'Enter at least two categories with amounts.';
      rec = { ...rec, type: 'expense', splits, amount: splits.reduce((a, x) => a + x.amount, 0) };
    } else {
      if (!(Number(v.amount) > 0)) return 'Enter an amount greater than 0.';
      rec.amount = Number(v.amount);
      if (v.type === 'transfer') {
        if (v.wallet === v.to) return 'Choose two different wallets.';
        if (isCash(v.wallet) && isCash(v.to)) return 'You cannot transfer from Cash to Cash.';
        rec.to = v.to;
        rec.fee = Number(v.fee || 0);
        if (rec.fee < 0) return 'The transfer fee cannot be negative.';
      }
      if (v.type === 'expense') rec.cat = v.cat;
    }


    const others = e ? data.txs.filter((t) => t.id !== e.id) : data.txs;
    const next = [...others, { ...(e || {}), ...rec, id: e ? e.id : 'new' }];
    const over = overdraftError(data, next) || budgetError(data, next);
    if (over) return over;

    if (e) return patch('txs', e.id, (t) => ({ ...t, ...rec }));
    else return add('txs', rec);
  };

  const sign = (t) => (['income', 'in'].includes(t.type) ? 1 : t.type === 'transfer' ? 0 : -1);

  const splitFields = [1, 2, 3].flatMap((i) => [
    {
      key: `c${i}`, label: `Split ${i} category`, initial: sp(i - 1, 'cat'), show: (v) => v.type === 'split', manage: i === 1,
      options: i === 3 ? [{ value: '', label: 'None' }, ...cOpts] : cOpts,
    },
    { key: `a${i}`, label: `Split ${i} amount (₱)`, number: true, initial: sp(i - 1, 'amount'), show: (v) => v.type === 'split' },
  ]);

  return (
    <Screen title="Transactions">
      <Btn label="Add transaction" onPress={() => setForm({ item: null })} />
      <TextInput
        style={{ backgroundColor: C.white, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 44, marginVertical: 12, color: C.text }}
        placeholder="Search notes, categories, wallets"
        placeholderTextColor="#B08AAA"
        value={q}
        onChangeText={setQ}
      />
      <ChipRow>
        {TYPES.map(([k, l]) => <Chip key={k} label={l} on={ft === k} onPress={() => setFt(k)} />)}
      </ChipRow>
      <ChipRow>
        <Chip label="All wallets" on={fw === 'all'} onPress={() => setFw('all')} />
        {data.wallets.map((w) => <Chip key={w.id} label={w.name} on={fw === w.id} onPress={() => setFw(w.id)} />)}
      </ChipRow>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ color: C.text, fontSize: 15 }}>Categories</Text>
        <TouchableOpacity onPress={() => setManaging(true)} style={{ flexDirection: 'row', alignItems: 'center' }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="options-outline" size={18} color={C.pink} />
          <Text style={{ color: C.pink, marginLeft: 6, fontSize: 15 }}>Manage</Text>
        </TouchableOpacity>
      </View>
      <ChipRow>
        <Chip label="All categories" on={fc === 'all'} onPress={() => setFc('all')} />
        {data.cats.map((c) => <Chip key={c.id} label={c.name} on={fc === c.id} onPress={() => setFc(c.id)} />)}
        <Chip label="This cycle only" on={cyc} onPress={() => setCyc(!cyc)} />
      </ChipRow>

      {list.length === 0 ? <Empty text="No transactions match." /> : null}
      {list.map((t) => (
        <Card key={t.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', color: C.text }}>{title(t)}</Text>
            <Text style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>
              {prettyDate(t.date)} · {t.type === 'transfer' ? `fee ${peso(t.fee)}` : wName(t.wallet)}
              {t.cat ? ` · ${cName(t.cat)}` : ''}
            </Text>
            {t.splits ? (
              <Text style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>
                {t.splits.map((x) => `${cName(x.cat)} ${peso(x.amount)}`).join(' · ')}
              </Text>
            ) : null}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={{ backgroundColor: sign(t) > 0 ? C.incomeBg : sign(t) < 0 ? C.expenseBg : C.tint, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ fontWeight: '700', color: sign(t) > 0 ? C.incomeFg : sign(t) < 0 ? C.expenseFg : C.muted }}>
                {sign(t) > 0 ? '+' : sign(t) < 0 ? '-' : ''}{peso(t.amount)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
              {!['in', 'out'].includes(t.type) ? (
                <TouchableOpacity onPress={() => setForm({ item: t })}>
                  <Text style={{ color: C.pink, fontSize: 12 }}>Edit</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={() => setDeleting(t)}>
                <Text style={{ color: C.red, fontSize: 12 }}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>
      ))}

      <FormModal
        visible={!!form}
        title={e ? 'Edit transaction' : 'New transaction'}
        onClose={() => setForm(null)}
        onSubmit={save}
        fields={[
          {
            key: 'type', label: 'Type', initial: e ? (e.splits ? 'split' : e.type) : undefined,
            options: [
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
              { value: 'transfer', label: 'Transfer' },
              { value: 'split', label: 'Split expense' },
            ],
          },
          { key: 'amount', label: 'Amount (₱)', number: true, required: true, initial: e ? e.amount : undefined, show: (v) => v.type !== 'split' },
          { key: 'wallet', label: 'Wallet (from)', options: wOpts, select: true, initial: e ? e.wallet : undefined },
          { key: 'to', label: 'To wallet', options: wOpts, select: true, initial: e && e.to ? e.to : (wOpts[1] || wOpts[0] || {}).value, show: (v) => v.type === 'transfer', exclude: (v) => (isCash(v.wallet) ? cashIds : []).concat(v.wallet ? [v.wallet] : []) },
          { key: 'fee', label: 'Transfer fee (₱)', number: true, initial: e ? e.fee : '0', show: (v) => v.type === 'transfer' },
          { key: 'cat', label: 'Category', options: catOpts, manage: true, initial: e ? e.cat || '' : (cOpts[0] || {}).value || '', show: (v) => v.type === 'expense' },
          ...splitFields,
          { key: 'note', label: 'Note', placeholder: 'e.g. Groceries', initial: e ? e.note || '' : undefined },
          { key: 'date', label: 'Date', date: true, required: true, initial: e ? e.date : today() },
        ]}
      />
      <CategoryModal
        visible={managing}
        onClose={() => {
          setManaging(false);
          if (fc !== 'all' && !data.cats.some((c) => c.id === fc)) setFc('all');
        }}
      />
      <ConfirmModal
        visible={!!deleting}
        title="Delete this transaction?"
        message={deleting ? `${title(deleting)} · ${peso(deleting.amount)} on ${prettyDate(deleting.date)}. This can't be undone.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const over = overdraftError(data, data.txs.filter((t) => t.id !== deleting.id), 'remove');
          if (over) return over;
          return remove('txs', deleting.id);
        }}
      />
    </Screen>
  );
}