import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { C } from './ui';
import { peso } from './store';

export const PALETTE = ['#E830D2', '#FF9800', '#A9C023', '#EBC3E4', '#93000A', '#FFE1FA', '#7D6279'];

export default function Donut({ slices, size = 170 }) {
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((a, x) => a + x.value, 0);
  let acc = 0;
  return (
    <View>
      <View style={{ alignSelf: 'center', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.tint} strokeWidth={24} fill="none" />
            {slices.map((x, i) => {
              const len = total ? (x.value / total) * c : 0;
              const el = (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={x.color}
                  strokeWidth={24}
                  fill="none"
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-acc}
                />
              );
              acc += len;
              return el;
            })}
          </G>
        </Svg>
        <View style={{ position: 'absolute', alignItems: 'center' }}>
          <Text style={{ color: C.muted, fontSize: 12 }}>Spent</Text>
          <Text style={{ fontWeight: '800', color: C.text, fontSize: 16 }}>{peso(total)}</Text>
        </View>
      </View>
      <View style={{ marginTop: 14 }}>
        {slices.map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: x.color, marginRight: 8 }} />
            <Text style={{ flex: 1, color: C.text }}>{x.label}</Text>
            <Text style={{ color: C.muted }}>
              {peso(x.value)} · {Math.round((x.value / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}