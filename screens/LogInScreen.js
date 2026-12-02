import React, { useState } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '../Typography';
import { AuthLayout, Field, Message, AuthButton, AuthFooter, A } from '../AuthLayout';

export default function LoginScreen({ onLogin, onGoToRegister, onForgot }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Enter your email.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email, like name@email.com.';
    if (!password) next.password = 'Enter your password.';
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    if (busy || !validate()) return;
    setBusy(true);
    try {
      const msg = onLogin ? await onLogin({ email: email.trim(), password }) : null;
      if (msg) setErrors({ password: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Log in" tagline="Know where your money goes." rows={2} extra={34}>
      <Field
        label="Email"
        icon="mail-outline"
        error={errors.email}
        placeholder="name@email.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        returnKeyType="next"
      />
      <Field
        label="Password"
        icon="lock-closed-outline"
        error={errors.password}
        secure
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        returnKeyType="done"
        onSubmitEditing={handleLogin}
      />
      <TouchableOpacity style={styles.forgot} onPress={onForgot}>
        <Text style={styles.forgotText}>Forgot password?</Text>
      </TouchableOpacity>
      <Message errors={errors} />
      <AuthButton label="Log in" onPress={handleLogin} busy={busy} />
      <AuthFooter text="New to PiggyPal? " link="Create an account" onPress={onGoToRegister} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { color: A.GREEN, fontWeight: '600', fontSize: 14 },
});