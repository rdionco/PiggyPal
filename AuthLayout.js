import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  View, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
  StatusBar, Image, Keyboard, useWindowDimensions,
} from 'react-native';
import { Text, TextInput, brandStyle } from './Typography';
import { Ionicons } from '@expo/vector-icons';

export const A = {
  GREEN: '#BF567D', WHITE: '#FFFFFF', TINT: '#F8E3E9', TEXT: '#2A1427',
  MUTED: '#7D6279', ERROR: '#93000A', OK: '#1B6B3A',
};
export const LOGO = 'https://i.imgur.com/pp33Gkx.png';
const WIDE_LEVELS = [
  { stack: true, inlineErr: true, tagline: true, inputH: 42, labelTop: 14, labelBottom: 6, btnH: 48, btnTop: 24, title: 24, titleBottom: 4, logo: 110, name: 30, headerTop: 56, headerBottom: 60, sheetTop: 44, sheetBottom: 40, footerTop: 24 },
  { stack: true, inlineErr: true, tagline: true, inputH: 42, labelTop: 12, labelBottom: 5, btnH: 46, btnTop: 20, title: 22, titleBottom: 2, logo: 72, name: 26, headerTop: 28, headerBottom: 32, sheetTop: 30, sheetBottom: 28, footerTop: 18 },
  { tagline: true, inputH: 40, labelTop: 10, labelBottom: 4, btnH: 44, btnTop: 16, title: 20, titleBottom: 0, logo: 44, name: 26, headerTop: 18, headerBottom: 18, sheetTop: 22, sheetBottom: 18, footerTop: 14 },
];
const LEVELS = [
  { tagline: true, inputH: 50, labelTop: 14, labelBottom: 6, btnH: 54, btnTop: 18, title: 24, titleBottom: 4, logo: 44, name: 30, headerTop: 52, headerBottom: 26, sheetTop: 28, sheetBottom: 24, footerTop: 18 },
  { tagline: true, inputH: 46, labelTop: 10, labelBottom: 5, btnH: 50, btnTop: 14, title: 22, titleBottom: 2, logo: 38, name: 28, headerTop: 36, headerBottom: 18, sheetTop: 22, sheetBottom: 18, footerTop: 14 },
  { tagline: false, inputH: 42, labelTop: 8, labelBottom: 4, btnH: 46, btnTop: 12, title: 20, titleBottom: 0, logo: 34, name: 26, headerTop: 20, headerBottom: 12, sheetTop: 18, sheetBottom: 14, footerTop: 12 },
  { tagline: false, inputH: 38, labelTop: 6, labelBottom: 3, btnH: 42, btnTop: 10, title: 18, titleBottom: 0, logo: 30, name: 22, headerTop: 12, headerBottom: 8, sheetTop: 14, sheetBottom: 10, footerTop: 10 },
];
const MSG_H = 34;

const topInset = () => (Platform.OS === 'ios' ? 28 : Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0);

const estimate = (L, rows, extra) =>
  L.headerTop + topInset() + L.logo + (L.tagline ? 22 : 0) + L.headerBottom +
  L.sheetTop + Math.round(L.title * 1.3) + L.titleBottom +
  rows * (18 + L.labelTop + L.labelBottom + L.inputH) +
  (L.inlineErr ? 0 : MSG_H) + L.btnTop + L.btnH + L.footerTop + 20 + L.sheetBottom + extra;

export function useAuthMetrics(rows = 3, extra = 0) {
  const { width, height } = useWindowDimensions();
  return useMemo(() => {
    const wide = width >= 768;
    const levels = wide ? [...WIDE_LEVELS, LEVELS[2], LEVELS[3]] : LEVELS;
    const room = height - (Platform.OS === 'web' ? 8 : 28);
    const level = levels.find((L) => estimate(L, rows, extra) <= room) || levels[levels.length - 1];
    return { wide, stack: false, inlineErr: false, sheetX: wide ? 24 : 22, ...level };
  }, [width, height, rows, extra]);
}

