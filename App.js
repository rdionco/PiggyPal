import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, useWindowDimensions, Image, Platform, StatusBar } from 'react-native';
import { Text, brandStyle } from './Typography';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { supabase } from './supabase';
import LoginScreen from './screens/LogInScreen';
import RegisterScreen from './screens/RegisterScreen';
import ForgotScreen from './screens/ForgotScreen';
import Home from './screens/Home';
import Transactions from './screens/Transactions';
import Budgets from './screens/Budgets';
import Bills from './screens/Bills';
import Utang from './screens/Liabilities';
import Goals from './screens/Goals';
import Account from './screens/Account';
import Settings from './screens/Settings';
import { StoreProvider } from './store';
import { C } from './ui';

const BAD = 'Incorrect email or password.';

const TABS = [
  { key: 'home', label: 'Wallets', icon: 'wallet-outline' },
  { key: 'tx', label: 'Transactions', icon: 'swap-horizontal-outline' },
  { key: 'budget', label: 'Budget', icon: 'pie-chart-outline' },
  { key: 'bills', label: 'Bills', icon: 'receipt-outline' },
  { key: 'utang', label: 'Liabilities', icon: 'people-outline' },
  { key: 'goals', label: 'Goals', icon: 'flag-outline' },
];

const BOTTOM = [
  { key: 'settings', label: 'Settings', icon: 'settings-outline' },
  { key: 'account', label: 'Account', icon: 'person-outline' },
];

const hashPw = async (value, salt) => {
  let h = salt + value;
  for (let i = 0; i < 300; i++) h = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, h + salt);
  return h;
};
const norm = (s) => s.trim().toLowerCase();

const toUser = (u) =>
  u ? { id: u.id, email: (u.email || '').toLowerCase(), name: u.user_metadata?.name || (u.email || '?').split('@')[0] } : null;

