import React, { useState } from 'react';
import { AuthLayout, Field, Message, AuthButton, AuthFooter, AuthNotice, useAuthMetrics } from '../AuthLayout';

export default function RegisterScreen({ onRegister, onGoToLogin }) {
  const { wide } = useAuthMetrics(5);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [answer, setAnswer] = useState('');
  const [notice, setNotice] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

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
    if (busy || !validate()) return;
    setBusy(true);
    try {
      const res = onRegister ? await onRegister({ name: name.trim(), email: email.trim(), password, answer: answer.trim() }) : null;
      if (typeof res === 'string') setErrors(/already exists/i.test(res) ? { email: res } : { form: res });
      else if (res && res.notice) setNotice(res.notice);
    } finally {
      setBusy(false);
    }
  };

  if (notice) {
    return (
      <AuthLayout title="Check your email" tagline="Create your account" rows={0}>
        <AuthNotice text={notice} />
        <AuthButton label="Back to log in" onPress={onGoToLogin} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Sign up" tagline="Create your account" rows={5}>
      <Field label="Name" icon="person-outline" error={errors.name} placeholder="Your name" value={name} onChangeText={setName} autoCapitalize="words" />
      <Field label="Email" icon="mail-outline" error={errors.email} placeholder="name@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="Password" icon="lock-closed-outline" error={errors.password} secure placeholder="At least 6 characters" value={password} onChangeText={setPassword} />
      <Field label="Confirm password" icon="lock-closed-outline" error={errors.confirm} secure placeholder="Re-enter your password" value={confirm} onChangeText={setConfirm} />
      <Field
        label={wide ? "Recovery question: What was your first pet's name?" : "Recovery: What was your first pet's name?"}
        icon="help-circle-outline"
        error={errors.answer}
        placeholder="Used to reset your password"
        value={answer}
        onChangeText={setAnswer}
        returnKeyType="done"
        onSubmitEditing={handleRegister}
      />
      <Message errors={errors} />
      <AuthButton label="Create account" onPress={handleRegister} busy={busy} />
      <AuthFooter text="Already have an account? " link="Log in" onPress={onGoToLogin} />
    </AuthLayout>
  );
}