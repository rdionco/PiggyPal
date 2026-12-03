import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../Typography';
import { Ionicons } from '@expo/vector-icons';
import { Screen, Card, Btn, Bar, FormModal, CategoryModal, C, prettyDate } from '../ui';
import Donut, { PALETTE } from '../Donut';
import { useStore, spentInCycle, peso, badDate } from '../store';

const card = { borderRadius: 20, padding: 16 };

export default function Budgets() {
  const { data, patch, setCycle } = useStore();
  const [editing, setEditing] = useState(null);
  const [managing, setManaging] = useState(false);
  const [cycleOpen, setCycleOpen] = useState(false);

  const total = spentInCycle(data);
  const slices = data.cats
    .map((c, i) => ({ label: c.name, value: spentInCycle(data, c.id), color: PALETTE[i % PALETTE.length] }))
    .filter((x) => x.value > 0);
  const rest = total - slices.reduce((a, x) => a + x.value, 0);
  if (rest > 0.005) slices.push({ label: 'Uncategorized', value: rest, color: '#EBC3E4' });

  return (
    <Screen title="Budget">
      <Card style={card}>
        <Text style={{ fontWeight: '500', color: C.text }}>Pay cycle</Text>
        <Text style={{ color: C.muted, marginTop: 10, marginBottom: 14 }}>{prettyDate(data.cycle.start)} to {prettyDate(data.cycle.end)}</Text>
        <Btn light label="Change cycle" onPress={() => setCycleOpen(true)} />
      </Card>

      <Card style={card}>
        <Text style={{ fontWeight: '500', color: C.text, marginBottom: 16 }}>Spending this cycle</Text>
        <Donut slices={slices} />
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '500' }}>Budget categories</Text>
        <TouchableOpacity onPress={() => setManaging(true)} style={{ flexDirection: 'row', alignItems: 'center' }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="options-outline" size={18} color={C.pink} />
          <Text style={{ color: C.pink, marginLeft: 6, fontSize: 15 }}>Manage</Text>
        </TouchableOpacity>
      </View>

      {data.cats.map((c) => {
        const spent = spentInCycle(data, c.id);
        const limit = Number(c.limit || 0);
        return (
          <Card key={c.id} style={[card, { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 16, fontWeight: '500' }}>{c.name}</Text>
              <Text style={{ color: C.muted, marginTop: 6 }}>
                {peso(spent)} spent{limit ? ` of ${peso(limit)} · ${peso(limit - spent)} left` : ' · no limit set'}
              </Text>
              {limit ? <Bar warn pct={(spent / limit) * 100} over={spent > limit} /> : null}
              {limit && spent > limit ? (
                <Text style={{ color: C.red, marginTop: 6, fontWeight: '600' }}>Over budget by {peso(spent - limit)}</Text>
              ) : limit && spent / limit >= 0.8 ? (
                <Text style={{ color: C.pink, marginTop: 6, fontWeight: '600' }}>Almost at your limit</Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={() => setEditing(c)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={{ color: C.pink, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
          </Card>
        );
      })}

      <FormModal
        visible={!!editing}
        title="Edit category"
        onClose={() => setEditing(null)}
        onSubmit={(v) => patch('cats', editing.id, (c) => ({ ...c, name: v.name.trim(), limit: Number(v.limit || 0) }))}
        fields={[
          { key: 'name', label: 'Name', required: true, initial: editing ? editing.name : '' },
          { key: 'limit', label: 'Budget for this cycle (₱)', number: true, initial: editing ? editing.limit : '' },
        ]}
      />
      <FormModal
        visible={cycleOpen}
        title="Pay cycle"
        onClose={() => setCycleOpen(false)}
        onSubmit={(v) => {
          if (badDate(v.start) || badDate(v.end)) return 'Use the date format YYYY-MM-DD.';
          if (v.start > v.end) return 'Start date must be before the end date.';
          return setCycle({ start: v.start, end: v.end });
        }}
        fields={[
          { key: 'start', label: 'Start date', date: true, required: true, initial: data.cycle.start },
          { key: 'end', label: 'End date', date: true, required: true, initial: data.cycle.end },
        ]}
      />
      <CategoryModal visible={managing} onClose={() => setManaging(false)} />
    </Screen>
  );
}