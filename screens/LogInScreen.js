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

export default function LoginScreen({ onLogin, onGoToRegister, onForgot }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Enter your email.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      next.email = 'Enter a valid email, like name@email.com.';
    if (!password) next.password = 'Enter your password.';
    else if (password.length < 6)
      next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    const msg = onLogin ? await onLogin({ email: email.trim(), password }) : null;
    if (msg) setErrors({ password: msg });
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" backgroundColor={GREEN} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Image source={{ uri: 'https://i.imgur.com/pp33Gkx.png' }} style={{ width: 40, height: 40, borderRadius: 10 }} /><Text style={styles.appName}>PiggyPal</Text></View>
          <Text style={styles.tagline}>Know where your money goes.</Text>
        </View>

        <View style={styles.sheet}>
          <Text style={styles.title}>Log in</Text>

          <Text style={styles.label}>Email</Text>
          <View style={[styles.inputRow, errors.email && styles.inputError]}>
            <Ionicons name="mail-outline" size={20} color={MUTED} />
            <TextInput
              style={styles.input}
              placeholder="name@email.com"
              placeholderTextColor="#B08AAA"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="next"
            />
          </View>
          {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

          <Text style={styles.label}>Password</Text>
          <View style={[styles.inputRow, errors.password && styles.inputError]}>
            <Ionicons name="lock-closed-outline" size={20} color={MUTED} />
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#B08AAA"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((s) => !s)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={MUTED}
              />
            </TouchableOpacity>
          </View>
          {errors.password ? (
            <Text style={styles.errorText}>{errors.password}</Text>
          ) : null}

          <TouchableOpacity style={styles.forgot} onPress={onForgot}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={handleLogin}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonText}>Log in</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to PiggyPal? </Text>
            <TouchableOpacity onPress={onGoToRegister}>
              <Text style={styles.footerLink}>Create an account</Text>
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

  header: {
    alignItems: 'center',
    paddingTop: 72,
    paddingBottom: 56,
    paddingHorizontal: 24,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appName: { fontSize: 32, fontWeight: '800', color: WHITE, letterSpacing: 0.5 },
  tagline: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 6 },

  sheet: {
    flex: 1,
    backgroundColor: WHITE,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 32,
  },
  title: { fontSize: 24, fontWeight: '700', color: TEXT, marginBottom: 20 },

  label: { fontSize: 14, fontWeight: '600', color: TEXT, marginTop: 14, marginBottom: 8 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TINT,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputError: { borderColor: ERROR },
  input: { flex: 1, marginLeft: 10, fontSize: 16, color: TEXT },
  errorText: { color: ERROR, fontSize: 13, marginTop: 6 },

  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { color: GREEN, fontWeight: '600', fontSize: 14 },

  button: {
    backgroundColor: GREEN,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  buttonText: { color: WHITE, fontSize: 17, fontWeight: '700' },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { color: MUTED, fontSize: 14 },
  footerLink: { color: GREEN, fontSize: 14, fontWeight: '700' },
});