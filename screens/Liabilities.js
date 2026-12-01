import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../Typography';
import { Screen, Card, Btn, Bar, Empty, FormModal, C } from '../ui';
import { useStore, paid, peso, today, badDate, daysUntil, overdraftError, balance, PLANS, suggestedInstallment } from '../store';

const status = (d) => (paid(d) >= d.amount ? 'Settled' : paid(d) > 0 ? 'Partial' : 'Open');
const left = (d) => d.amount - paid(d);
const card = { borderRadius: 20, padding: 16 };

export default function Liabilities() {
  const { data, add, patch, remove, removeTxsBy } = useStore();
  const [newOpen, setNewOpen] = useState(false);
  const [payFor, setPayFor] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const wOpts = data.wallets.map((w) => ({ value: w.id, label: w.name, right: peso(balance(data, w)) }));
  const planErr = (v) => (v.plan !== 'flexible' && !v.due ? 'Pick a due date for a fixed payment plan.' : null);
  const sum = (kind) => data.debts.filter((d) => d.kind === kind).reduce((a, d) => a + left(d), 0);

  const groups = {};
  data.debts.forEach((d) => {
    const k = d.person.trim().toLowerCase();
    (groups[k] = groups[k] || { person: d.person, items: [] }).items.push(d);
  });

  const dueText = (d) => {
    if (!d.due || status(d) === 'Settled') return null;
    const n = daysUntil(d.due);
    return n < 0 ? `Overdue by ${-n} day${n < -1 ? 's' : ''}` : n === 0 ? 'Due today' : n <= 7 ? `Due in ${n} day${n > 1 ? 's' : ''}` : `Due ${d.due}`;
  };

  const create = (v) => {
    if (!v.wallet) return 'Add a wallet first.';
    if (v.due && badDate(v.due)) return 'Use the date format YYYY-MM-DD.';
    const planProblem = planErr(v);
    if (planProblem) return planProblem;
    if (v.plan !== 'flexible' && v.due < today()) return 'The due date for a fixed plan must be today or later.';
    const amount = Number(v.amount);
    if (!(amount > 0)) return 'Enter an amount greater than 0.';
    const txType = v.kind === 'lent' ? 'out' : 'in';
    const over = overdraftError(data, [...data.txs, { id: 'new', type: txType, amount, wallet: v.wallet }]);
    if (over) return over;
    const id = add('debts', { person: v.person.trim(), kind: v.kind, amount, due: v.due, plan: v.plan || 'flexible', payments: [] });
    add('txs', { type: txType, amount, wallet: v.wallet, note: `Liability: ${v.person.trim()}`, date: today(), debtId: id });
  };

  const pay = (v) => {
    const amount = Number(v.amount);
    if (!(amount > 0)) return 'Enter an amount greater than 0.';
    if (amount > left(payFor)) return `That is more than the ${peso(left(payFor))} left.`;
    if (badDate(v.date)) return 'Use the date format YYYY-MM-DD.';
    const payType = payFor.kind === 'lent' ? 'in' : 'out';
    const over = overdraftError(data, [...data.txs, { id: 'new', type: payType, amount, wallet: v.wallet }]);
    if (over) return over;
    patch('debts', payFor.id, (d) => ({ ...d, payments: [...d.payments, { amount, date: v.date }] }));
    add('txs', { type: payType, amount, wallet: v.wallet, note: `Liability payment: ${payFor.person}`, date: v.date, debtId: payFor.id });
  };

  return (
    <Screen title="Liabilities">
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={[card, { flex: 1 }]}>
          <Text style={{ color: C.muted, fontSize: 13 }}>Owed to you</Text>
          <Text style={{ fontWeight: '700', fontSize: 20, color: C.green, marginTop: 10 }}>{peso(sum('lent'))}</Text>
        </Card>
        <Card style={[card, { flex: 1 }]}>
          <Text style={{ color: C.muted, fontSize: 13 }}>You owe</Text>
          <Text style={{ fontWeight: '700', fontSize: 20, color: C.red, marginTop: 10 }}>{peso(sum('borrowed'))}</Text>
        </Card>
      </View>
      <Btn label="Add Liability" onPress={() => setNewOpen(true)} />
      <View style={{ height: 12 }} />
      {data.debts.length === 0 ? <Empty text="No liabilities recorded." /> : null}

      {Object.keys(groups).map((k) => {
        const g = groups[k];
        const net = g.items.reduce((a, d) => a + (d.kind === 'lent' ? left(d) : -left(d)), 0);
        return (
          <Card key={k} style={card}>
            <Text style={{ fontSize: 16, color: C.text }}>{g.person}</Text>
            <Text style={{ color: net > 0 ? C.green : net < 0 ? C.red : C.muted, fontSize: 13, marginTop: 6 }}>
              {net > 0 ? `Owed to you ${peso(net)}` : net < 0 ? `You owe ${peso(-net)}` : 'All settled'}
            </Text>
            {g.items.map((d) => {
              const lent = d.kind === 'lent';
              const sg = suggestedInstallment(d);
              const pct = d.amount > 0 ? Math.round((paid(d) / d.amount) * 100) : 0;
              return (
                <View key={d.id} style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 10, paddingTop: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: C.text, fontSize: 13 }}>{lent ? 'You lent' : 'You borrowed'} {peso(d.amount)}</Text>
                    <Text style={{ color: status(d) === 'Settled' ? C.green : C.muted, fontSize: 13 }}>{status(d)}</Text>
                  </View>
                  <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>{peso(paid(d))} {lent ? 'received' : 'paid'} of {peso(d.amount)}</Text>
                  <Bar pct={pct} />
                  <Text style={{ color: C.green, fontSize: 13, marginTop: 10 }}>{pct}% repaid · {peso(left(d))} left</Text>
                  {d.due ? <Text style={{ color: C.muted, fontSize: 13, marginTop: 8 }}>Due: {d.due}</Text> : null}
                  {sg ? (
                    <Text style={{ color: C.green, fontWeight: '600', fontSize: 16, marginTop: 4 }}>
                      {lent ? 'Receive' : 'Pay'} {peso(sg.amount)} per {sg.word}
                    </Text>
                  ) : null}
                  {dueText(d) && daysUntil(d.due) <= 7 ? <Text style={{ color: C.red, fontWeight: '600', fontSize: 13, marginTop: 4 }}>{dueText(d)}</Text> : null}
                  <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, alignItems: 'center' }}>
                    {status(d) !== 'Settled' ? <Btn small light label={lent ? 'Receive payment' : 'Make payment'} onPress={() => setPayFor(d)} /> : null}
                    <TouchableOpacity onPress={() => setEditing(d)}><Text style={{ color: C.green, fontSize: 13 }}>Edit</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => setDeleting(d)}><Text style={{ color: C.red, fontSize: 13, fontWeight: '600' }}>Delete</Text></TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </Card>
        );
      })}

      <FormModal
        visible={newOpen}
        title="New liability"
        onClose={() => setNewOpen(false)}
        onSubmit={create}
        fields={[
          { key: 'kind', label: 'Type', options: [{ value: 'lent', label: 'I lent' }, { value: 'borrowed', label: 'I borrowed' }] },
          { key: 'person', label: 'Person', required: true },
          { key: 'amount', label: 'Amount (₱)', number: true, required: true },
          { key: 'wallet', label: (v) => (v.kind === 'borrowed' ? 'Receive into wallet' : 'Lend from wallet'), options: wOpts, select: true },
          { key: 'due', label: 'Due date (required for fixed plans)', date: true },
          { key: 'plan', label: 'Payment plan', options: PLANS, select: true, outlined: true, initial: 'flexible', hint: 'Suggested installments are recalculated after each payment.' },
        ]}
      />
      <FormModal
        visible={!!payFor}
        title={payFor ? `Payment: ${payFor.person}` : ''}
        onClose={() => setPayFor(null)}
        onSubmit={pay}
        fields={[
          {
            key: 'amount', label: 'Amount (₱)', number: true, required: true,
            initial: payFor && suggestedInstallment(payFor) ? Math.min(left(payFor), Math.round(suggestedInstallment(payFor).amount * 100) / 100) : undefined,
          },
          { key: 'wallet', label: payFor && payFor.kind === 'borrowed' ? 'Pay from wallet' : 'Receive into wallet', options: wOpts, select: true },
          { key: 'date', label: 'Date', date: true, required: true, initial: today() },
        ]}
      />
      <FormModal
        visible={!!editing}
        title="Edit liability"
        onClose={() => setEditing(null)}
        onSubmit={(v) => {
          if (v.due && badDate(v.due)) return 'Use the date format YYYY-MM-DD.';
          const planProblem = planErr(v);
          if (planProblem) return planProblem;
          patch('debts', editing.id, (d) => ({ ...d, person: v.person.trim(), due: v.due, plan: v.plan }));
        }}
        fields={[
          { key: 'person', label: 'Person', required: true, initial: editing ? editing.person : '' },
          { key: 'due', label: 'Due date (required for fixed plans)', date: true, initial: editing ? editing.due || '' : '' },
          { key: 'plan', label: 'Payment plan', options: PLANS, select: true, outlined: true, initial: editing ? editing.plan || 'flexible' : 'flexible', hint: 'Suggested installments are recalculated after each payment.' },
        ]}
      />
      <FormModal
        visible={!!deleting}
        title={deleting ? `Delete liability with ${deleting.person}?` : ''}
        submitLabel="Delete"
        onClose={() => setDeleting(null)}
        onSubmit={(v) => {
          if (v.txs === 'remove') {
            const over = overdraftError(data, data.txs.filter((t) => t.debtId !== deleting.id), 'remove');
            if (over) return over;
          }
          remove('debts', deleting.id);
          if (v.txs === 'remove') removeTxsBy('debtId', deleting.id);
        }}
        fields={[
          { key: 'txs', label: 'Wallet transactions linked to it', options: [{ value: 'remove', label: 'Remove them' }, { value: 'keep', label: 'Keep them' }] },
        ]}
      />
    </Screen>
  );
}