const friendly = (error) => {
  const m = error?.message || 'Something went wrong. Please try again.';
  if (/invalid login credentials/i.test(m)) return BAD;
  if (/already registered|already been registered/i.test(m)) return 'An account with this email already exists.';
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first, then log in.';
  if (error?.status === 429 || /rate limit|too many requests/i.test(m)) return 'Too many attempts. Please wait a minute and try again.';
  if (/different from the old password|same as the old/i.test(m)) return 'New password must be different from your current password.';
  if (/password should be at least|weak password|password is too/i.test(m)) return 'That password is too weak. Use at least 6 characters.';
  if (/session.*(missing|expired)|jwt|not authenticated|refresh token/i.test(m)) return 'Your session expired. Please log out and log in again.';
  if (/fetch|network|timed? ?out/i.test(m)) return 'Cannot reach the server. Check your internet connection.';
  return m;
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [tab, setTab] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerH, setHeaderH] = useState(0);
  const [fontsLoaded, fontError] = useFonts({ 'DynaPuff-Bold': require('./assets/fonts/DynaPuff-Bold.ttf') });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.querySelectorAll("link[rel~='icon']").forEach((n) => n.remove());
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.href = 'https://i.imgur.com/pp33Gkx.png';
    document.head.appendChild(link);
  }, []);
  const { width } = useWindowDimensions();
  const wide = width >= 768;

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => setUser(toUser(data.session?.user)))
      .catch(() => {})
      .finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUser(toUser(session?.user)));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready || !(fontsLoaded || fontError)) return null;

  const login = async ({ email, password }) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) return friendly(error);
      setTab('home');
      return null;
    } catch (e) {
      return friendly(e);
    }
  };

  const register = async ({ name, email, password, answer }) => {
    try {
      const e = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: e,
        password,
        options: { data: { name, answer_hash: await hashPw(norm(answer), e) } },
      });
      if (error) return friendly(error);
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return 'An account with this email already exists.';
      }
      if (!data.session) {
        return { notice: 'Account created! We sent a confirmation link to your email. Confirm it, then log in.' };
      }
      setTab('home');
      return null;
    } catch (e) {
      return friendly(e);
    }
  };

  const reset = async ({ email, answer, password }) => {
    try {
      const e = email.trim().toLowerCase();
      const { data, error } = await supabase.rpc('reset_password_with_answer', {
        p_email: e,
        p_answer_hash: await hashPw(norm(answer), e),
        p_new_password: password,
      });
      if (error) return friendly(error);
      return data ? null : 'Email or recovery answer is incorrect.';
    } catch (err) {
      return friendly(err);
    }
  };

  // Returns null when the password is correct, otherwise a message to show the user.
  const verifyPassword = async (pw) => {
    if (!pw) return 'Enter your password.';
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: pw });
      if (!error) return null;
      if (/invalid login credentials/i.test(error.message || '')) return 'Incorrect password.';
      return friendly(error);
    } catch (e) {
      return friendly(e);
    }
  };

  const changePassword = async ({ old, password }) => {
    if (old === password) return 'New password must be different from your current password.';
    const bad = await verifyPassword(old);
    if (bad) return bad === 'Incorrect password.' ? 'Current password is incorrect.' : bad;
    try {
      const { error } = await supabase.auth.updateUser({ password });
      return error ? friendly(error) : null;
    } catch (e) {
      return friendly(e);
    }
  };

  // Deletes the Supabase account itself (via the delete_my_account SQL function), then
  // clears local data. If the server call fails nothing is wiped and the error is returned.
  const deleteAccount = async () => {
    const key = 'piggypal-v1-' + user.email;
    try {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) {
        if (/could not find the function|PGRST202|schema cache/i.test(`${error.code || ''} ${error.message || ''}`)) {
          return 'Account deletion is not set up on the server yet. Run supabase_setup.sql in Supabase, then try again.';
        }
        return friendly(error);
      }
    } catch (e) {
      return friendly(e);
    }
    await AsyncStorage.removeItem(key).catch(() => {});
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    setMode('login');
    return null;
  };

  const rename = async (name) => {
    const { data, error } = await supabase.auth.updateUser({ data: { name } });
    if (error) return friendly(error);
    setUser(toUser(data.user));
    return null;
  };

  if (!user) {
    if (mode === 'register') return <RegisterScreen onRegister={register} onGoToLogin={() => setMode('login')} />;
    if (mode === 'forgot') return <ForgotScreen onReset={reset} onGoToLogin={() => setMode('login')} />;
    return <LoginScreen onLogin={login} onGoToRegister={() => setMode('register')} onForgot={() => setMode('forgot')} />;
  }

  const logout = async () => {
    await supabase.auth.signOut();
    setMode('login');
  };

  const screens = {
    home: <Home />,
    tx: <Transactions />,
    budget: <Budgets />,
    bills: <Bills />,
    utang: <Utang />,
    goals: <Goals />,
    account: <Account user={user} onRename={rename} onChangePassword={changePassword} />,
    settings: <Settings onLogout={logout} onVerifyPassword={verifyPassword} onDeleteAccount={deleteAccount} />,
  };

  const sideItem = (t) => (
    <TouchableOpacity key={t.key} style={[s.sideItem, tab === t.key && s.sideOn]} onPress={() => setTab(t.key)}>
      <Ionicons name={t.icon} size={22} color={tab === t.key ? C.green : C.white} />
      <Text style={[s.sideLabel, tab === t.key && { color: C.green }]}>{t.label}</Text>
    </TouchableOpacity>
  );

  return (
    <StoreProvider userId={user.email}>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        {wide ? (
          <View style={s.side}>
            <View style={[s.brandRow, { marginBottom: 20 }]}><Image source={{ uri: 'https://i.imgur.com/pp33Gkx.png' }} style={s.logo} /><Text style={s.brand}>PiggyPal</Text></View>
            {TABS.map(sideItem)}
            <View style={{ flex: 1 }} />
            <View style={s.sideDivider} />
            {sideItem(BOTTOM[0])}
            <TouchableOpacity style={[s.account, tab === 'account' && s.sideOn]} onPress={() => setTab('account')}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[s.accName, tab === 'account' && { color: C.green }]} numberOfLines={1}>{user.name}</Text>
                <Text style={[s.accEmail, tab === 'account' && { color: C.muted }]} numberOfLines={1}>{user.email}</Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : null}
        {!wide && <View style={s.mobileHeader} onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}>
        <View style={s.brandRow}><Image source={{ uri: 'https://i.imgur.com/pp33Gkx.png' }} style={s.mobileLogo} resizeMode="contain" /><Text style={s.mobileBrand}>PiggyPal</Text></View>
          <TouchableOpacity accessibilityLabel="Open settings and account menu" onPress={() => setMenuOpen(!menuOpen)} style={{ padding: 8 }}><Ionicons name={menuOpen ? 'close' : 'menu'} size={28} color={C.text} /></TouchableOpacity>
        </View>}
        <View style={{ flex: 1 }}>{screens[tab]}</View>
        {!wide && menuOpen && (
          <>
            <TouchableOpacity activeOpacity={1} onPress={() => setMenuOpen(false)} style={[s.menuBackdrop, { top: headerH }]} />
            <View style={[s.mobileMenu, { top: headerH }]}>
              {BOTTOM.map((t) => (
                <TouchableOpacity key={t.key} style={s.menuItem} onPress={() => { setTab(t.key); setMenuOpen(false); }}>
                  <Ionicons name={t.icon} size={22} color={C.green} />
                  <Text style={s.menuLabel}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        {!wide ? (
          <View style={s.bar}>
            {TABS.map((t) => (
              <TouchableOpacity key={t.key} style={s.tab} onPress={() => { setTab(t.key); setMenuOpen(false); }}>
                <Ionicons name={t.icon} size={22} color={tab === t.key ? C.green : C.muted} />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.label, tab === t.key && { color: C.green, fontWeight: '700' }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>
    </StoreProvider>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.cream, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 8, paddingTop: 8 },
  tab: { flex: 1, minWidth: 0, paddingHorizontal: 2, alignItems: 'center' },
  label: { fontSize: 10, color: C.muted, marginTop: 2, maxWidth: '100%' },
  side: { width: 230, backgroundColor: C.green, paddingTop: 28, paddingHorizontal: 12, gap: 4 },
  brand: { color: C.white, fontSize: 25, fontWeight: '700', ...brandStyle },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 36, height: 36, borderRadius: 10 },
  mobileHeader: { backgroundColor: C.bg, paddingTop: Platform.select({ ios: 54, android: (StatusBar.currentHeight || 24) + 8, default: 12 }), paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mobileBrand: { color: C.green, fontSize: 23, fontWeight: '700', ...brandStyle },
  mobileLogo: { width: 40, height: 40 },
  menuBackdrop: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 9 },
  mobileMenu: { position: 'absolute', right: 16, zIndex: 10, elevation: 8, backgroundColor: C.white, borderRadius: 14, padding: 8, borderWidth: 1, borderColor: C.line },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  menuLabel: { color: C.text, fontSize: 16 },
  sideItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, marginBottom: 4 },
  sideOn: { backgroundColor: C.peach },
  sideLabel: { color: C.white, fontSize: 16, fontWeight: '600', marginLeft: 12 },
  sideDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.3)', marginVertical: 10 },
  account: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', marginBottom: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.peach, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.green, fontWeight: '800', fontSize: 16 },
  accName: { color: C.white, fontWeight: '700' },
  accEmail: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
});