import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, StatusBar, Image } from 'react-native';
import { Text, TextInput } from '../Typography';
import { Ionicons } from '@expo/vector-icons';

const GREEN = '#BF567D';
const WHITE = '#FFFFFF';
const TINT = '#FCE3F8';
const TEXT = '#2A1427';
const MUTED = '#7D6279';
const ERROR = '#93000A';

export default function RegisterScreen({ onRegister, onGoToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [answer, setAnswer] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Enter your name.';
    if (!email.trim()) next.email = 'Enter your email.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email, like name@email.com.';
    if (!password) next.password = 'Enter a password.';
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (confirm !== password) next.confirm = 'Passwords do not match.';
    if (!answer.trim()) next.answer = 'Enter an answer for password recovery.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    const res = onRegister ? await onRegister({ name: name.trim(), email: email.trim(), password, answer: answer.trim() }) : null;
    if (typeof res === 'string') setErrors({ email: res });
    else if (res && res.notice) setNotice(res.notice);
  };

  const field = (label, icon, key, value, setter, extra = {}) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, errors[key] && styles.inputError]}>
        <Ionicons name={icon} size={20} color={MUTED} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={setter}
          placeholderTextColor="#B08AAA"
          autoCapitalize="none"
          autoCorrect={false}
          {...extra}
        />
        {key === 'password' ? (
          <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={MUTED} />
          </TouchableOpacity>
        ) : null}
      </View>
      {errors[key] ? <Text style={styles.errorText}>{errors[key]}</Text> : null}
    </>
  );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor={GREEN} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Image source={{ uri: 'https://i.imgur.com/pp33Gkx.png' }} style={{ width: 40, height: 40, borderRadius: 10 }} /><Text style={styles.appName}>PiggyPal</Text></View>
          <Text style={styles.tagline}>Create your account</Text>
        </View>
        <View style={styles.sheet}>
          <Text style={styles.title}>Sign up</Text>
          {field('Name', 'person-outline', 'name', name, setName, { placeholder: 'Your name', autoCapitalize: 'words' })}
          {field('Email', 'mail-outline', 'email', email, setEmail, { placeholder: 'name@email.com', keyboardType: 'email-address' })}
          {field('Password', 'lock-closed-outline', 'password', password, setPassword, {
            placeholder: 'At least 6 characters',
            secureTextEntry: !showPassword,
          })}
          {field('Confirm password', 'lock-closed-outline', 'confirm', confirm, setConfirm, {
            placeholder: 'Re-enter your password',
            secureTextEntry: !showPassword,
          })}
          {field("Recovery question: What was your first pet's name?", 'help-circle-outline', 'answer', answer, setAnswer, { placeholder: 'Used to reset your password', onSubmitEditing: handleRegister })}
          {notice ? <Text style={styles.noticeText}>{notice}</Text> : null}

          <TouchableOpacity style={styles.button} onPress={handleRegister} activeOpacity={0.85}>
            <Text style={styles.buttonText}>Create account</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={onGoToLogin}>
              <Text style={styles.footerLink}>Log in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: GREEN },
  scroll: { flexGrow: 1 },
  header: { alignItems: 'center', paddingTop: 64, paddingBottom: 40, paddingHorizontal: 24 },
  appName: { fontSize: 32, fontWeight: '800', color: WHITE, letterSpacing: 0.5 },
  tagline: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 6 },
  sheet: {
    flex: 1, backgroundColor: WHITE, borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 24, paddingTop: 32, paddingBottom: 32,
  },
  title: { fontSize: 24, fontWeight: '700', color: TEXT, marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '600', color: TEXT, marginTop: 14, marginBottom: 8 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: TINT, borderRadius: 14,
    paddingHorizontal: 14, height: 52, borderWidth: 1.5, borderColor: 'transparent',
  },
  inputError: { borderColor: ERROR },
  input: { flex: 1, marginLeft: 10, fontSize: 16, color: TEXT },
  noticeText: { color: '#1B6B3A', fontSize: 14, marginTop: 14, fontWeight: '600' },
  errorText: { color: ERROR, fontSize: 13, marginTop: 6 },
  button: { backgroundColor: GREEN, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 28 },
  buttonText: { color: WHITE, fontSize: 17, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { color: MUTED, fontSize: 14 },
  footerLink: { color: GREEN, fontSize: 14, fontWeight: '700' },
});