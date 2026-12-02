import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../Typography';
import { Screen, Card, Btn, Bar, Empty, FormModal, ConfirmModal, C } from '../ui';
import { useStore, balance, minBalance, cycleInfo, spentInCycle, paid, daysUntil, peso } from '../store';

const when = (n) =>
  n < 0 ? `overdue by ${-n} day${n < -1 ? 's' : ''}` : n === 0 ? 'due today' : `due in ${n} day${n > 1 ? 's' : ''}`;

export default function Home() {
  const { data, add, patch, remove } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const used = (id) => data.txs.some((t) => t.wallet === id || t.to === id);
  const total = data.wallets.reduce((a, w) => a + balance(data, w), 0);
  const ci = cycleInfo(data);

  const alerts = [
    ...data.cats
      .filter((c) => Number(c.limit) > 0 && spentInCycle(data, c.id) > Number(c.limit))
      .map((c) => `${c.name} is over budget by ${peso(spentInCycle(data, c.id) - c.limit)}.`),
    ...data.debts
      .filter((d) => d.due && paid(d) < d.amount && daysUntil(d.due) <= 7)
      .map(
        (d) =>
          `${d.kind === 'lent' ? `${d.person} owes you` : `You owe ${d.person}`} ${peso(d.amount - paid(d))}, ${when(daysUntil(d.due))}.`
      ),
    ...data.bills.filter((b) => daysUntil(b.next) <= 3).map((b) => `${b.name} (${peso(b.amount)}) is ${when(daysUntil(b.next))}.`),
  ];

  const saveWallet = (v) => {
    if (Number(v.start || 0) < 0) return "Starting balance can't be negative.";
    if (data.wallets.some((w) => w.name.toLowerCase() === v.name.trim().toLowerCase()))
      return 'You already have a wallet with that name.';
    add('wallets', { name: v.name.trim(), start: Number(v.start || 0) });
  };

  return (
    <Screen title="Wallets">
      <Card style={{ backgroundColor: C.tint, borderColor: C.tint }}>
        <Text style={{ color: C.muted }}>Total balance</Text>
        <Text style={{ color: C.text, fontSize: 32, fontWeight: '800', marginTop: 4 }}>{peso(total)}</Text>
      </Card>

      {alerts.length ? (
        <Card style={{ backgroundColor: C.expenseBg, borderColor: C.line }}>
          <Text style={{ fontWeight: '700', color: C.red, marginBottom: 4 }}>Heads up</Text>
          {alerts.map((a, i) => (
            <Text key={i} style={{ color: C.text, marginTop: 4 }}>• {a}</Text>
          ))}
        </Card>
      ) : null}

      <Card>
        <Text style={{ fontWeight: '700', color: C.text }}>Safe to spend per day</Text>
        {ci.limit > 0 ? (
          <>
            <Text style={{ fontSize: 26, fontWeight: '800', color: C.pink, marginTop: 4 }}>{peso(ci.perDay)}</Text>
            <Text style={{ color: C.muted, marginTop: 2 }}>
              {peso(Math.max(0, ci.remaining))} left for {ci.days} day{ci.days > 1 ? 's' : ''} ({data.cycle.start} to {data.cycle.end})
            </Text>
            <Bar warn pct={(ci.spent / ci.limit) * 100} over={ci.spent > ci.limit} />
          </>
        ) : (
          <Empty text="Set category budgets in the Budget tab to see this." />
        )}
      </Card>

      <Text style={{ fontWeight: '800', fontSize: 18, color: C.text, marginVertical: 8 }}>Wallets</Text>
      {data.wallets.length === 0 ? <Empty text="No wallets yet." /> : null}
      {data.wallets.map((w) => (
        <Card key={w.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: C.text }}>{w.name}</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{peso(balance(data, w))}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
            <TouchableOpacity onPress={() => setEditing(w)}>
              <Text style={{ color: C.pink, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
            {!used(w.id) && w.name.trim().toLowerCase() !== 'cash' ? (
              <TouchableOpacity onPress={() => setDeleting(w)}>
                <Text style={{ color: C.red, fontWeight: '600' }}>Delete</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Card>
      ))}
      <Btn label="Add wallet" onPress={() => setOpen(true)} />

      <FormModal
        visible={open}
        title="New wallet"
        onClose={() => setOpen(false)}
        onSubmit={saveWallet}
        fields={[
          { key: 'name', label: 'Name', required: true, placeholder: 'e.g. Bank 1' },
          { key: 'start', label: 'Starting balance (₱)', number: true, initial: '0.00' },
        ]}
      />
      <FormModal
        visible={!!editing}
        title={editing ? `Edit ${editing.name}` : ''}
        onClose={() => setEditing(null)}
        onSubmit={(v) => {
          if (Number(v.balance) < 0) return "Balance can't be negative.";
          if (data.wallets.some((w) => w.id !== editing.id && w.name.toLowerCase() === v.name.trim().toLowerCase()))
            return 'You already have a wallet with that name.';
          const fromTxs = balance(data, editing) - Number(editing.start || 0);
          const newStart = Number(v.balance) - fromTxs;
          const before = minBalance(data, editing);
          const after = minBalance(data, editing, data.txs, newStart);
          if (after.min < -0.005 && after.min < before.min - 0.005)
            return `That balance doesn't fit this wallet's history: it would drop below ${peso(0)}${after.date ? ` on ${after.date}` : ''}.`;
          patch('wallets', editing.id, (w) => ({ ...w, name: v.name.trim(), start: newStart }));
        }}
        fields={[
          { key: 'name', label: 'Name', required: true, initial: editing ? editing.name : '' },
          { key: 'balance', label: 'Current balance (₱)', number: true, required: true, initial: editing ? balance(data, editing).toFixed(2) : '0.00' },
        ]}
      />
      <ConfirmModal
        visible={!!deleting}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        message="This wallet will be removed and can't be recovered."
        onCancel={() => setDeleting(null)}
        onConfirm={() => remove('wallets', deleting.id)}
      />
    </Screen>
  );
}