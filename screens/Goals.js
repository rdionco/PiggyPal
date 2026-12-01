import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../Typography';
import { Screen, Card, Btn, Bar, Empty, FormModal, C } from '../ui';
import { useStore, peso, today, badDate, overdraftError, balance } from '../store';

export default function Goals() {
  const { data, add, patch, remove, removeTxsBy } = useStore();
  const [newOpen, setNewOpen] = useState(false);
  const [putIn, setPutIn] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const wOpts = data.wallets.map((w) => ({ value: w.id, label: w.name, right: peso(balance(data, w)) }));

  const create = (v) => {
    if (badDate(v.date)) return 'Use the date format YYYY-MM-DD.';
    if (!(Number(v.target) > 0)) return 'Target must be greater than 0.';
    add('goals', { name: v.name.trim(), target: Number(v.target), date: v.date, saved: 0 });
  };

  const addSavings = (v) => {
    if (!v.wallet) return 'Add a wallet first.';
    const amount = Number(v.amount);
    if (!(amount > 0)) return 'Enter an amount greater than 0.';
    const over = overdraftError(data, [...data.txs, { id: 'new', type: 'out', amount, wallet: v.wallet }]);
    if (over) return over;
    patch('goals', putIn.id, (g) => ({ ...g, saved: g.saved + amount }));
    add('txs', { type: 'out', amount, wallet: v.wallet, note: `Savings: ${putIn.name}`, date: today(), goalId: putIn.id });
  };

  const perWeek = (g) => {
    const weeks = Math.max(1, Math.ceil((new Date(g.date) - new Date(today())) / (7 * 864e5)));
    return Math.max(0, g.target - g.saved) / weeks;
  };

  return (
    <Screen title="Savings goals">
      <Btn label="New goal" onPress={() => setNewOpen(true)} />
      {data.goals.length === 0 ? <Empty text="No goals yet. Set a target and a date." /> : null}
      {data.goals.map((g) => (
        <Card key={g.id} style={{ marginTop: 12 }}>
          <Text style={{ fontWeight: '700', color: C.text, fontSize: 16 }}>{g.name}</Text>
          <Text style={{ color: C.muted, marginTop: 4 }}>{peso(g.saved)} of {peso(g.target)} by {g.date}</Text>
          <Bar pct={(g.saved / g.target) * 100} />
          <Text style={{ color: C.green, fontWeight: '600', marginTop: 8 }}>
            {g.saved >= g.target ? 'Goal reached' : `Save ${peso(perWeek(g))} per week`}
          </Text>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, alignItems: 'center' }}>
            {g.saved < g.target ? <Btn small light label="Add Savings" onPress={() => setPutIn(g)} /> : null}
            <TouchableOpacity onPress={() => setEditing(g)}><Text style={{ color: C.green, fontWeight: '600' }}>Edit</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setDeleting(g)}><Text style={{ color: C.red, fontWeight: '600' }}>Delete</Text></TouchableOpacity>
          </View>
        </Card>
      ))}

      <FormModal
        visible={newOpen}
        title="New goal"
        onClose={() => setNewOpen(false)}
        onSubmit={create}
        fields={[
          { key: 'name', label: 'Goal', required: true, placeholder: 'e.g. Laptop' },
          { key: 'target', label: 'Target amount (₱)', number: true, required: true },
          { key: 'date', label: 'Target date', date: true, required: true, initial: today() },
        ]}
      />
      <FormModal
        visible={!!putIn}
        title={putIn ? `Add Savings to ${putIn.name}` : ''}
        onClose={() => setPutIn(null)}
        onSubmit={addSavings}
        fields={[
          { key: 'amount', label: 'Amount (₱)', number: true, required: true },
          { key: 'wallet', label: 'From wallet', options: wOpts, select: true },
        ]}
      />
      <FormModal
        visible={!!editing}
        title="Edit goal"
        onClose={() => setEditing(null)}
        onSubmit={(v) => {
          if (badDate(v.date)) return 'Use the date format YYYY-MM-DD.';
          if (!(Number(v.target) > 0)) return 'Target must be greater than 0.';
          patch('goals', editing.id, (g) => ({ ...g, name: v.name.trim(), target: Number(v.target), date: v.date }));
        }}
        fields={[
          { key: 'name', label: 'Goal', required: true, initial: editing ? editing.name : '' },
          { key: 'target', label: 'Target amount (₱)', number: true, required: true, initial: editing ? editing.target : '' },
          { key: 'date', label: 'Target date', date: true, required: true, initial: editing ? editing.date : '' },
        ]}
      />
      <FormModal
        visible={!!deleting}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        submitLabel="Delete"
        onClose={() => setDeleting(null)}
        onSubmit={(v) => {
          remove('goals', deleting.id);
          if (v.txs === 'remove') removeTxsBy('goalId', deleting.id);
        }}
        fields={[
          { key: 'txs', label: 'Wallet transactions linked to it', options: [{ value: 'remove', label: 'Remove them' }, { value: 'keep', label: 'Keep them' }] },
        ]}
      />
    </Screen>
  );
}