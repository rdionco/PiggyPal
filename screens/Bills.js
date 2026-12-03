import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../Typography';
import { Ionicons } from '@expo/vector-icons';
import { Screen, Card, Btn, Empty, FormModal, ConfirmModal, NoticeModal, CategoryModal, PickModal, C, prettyDate } from '../ui';
import { useStore, balance, peso, today, badDate, addDays, nextDue, everyLabel, occurrences, overdraftError, budgetError } from '../store';

export default function Bills() {
  const { data, add, patch, remove, payBill } = useStore();
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState('');
  const [managing, setManaging] = useState(false);
  const [paying, setPaying] = useState(null);
  const [chosen, setChosen] = useState(null);
  const e = form && form.item;
  const wOpts = data.wallets.map((w) => ({ value: w.id, label: w.name, right: peso(balance(data, w)) }));
  const cOpts = [{ value: '', label: 'Uncategorized' }, ...data.cats.map((c) => ({ value: c.id, label: c.name }))];

  const from = today();
  const to = addDays(from, 30);
  const start = data.wallets.reduce((a, w) => a + balance(data, w), 0);
  const events = data.bills
    .flatMap((b) => occurrences(b, from, to).map((d) => ({ d, b })))
    .sort((x, y) => (x.d < y.d ? -1 : 1));
  let run = start;
  const rows = events.map((x) => {
    run -= Number(x.b.amount);
    return { ...x, run };
  });
  const billsTotal = start - run;
  const low = rows.find((r) => r.run < 0);

  const save = (v) => {
    if (!(Number(v.amount) > 0)) return 'Enter an amount greater than 0.';
    if (badDate(v.next)) return 'Use the date format YYYY-MM-DD.';
    const rec = { wallet:v.wallet, name: v.name.trim(), amount: Number(v.amount), cat: v.cat, every: v.every, next: v.next };
    if (e) return patch('bills', e.id, (b) => { const { wallet, ...rest } = b; return { ...rest, ...rec }; });
    else return add('bills', rec);
  };

  const startPay = (b) => {
    if (!data.wallets.length) return setNotice('Add a wallet first.');
    setChosen(null);
    setPaying(b);
  };

  const confirmPay = async () => {
    const b = paying;
    const wallet = chosen.value;
    const next = [...data.txs, { id: 'new', type: 'expense', amount: b.amount, wallet, cat: b.cat, date: today() }];
    const over = overdraftError(data, next) || budgetError(data, next);
    if (over) return over;
    const error = await payBill(b.id, wallet);
    if (error) return error;
    setPaying(null);
    setChosen(null);
  };

  return (
    <Screen title="Bills">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ color: C.text, fontSize: 15 }}>Categories</Text>
        <TouchableOpacity onPress={() => setManaging(true)} style={{ flexDirection: 'row', alignItems: 'center' }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="options-outline" size={18} color={C.pink} />
          <Text style={{ color: C.pink, marginLeft: 6, fontSize: 15 }}>Manage</Text>
        </TouchableOpacity>
      </View>

      <Card style={{ borderRadius: 20, padding: 16 }}>
        <Text style={{ fontWeight: '500', color: C.text }}>30-day forecast</Text>
        {data.bills.length ? (
          <>
            <Text style={{ fontSize: 24, fontWeight: '800', color: run < 0 ? C.red : C.pink, marginTop: 4 }}>{peso(run)}</Text>
            <Text style={{ color: C.muted, marginTop: 2 }}>
              Total balance on {to}, after {peso(billsTotal)} in bills. Income is not included.
            </Text>
            {low ? <Text style={{ color: C.red, fontWeight: '600', marginTop: 6 }}>Your balance could go below zero on {low.d}.</Text> : null}
            {rows.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                <Text style={{ color: C.text }}>{r.d} · {r.b.name}</Text>
                <Text style={{ color: r.run < 0 ? C.red : C.muted }}>{peso(r.run)}</Text>
              </View>
            ))}
          </>
        ) : (
          <View style={{ paddingVertical: 12 }}>
            <Empty text="Add a bill to see your forecast." />
          </View>
        )}
      </Card>

      <Btn label="Add bill" onPress={() => setForm({ item: null })} />
      <View style={{ height: 12 }} />
      {data.bills.map((b) => (
        <Card key={b.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', color: C.text }}>{b.name}</Text>
            <Text style={{ fontWeight: '700', color: C.red }}>{peso(b.amount)}</Text>
          </View>
          <Text style={{ color: C.muted, marginTop: 4 }}>
            {everyLabel(b.every)} · next due {prettyDate(b.next)}
          </Text>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, alignItems: 'center' }}>
            <Btn small light label="Pay now" onPress={() => startPay(b)} />
            <TouchableOpacity onPress={() => setForm({ item: b })}>
              <Text style={{ color: C.pink, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setDeleting(b)}>
              <Text style={{ color: C.red, fontWeight: '600' }}>Delete</Text>
            </TouchableOpacity>
          </View>
        </Card>
      ))}

      <FormModal
        visible={!!form}
        title={e ? 'Edit bill' : 'New bill'}
        onClose={() => setForm(null)}
        onSubmit={save}
        fields={[
          { key: 'name', label: 'Bill', required: true, placeholder: 'e.g. Rent', initial: e ? e.name : undefined },
          { key: 'amount', label: 'Amount (₱)', number: true, required: true, initial: e ? e.amount : undefined },
          { key: 'wallet', label: 'Wallet', options:wOpts, required:true, initial:e?.wallet||wOpts[0]?.value },
          { key: 'cat', label: 'Category', options: cOpts, manage: true, initial: e ? e.cat || '' : (cOpts[1] || {}).value || '' },
          {
            key: 'every', label: 'Repeats', initial: e ? e.every : undefined,
            options: [{ value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }],
          },
          { key: 'next', label: 'Next due date', date: true, required: true, initial: e ? e.next : today() },
        ]}
      />
      <ConfirmModal
        visible={!!deleting}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        message="This bill will be removed from your forecast. Payments you already made stay in Transactions."
        onCancel={() => setDeleting(null)}
        onConfirm={() => remove('bills', deleting.id)}
      />
      <PickModal
        visible={!!paying && !chosen}
        title="Pay from"
        options={wOpts}
        onPick={(val) => setChosen(wOpts.find((o) => o.value === val) || null)}
        onCancel={() => setPaying(null)}
      />
      <ConfirmModal
        visible={!!paying && !!chosen}
        title={chosen ? `Use ${chosen.label}?` : ''}
        message={paying && chosen ? `${paying.name} (${peso(paying.amount)}) will be paid from ${chosen.label}.` : ''}
        confirmLabel="Yes"
        cancelLabel="No"
        danger={false}
        onConfirm={confirmPay}
        onCancel={() => setChosen(null)}
      />
      <CategoryModal visible={managing} onClose={() => setManaging(false)} />
      <NoticeModal visible={!!notice} title="Can't pay this bill" message={notice} onClose={() => setNotice('')} />
    </Screen>
  );
}