const makeStyles = (m) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: A.GREEN },
    header: { alignItems: 'center', paddingTop: m.headerTop + topInset(), paddingBottom: m.headerBottom, paddingHorizontal: 24, flexShrink: 0 },
    headerKb: { paddingTop: 12 + topInset(), paddingBottom: 8 },
    brandRow: { flexDirection: m.stack ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: m.stack ? 14 : 10 },
    logo: { width: m.logo, height: m.logo },
    appName: { fontSize: m.name, fontWeight: '800', color: A.WHITE, letterSpacing: 0.5, ...brandStyle },
    tagline: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 6 },

    sheet: {
      flex: 1, backgroundColor: A.WHITE, borderTopLeftRadius: 32, borderTopRightRadius: 32,
      paddingHorizontal: m.sheetX, paddingTop: m.sheetTop, paddingBottom: m.sheetBottom,
    },
    title: { fontSize: m.title, fontWeight: '700', color: A.TEXT, marginBottom: m.titleBottom, flexShrink: 0 },

    label: { fontSize: 14, fontWeight: '600', color: A.TEXT, marginTop: m.labelTop, marginBottom: m.labelBottom, flexShrink: 0 },
    inputRow: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: A.TINT, borderRadius: 14,
      paddingHorizontal: 14, height: m.inputH, minHeight: m.inputH, flexShrink: 0,
      borderWidth: 1.5, borderColor: 'transparent',
    },
    inputError: { borderColor: A.ERROR },
    input: {
      flex: 1, marginLeft: 10, fontSize: 16, color: A.TEXT, height: m.inputH,
      ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
    },
    errorText: { color: A.ERROR, fontSize: 13, marginTop: 6 },
    noticeText: { color: A.OK, fontSize: 14, fontWeight: '600' },
    msgBox: m.inlineErr ? { marginTop: 12 } : { height: MSG_H, justifyContent: 'center' },

    button: {
      backgroundColor: A.GREEN, height: m.btnH, minHeight: m.btnH, flexShrink: 0, borderRadius: 14,
      alignItems: 'center', justifyContent: 'center', marginTop: m.btnTop,
    },
    buttonText: { color: A.WHITE, fontSize: 17, fontWeight: '700' },
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: m.footerTop, flexShrink: 0 },
    footerText: { color: A.MUTED, fontSize: 14 },
    footerLink: { color: A.GREEN, fontSize: 14, fontWeight: '700' },
  });

const Ctx = createContext(null);
const useCtx = () => useContext(Ctx);

function useKeyboardVisible() {
  const [kb, setKb] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return kb;
}
export function AuthLayout({ title, tagline, rows = 3, extra = 0, children }) {
  const m = useAuthMetrics(rows, extra);
  const st = useMemo(() => makeStyles(m), [m]);
  const kb = useKeyboardVisible();
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const overflow = contentH > viewH + 1;

  const header = (
    <View style={[st.header, kb && !m.wide && st.headerKb]}>
      <View style={st.brandRow}>
        <Image source={{ uri: LOGO }} style={st.logo} resizeMode="contain" />
        <Text style={st.appName}>PiggyPal</Text>
      </View>
      {m.tagline && !kb && tagline ? <Text style={st.tagline}>{tagline}</Text> : null}
    </View>
  );
  const heading = <Text style={st.title}>{title}</Text>;

  return (
    <Ctx.Provider value={{ m, st }}>
      <KeyboardAvoidingView style={st.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <StatusBar barStyle="light-content" backgroundColor={A.GREEN} />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          scrollEnabled={kb || overflow}
          bounces={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={m.wide}
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
          onContentSizeChange={(_w, h) => setContentH(h)}
        >
          {header}
          <View style={st.sheet}>
            {heading}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Ctx.Provider>
  );
}
export function Field({ label, icon, error, secure, ...inputProps }) {
  const { m, st } = useCtx();
  const [show, setShow] = useState(false);
  return (
    <>
      <Text style={st.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Text>
      <View style={[st.inputRow, !!error && st.inputError]}>
        {icon ? <Ionicons name={icon} size={20} color={A.MUTED} /> : null}
        <TextInput
          style={st.input}
          placeholderTextColor="#B08AAA"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!!secure && !show}
          {...inputProps}
        />
        {secure ? (
          <TouchableOpacity
            onPress={() => setShow((s) => !s)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={show ? 'Hide password' : 'Show password'}
          >
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={A.MUTED} />
          </TouchableOpacity>
        ) : null}
      </View>
      {m.inlineErr && error ? <Text style={st.errorText}>{error}</Text> : null}
    </>
  );
}
export function Message({ errors = {} }) {
  const { m, st } = useCtx();
  const first = Object.keys(errors).map((k) => errors[k]).find(Boolean);
  const text = errors.form || (m.inlineErr ? null : first);
  if (m.inlineErr && !text) return null;
  return (
    <View style={st.msgBox}>
      {text ? <Text style={st.errorText} numberOfLines={2}>{text}</Text> : null}
    </View>
  );
}

export function AuthButton({ label, onPress, busy }) {
  const { st } = useCtx();
  return (
    <TouchableOpacity style={[st.button, busy && { opacity: 0.7 }]} onPress={onPress} disabled={busy} activeOpacity={0.85}>
      <Text style={st.buttonText}>{busy ? 'Please wait…' : label}</Text>
    </TouchableOpacity>
  );
}

export function AuthFooter({ text, link, onPress }) {
  const { st } = useCtx();
  return (
    <View style={st.footer}>
      {text ? <Text style={st.footerText}>{text}</Text> : null}
      <TouchableOpacity onPress={onPress}>
        <Text style={st.footerLink}>{link}</Text>
      </TouchableOpacity>
    </View>
  );
}
export function AuthNotice({ text }) {
  const { st } = useCtx();
  return <Text style={[st.noticeText, { marginTop: 12, lineHeight: 21 }]}>{text}</Text>;
}