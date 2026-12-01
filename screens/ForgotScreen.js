import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Text, TextInput } from '../Typography';

const GREEN = '#BF567D';
const TINT = '#FCE3F8';
const TEXT = '#2A1427';
const MUTED = '#7D6279';

export default function ForgotScreen({ onReset, onGoToLogin }) {
  const [email, setEmail] = useState('');
  const [answer, setAnswer] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Enter a valid email.');
    if (!answer.trim()) return setErr('Enter your recovery answer.');
    if (pw.length < 6) return setErr('New password must be at least 6 characters.');
    const msg = await onReset({ email: email.trim(), answer: answer.trim(), password: pw });
    if (msg) return setErr(msg);
    setDone(true);
  };

  const input = (label, value, setter, extra = {}) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} value={value} onChangeText={setter} autoCapitalize="none" placeholderTextColor="#B08AAA" {...extra} />
    </>
  );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Image source={{ uri: 'https://i.imgur.com/pp33Gkx.png' }} style={{ width: 40, height: 40, borderRadius: 10 }} /><Text style={styles.appName}>PiggyPal</Text></View>
          <Text style={styles.tagline}>Reset your password</Text>
        </View>
        <View style={styles.sheet}>
          {done ? (
            <>
              <Text style={styles.title}>Password updated</Text>
              <Text style={{ color: MUTED, marginTop: 8 }}>You can now log in with your new password.</Text>
            </>
          ) : (
            <>
              <Text style={styles.title}>Forgot password</Text>
              {input('Email', email, setEmail, { keyboardType: 'email-address', placeholder: 'name@email.com' })}
              {input("What was your first pet's name?", answer, setAnswer, { placeholder: 'Your recovery answer' })}
              {input('New password', pw, setPw, { secureTextEntry: true, placeholder: 'At least 6 characters' })}
              {err ? <Text style={styles.err}>{err}</Text> : null}
              <TouchableOpacity style={styles.button} onPress={submit} activeOpacity={0.85}>
                <Text style={styles.buttonText}>Reset password</Text>
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity onPress={onGoToLogin} style={{ alignItems: 'center', marginTop: 24 }}>
            <Text style={{ color: GREEN, fontWeight: '700' }}>Back to log in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: GREEN },
  header: { alignItems: 'center', paddingTop: 64, paddingBottom: 40 },
  appName: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  tagline: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 6 },
  sheet: { flex: 1, backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24 },
  title: { fontSize: 24, fontWeight: '700', color: TEXT },
  label: { fontSize: 14, fontWeight: '600', color: TEXT, marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: TINT, borderRadius: 14, paddingHorizontal: 14, height: 52, fontSize: 16, color: TEXT },
  err: { color: '#93000A', marginTop: 12, fontSize: 13 },
  button: { backgroundColor: GREEN, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
});