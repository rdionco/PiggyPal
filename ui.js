import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, ScrollView, Modal, StyleSheet, Platform, StatusBar, KeyboardAvoidingView, useWindowDimensions } from 'react-native';
import { Text, TextInput } from './Typography';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useStore, today } from './store';

const blush = '#FFF5FD';
const pink = '#BF567D';
const orange = '#FF9800';
const softPink = '#FFE1FA';
const lightPink = '#FCE3F8';
const outline = '#EBC3E4';
const expenseBg = '#FFDAD6';
const expenseFg = '#93000A';
const incomeBg = '#A9C023';
const incomeFg = '#1B2000';

export const C = {
  blush, pink, orange, softPink, lightPink, outline, expenseBg, expenseFg, incomeBg, incomeFg,
  bg: blush, tint: lightPink, line: outline, red: expenseFg,
  white: '#FFFFFF', text: '#2A1427', muted: '#7D6279',
};

const topPad = Platform.select({ ios: 54, android: (StatusBar.currentHeight || 24) + 8, default: 20 });

export const MenuCtx = React.createContext({});

export function Screen({ title, right, fab, fill, children }) {
  const mobile = useWindowDimensions().width < 768;
  return (
    <View style={s.flex}>
      <View style={[s.header, mobile && { paddingTop: 12 }]}>
        <Text style={s.title}>{title}</Text>
        {right}
      </View>
      <ScrollView contentContainerStyle={[s.body, fill && s.bodyFill]} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {fab ? (
        <View style={s.fabWrap} pointerEvents="box-none">
          <TouchableOpacity onPress={fab.onPress} activeOpacity={0.9} style={s.fab}>
            <Ionicons name="add" size={22} color={C.white} />
            <Text style={s.fabText}>{fab.label}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export const Btn = ({ label, onPress, light, small, accent, danger, disabled }) => (
  <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={0.85} style={[s.btn, light && s.btnLight, accent && s.btnAccent, danger && s.btnDanger, small && s.btnSmall, disabled && s.btnDisabled]}>
    <Text style={[s.btnText, light && { color: C.pink }, accent && { color: C.white }, disabled && { color: '#9E9E9E' }]}>{label}</Text>
  </TouchableOpacity>
);

export const Bar = ({ pct, over, warn }) => (
  <View style={s.bar}>
    <View style={[s.barFill, { width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: over ? C.red : warn && pct >= 80 ? C.orange : C.pink }]} />
  </View>
);

export const Empty = ({ text }) => <Text style={s.empty}>{text}</Text>;

function CategoryManager({ onBack }) {
  const store = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [err, setErr] = useState('');
  if (!store) return null;
  const { data, add, patch, remove } = store;

  const dupe = (n, id) => data.cats.some((c) => c.id !== id && c.name.toLowerCase() === n.toLowerCase());

  const addCat = async () => {
    const n = name.trim();
    if (!n) return setErr('Enter a category name.');
    if (dupe(n)) return setErr('That category already exists.');
    const bad=await add('cats', { name: n, limit: 0 }); if(bad)return setErr(bad);
    setName('');
    setAdding(false);
    setErr('');
  };

  const saveEdit = async () => {
    const n = edit.text.trim();
    if (!n) return setErr('Enter a category name.');
    if (dupe(n, edit.id)) return setErr('That category already exists.');
    const bad=await patch('cats', edit.id, (c) => ({ ...c, name: n })); if(bad)return setErr(bad);
    setEdit(null);
    setErr('');
  };

  const row = { backgroundColor: C.tint, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 10 };
  const field = [s.input, { flex: 1, height: 42, backgroundColor: C.white }];
  const slop = { top: 10, bottom: 10, left: 10, right: 10 };

  return (
    <View style={{ flexShrink: 1 }}>
      <Text style={s.sheetTitle}>Manage categories</Text>
      <Text style={{ color: C.text, fontSize: 15, marginTop: 6, marginBottom: 14 }}>Manage your shared categories.</Text>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
        {data.cats.length === 0 && !adding ? <Text style={s.empty}>No categories yet.</Text> : null}
        {data.cats.map((c) => (
          <View key={c.id} style={row}>
            {edit && edit.id === c.id ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <TextInput style={field} value={edit.text} onChangeText={(t) => setEdit({ ...edit, text: t })} onSubmitEditing={saveEdit} autoFocus />
                <TouchableOpacity onPress={saveEdit} hitSlop={slop}><MaterialIcons name="check" size={26} color={C.pink} /></TouchableOpacity>
                <TouchableOpacity onPress={() => { setEdit(null); setErr(''); }} hitSlop={slop}><MaterialIcons name="close" size={26} color={C.muted} /></TouchableOpacity>
              </View>
            ) : del === c.id ? (
              <View>
                <Text style={{ color: C.text }}>Delete {c.name}? Its transactions will show as Uncategorized.</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  <Btn small danger label="Delete" onPress={async () => { const bad=await remove('cats', c.id); if(bad)return setErr(bad); setDel(null); }} />
                  <Btn small light label="Cancel" onPress={() => setDel(null)} />
                </View>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="label-outline" size={26} color={C.pink} />
                <Text style={{ flex: 1, color: C.text, fontSize: 18, marginLeft: 14 }}>{c.name}</Text>
                <TouchableOpacity onPress={() => { setEdit({ id: c.id, text: c.name }); setDel(null); setAdding(false); setErr(''); }} hitSlop={slop} style={{ marginRight: 20 }}>
                  <MaterialIcons name="edit" size={24} color={C.pink} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setDel(c.id); setEdit(null); setAdding(false); setErr(''); }} hitSlop={slop}>
                  <MaterialIcons name="delete-outline" size={26} color={C.red} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}
        {adding ? (
          <View style={[row, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <TextInput style={field} value={name} onChangeText={setName} placeholder="Category name" placeholderTextColor="#B08AAA" onSubmitEditing={addCat} autoFocus />
            <TouchableOpacity onPress={addCat} hitSlop={slop}><MaterialIcons name="check" size={26} color={C.pink} /></TouchableOpacity>
            <TouchableOpacity onPress={() => { setAdding(false); setName(''); setErr(''); }} hitSlop={slop}><MaterialIcons name="close" size={26} color={C.muted} /></TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
      {err ? <Text style={s.err}>{err}</Text> : null}
      <View style={{ marginTop: 8 }}>
        <Btn label="Add category" onPress={() => { setAdding(true); setEdit(null); setDel(null); setErr(''); }} />
      </View>
      <View style={{ marginTop: 10 }}><Btn light label="Done" onPress={onBack} /></View>
    </View>
  );
}

export function CategoryModal({ visible, onClose }) {
  const mobile = useWindowDimensions().width < 768;
  return (
    <Modal visible={visible} transparent animationType={mobile ? 'slide' : 'fade'} onRequestClose={onClose}>
      <View style={[s.dialogOverlay, mobile && s.mobileOverlay]}>
        <View style={[s.dialogBox, { maxHeight: '88%', maxWidth: 480 }, mobile && s.mobileSheet]}>
          <CategoryManager onBack={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const prettyDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return iso || '';
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
};

function CalendarPicker({ value, required, onPick, onClear, onCancel }) {
  const start = /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value : today();
  const [y0, m0] = start.split('-').map(Number);
  const [cur, setCur] = useState({ y: y0, m: m0 - 1 });
  const t = today();
  const first = new Date(cur.y, cur.m, 1).getDay();
  const total = new Date(cur.y, cur.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= total; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const iso = (d) => `${cur.y}-${String(cur.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const shift = (n) => {
    const d = new Date(cur.y, cur.m + n, 1);
    setCur({ y: d.getFullYear(), m: d.getMonth() });
  };
  const slop = { top: 10, bottom: 10, left: 10, right: 10 };

  return (
    <View style={{ flexShrink: 1 }}>
      <Text style={s.sheetTitle}>Pick a date</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 8 }}>
        <TouchableOpacity onPress={() => shift(-1)} hitSlop={slop}><Ionicons name="chevron-back" size={24} color={C.pink} /></TouchableOpacity>
        <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>{MONTHS[cur.m]} {cur.y}</Text>
        <TouchableOpacity onPress={() => shift(1)} hitSlop={slop}><Ionicons name="chevron-forward" size={24} color={C.pink} /></TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', color: C.muted, fontWeight: '600' }}>{w}</Text>
        ))}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row' }}>
          {r.map((d, ci) => {
            if (!d) return <View key={ci} style={{ flex: 1, height: 42 }} />;
            const on = iso(d) === value;
            const isToday = iso(d) === t;
            return (
              <TouchableOpacity key={ci} onPress={() => onPick(iso(d))} style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' }}>
                <View style={[
                  { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
                  isToday && !on && { borderWidth: 1.5, borderColor: C.pink },
                  on && { backgroundColor: C.pink },
                ]}>
                  <Text style={{ color: on ? C.white : C.text, fontWeight: on || isToday ? '700' : '400' }}>{d}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <View style={{ flex: 1 }}><Btn light label="Cancel" onPress={onCancel} /></View>
        <View style={{ flex: 1 }}><Btn label="Today" onPress={() => onPick(t)} /></View>
      </View>
    </View>
  );
}

function SelectList({ title, options, value, onPick, onCancel, bordered }) {
  return (
    <View style={{ flexShrink: 1 }}>
      <Text style={s.sheetTitle}>{title}</Text>
      <ScrollView style={{ marginTop: 8 }}>
        {options.map((o) => (
          <TouchableOpacity key={o.value} onPress={() => onPick(o.value)} style={[s.selRow, bordered && { borderWidth: 1.5, borderColor: C.line, marginBottom: 8 }, o.value === value && { backgroundColor: C.tint }]}>
            <Text style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: o.value === value ? '700' : '400' }}>{o.label}</Text>
            {o.right ? <Text style={{ color: C.pink, fontWeight: '700' }}>{o.right}</Text> : null}
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={{ marginTop: 12 }}><Btn light label="Cancel" onPress={onCancel} /></View>
    </View>
  );
}

export function FormModal({ visible, title, message, danger, fields, onSubmit, onClose, submitLabel = 'Save', requireFilled }) {
  const mobile = useWindowDimensions().width < 768;
  const [v, setV] = useState({});
  const [err, setErr] = useState('');
  const [managing, setManaging] = useState(false);
  const [picking, setPicking] = useState(null);
  const [showPw, setShowPw] = useState({});

  useEffect(() => {
    if (visible) {
      setShowPw({});
      setManaging(false);
      setPicking(null);
      const init = {};
      fields.forEach((f) => {
        init[f.key] =
          f.initial !== undefined ? String(f.initial) : f.options && f.options.length ? f.options[0].value : '';
      });
      setV(init);
      setErr('');
    }
  }, [visible]);

  useEffect(() => {
    if (managing) return;
    setV((cur) => {
      const next = { ...cur };
      let changed = false;
      fields.forEach((f) => {
        if (f.options && cur[f.key] !== undefined && cur[f.key] !== '' && !f.options.some((o) => o.value === cur[f.key])) {
          next[f.key] = f.options[0] ? f.options[0].value : '';
          changed = true;
        }
      });
      return changed ? next : cur;
    });
  }, [managing]);

  const lab = (f) => (typeof f.label === 'function' ? f.label(v) : f.label);
  const optsOf = (f) => {
    if (!f.options) return f.options;
    const ex = f.exclude ? f.exclude(v) : [];
    return ex.length ? f.options.filter((o) => !ex.includes(o.value)) : f.options;
  };

  useEffect(() => {
    setV((cur) => {
      const next = { ...cur };
      let changed = false;
      fields.forEach((f) => {
        if (!f.exclude || !f.options) return;
        const ex = f.exclude(cur);
        if (ex.includes(cur[f.key])) {
          const ok = f.options.find((o) => !ex.includes(o.value));
          next[f.key] = ok ? ok.value : '';
          changed = true;
        }
      });
      return changed ? next : cur;
    });
  }, [v]);
  const pf = picking ? fields.find((x) => x.key === picking.key) : null;
  const isOpen = (f) => !!picking && picking.kind === 'dropdown' && picking.key === f.key;

  const blocked = !!requireFilled && fields.some((f) => (!f.show || f.show(v)) && f.required && (v[f.key] === '' || v[f.key] === undefined));

  const submit = async () => {
    for (const f of fields) {
      if (f.show && !f.show(v)) continue;
      const val = v[f.key];
      if (f.required && (val === '' || val === undefined)) return setErr(`${lab(f)} is required.`);
      if (f.number && val !== '' && !isFinite(Number(val))) return setErr(`${lab(f)} must be a number.`);
    }
    const out = await onSubmit(v);
    if (out) return setErr(out);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType={mobile ? "slide" : "fade"} onRequestClose={onClose}>
      <KeyboardAvoidingView style={[s.dialogOverlay, mobile && s.mobileOverlay]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[s.dialogBox, { maxHeight: '88%', maxWidth: 480 }, mobile && s.mobileSheet]}>
          {managing ? <CategoryManager onBack={() => setManaging(false)} /> : null}
          {pf && picking.kind === 'select' ? (
            <SelectList
              title={lab(pf)}
              options={optsOf(pf)}
              value={v[pf.key]}
              onPick={(val) => { setV({ ...v, [pf.key]: val }); setPicking(null); }}
              onCancel={() => setPicking(null)}
            />
          ) : null}
          {pf && picking.kind === 'date' ? (
            <CalendarPicker
              value={v[pf.key]}
              required={!!pf.required}
              onPick={(val) => { setV({ ...v, [pf.key]: val }); setPicking(null); }}
              onClear={() => { setV({ ...v, [pf.key]: '' }); setPicking(null); }}
              onCancel={() => setPicking(null)}
            />
          ) : null}
          <View style={{ flexShrink: 1, display: managing || (picking && picking.kind !== 'dropdown') ? 'none' : 'flex' }}>
          <Text style={s.sheetTitle}>{title}</Text>
          {message ? <Text style={{ color: C.muted, marginTop: 6 }}>{message}</Text> : null}
          <ScrollView keyboardShouldPersistTaps="handled">
            {fields.map((f) =>
              f.show && !f.show(v) ? null : (
                <View key={f.key} style={isOpen(f) ? { zIndex: 20 } : null}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <Text style={s.label}>{lab(f)}</Text>
                    {f.manage ? (
                      <TouchableOpacity
                        onPress={() => setManaging(true)}
                        style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: 8 }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons name="options-outline" size={18} color={C.pink} />
                        <Text style={{ color: C.pink, marginLeft: 6, fontSize: 15 }}>Manage</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  {f.date ? (
                    <TouchableOpacity style={[s.input, s.pickRow]} onPress={() => setPicking({ key: f.key, kind: 'date' })}>
                      <Text style={{ flex: 1, fontSize: 16, color: v[f.key] ? C.text : '#B08AAA' }}>
                        {v[f.key] ? prettyDate(v[f.key]) : 'Pick a date'}
                      </Text>
                      <Ionicons name="calendar-outline" size={22} color={C.pink} />
                    </TouchableOpacity>
                  ) : f.select && optsOf(f) && optsOf(f).length ? (
                    <View>
                      <TouchableOpacity
                        style={[s.input, s.pickRow, f.outlined && { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.text }]}
                        onPress={() => setPicking(f.dropdown ? (isOpen(f) ? null : { key: f.key, kind: 'dropdown' }) : { key: f.key, kind: 'select' })}
                      >
                        <Text style={{ flex: 1, fontSize: 16, color: C.text }}>
                          {(optsOf(f).find((o) => o.value === v[f.key]) || {}).label || 'Choose'}
                        </Text>
                        {(optsOf(f).find((o) => o.value === v[f.key]) || {}).right ? (
                          <Text style={{ color: C.pink, fontWeight: '700', fontSize: 16, marginRight: 10 }}>
                            {(optsOf(f).find((o) => o.value === v[f.key]) || {}).right}
                          </Text>
                        ) : null}
                        <Ionicons name="caret-down" size={16} color={C.muted} />
                      </TouchableOpacity>
                      {isOpen(f) ? (
                        <View style={s.dropdown}>
                          {optsOf(f).map((o) => (
                            <TouchableOpacity
                              key={o.value}
                              onPress={() => { setV({ ...v, [f.key]: o.value }); setPicking(null); }}
                              style={s.dropRow}
                            >
                              <Text style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: o.value === v[f.key] ? '700' : '400' }}>{o.label}</Text>
                              {o.right ? <Text style={{ color: C.pink, fontWeight: '700', fontSize: 16 }}>{o.right}</Text> : null}
                            </TouchableOpacity>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  ) : f.options ? (
                    optsOf(f).length ? (
                      <View style={s.chips}>
                        {optsOf(f).map((o) => (
                          <TouchableOpacity
                            key={o.value}
                            onPress={() => setV({ ...v, [f.key]: o.value })}
                            style={[s.chip, v[f.key] === o.value && s.chipOn]}
                          >
                            <Text style={[s.chipText, v[f.key] === o.value && { color: C.white }]}>{o.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : (
                      <Text style={s.empty}>Nothing to choose yet.</Text>
                    )
                  ) : (
                    f.secure ? (
                      <View style={s.pwRow}>
                        <TextInput
                          style={[{ flex: 1, height: 48, fontSize: 16, color: C.text }, Platform.OS === 'web' && { outlineStyle: 'none' }]}
                          value={v[f.key] ?? ''}
                          onChangeText={(t) => setV({ ...v, [f.key]: t })}
                          placeholder={f.placeholder}
                          placeholderTextColor="#B08AAA"
                          autoCapitalize="none"
                          autoCorrect={false}
                          secureTextEntry={!showPw[f.key]}
                        />
                        <TouchableOpacity
                          onPress={() => setShowPw({ ...showPw, [f.key]: !showPw[f.key] })}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          accessibilityLabel={showPw[f.key] ? 'Hide password' : 'Show password'}
                        >
                          <Ionicons name={showPw[f.key] ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.muted} />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TextInput
                        style={s.input}
                        value={v[f.key] ?? ''}
                        onChangeText={(t) => setV({ ...v, [f.key]: t })}
                        keyboardType={f.number ? 'decimal-pad' : 'default'}
                        placeholder={f.placeholder}
                        placeholderTextColor="#B08AAA"
                        autoCapitalize="none"
                      />
                    )
                  )}
                  {f.hint ? <Text style={{ color: C.muted, marginTop: 6, fontSize: 13 }}>{f.hint}</Text> : null}
                </View>
              )
            )}
          </ScrollView>
          {err ? <Text style={s.err}>{err}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <View style={{ flex: 1 }}><Btn label="Cancel" light onPress={onClose} /></View>
            <View style={{ flex: 1 }}><Btn label={submitLabel} danger={danger} disabled={blocked} onPress={submit} /></View>
          </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function PickModal({ visible, title, options, value, onPick, onCancel }) {
  const mobile = useWindowDimensions().width < 768;
  return (
    <Modal visible={visible} transparent animationType={mobile ? "slide" : "fade"} onRequestClose={onCancel}>
      <View style={[s.dialogOverlay, mobile && s.mobileOverlay]}>
        <View style={[s.dialogBox, { maxHeight: '88%', maxWidth: 480 }, mobile && s.mobileSheet]}>
          <SelectList title={title} options={options} value={value} onPick={onPick} onCancel={onCancel} bordered />
        </View>
      </View>
    </Modal>
  );
}

export function ConfirmModal({ visible, title, message, confirmLabel = 'Delete', cancelLabel = 'Cancel', danger = true, onConfirm, onCancel }) {
  const mobile = useWindowDimensions().width < 768;
  const [err, setErr] = useState('');

  useEffect(() => {
    if (visible) setErr('');
  }, [visible]);

  const go = async () => {
    const out = await onConfirm();
    if (out) return setErr(out);
    onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType={mobile ? "slide" : "fade"} onRequestClose={onCancel}>
      <View style={[s.dialogOverlay, mobile && s.mobileOverlay]}>
        <View style={[s.dialogBox, mobile && s.mobileSheet]}>
          <Text style={s.sheetTitle}>{title}</Text>
          {message ? <Text style={s.dialogMsg}>{message}</Text> : null}
          {err ? <Text style={s.err}>{err}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <View style={{ flex: 1 }}><Btn label={cancelLabel} light onPress={onCancel} /></View>
            <View style={{ flex: 1 }}><Btn label={confirmLabel} danger={danger} onPress={go} /></View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function NoticeModal({ visible, title, message, onClose }) {
  const mobile = useWindowDimensions().width < 768;
  return (
    <Modal visible={visible} transparent animationType={mobile ? "slide" : "fade"} onRequestClose={onClose}>
      <View style={[s.dialogOverlay, mobile && s.mobileOverlay]}>
        <View style={[s.dialogBox, mobile && s.mobileSheet]}>
          <Text style={s.sheetTitle}>{title}</Text>
          {message ? <Text style={s.dialogMsg}>{message}</Text> : null}
          <View style={{ marginTop: 18 }}><Btn label="OK" onPress={onClose} /></View>
        </View>
      </View>
    </Modal>
  );
}

export const Chip = ({ label, on, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.chip, on && s.chipOn, { marginRight: 8 }]}>
    <Text style={[s.chipText, on && { color: C.white }]}>{label}</Text>
  </TouchableOpacity>
);

export const ChipRow = ({ children }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
    {children}
  </ScrollView>
);

const s = StyleSheet.create({
  pickRow: { flexDirection: 'row', alignItems: 'center' },
  dropdown: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, backgroundColor: C.bg, borderRadius: 12, overflow: 'hidden',
    elevation: 8, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 },
  },
  dropRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14 },
  selRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14, borderRadius: 12 },
  flex: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.bg, paddingTop: topPad, paddingBottom: 18, paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  title: { color: C.text, fontSize: 24, fontWeight: '800' },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  avatarText: { color: C.pink, fontWeight: '800', fontSize: 17 },
  body: { padding: 16, paddingBottom: 110, width: '100%', maxWidth: 900, alignSelf: 'center' },
  card: { backgroundColor: C.bg, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.pink, borderRadius: 12, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  btnLight: { backgroundColor: C.softPink },
  btnAccent: { backgroundColor: C.pink },
  btnDanger: { backgroundColor: C.red },
  btnDisabled: { backgroundColor: '#E0E0E0' },
  pwRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.tint, borderRadius: 12, paddingHorizontal: 14, height: 48 },
  bodyFill: { flexGrow: 1, paddingBottom: 16 },
  fabWrap: { position: 'absolute', bottom: 20, left: 0, right: 0, alignItems: 'center' },
  fab: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.pink, paddingVertical: 14, paddingHorizontal: 22,
    borderRadius: 28, elevation: 6, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: C.white, fontWeight: '700', fontSize: 16, marginLeft: 6 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 14 },
  btnText: { color: C.white, fontWeight: '700', fontSize: 15 },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.tint, overflow: 'hidden', marginTop: 8 },
  barFill: { height: 8, borderRadius: 4 },
  empty: { color: C.muted, fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 20, maxHeight: '88%', width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  dialogOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  dialogBox: { backgroundColor: C.white, borderRadius: 24, padding: 22, width: '100%', maxWidth: 420 },
  mobileOverlay: { justifyContent: 'flex-end', padding: 0 },
  mobileSheet: { maxWidth: '100%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: 32 },
  dialogMsg: { color: C.muted, fontSize: 15, marginTop: 8, lineHeight: 21 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 4 },
  label: { fontSize: 14, fontWeight: '600', color: C.text, marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: C.tint, borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 16, color: C.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.softPink },
  chipOn: { backgroundColor: C.pink },
  chipText: { color: C.pink, fontWeight: '600' },
  err: { color: C.red, marginTop: 10, fontSize: 13 },
});