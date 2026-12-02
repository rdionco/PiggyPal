import React, { useState } from 'react';
import { AuthLayout, Field, Message, AuthButton, AuthFooter, AuthNotice } from '../AuthLayout';

export default function ForgotScreen({ onReset, onGoToLogin }) {
  const [email, setEmail] = useState('');
  const [answer, setAnswer] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Enter your email.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email, like name@email.com.';
    if (!answer.trim()) next.answer = 'Enter your recovery answer.';
    if (!pw) next.pw = 'Enter a new password.';
    else if (pw.length < 6) next.pw = 'New password must be at least 6 characters.';
    if (confirm !== pw) next.confirm = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (busy || !validate()) return;
    setBusy(true);
    try {
      const msg = await onReset({ email: email.trim(), answer: answer.trim(), password: pw });
      if (msg) setErrors({ form: msg });
      else setDone(true);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthLayout title="Password updated" tagline="Reset your password" rows={0}>
        <AuthNotice text="You can now log in with your new password." />
        <AuthButton label="Back to log in" onPress={onGoToLogin} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password" tagline="Reset your password" rows={4}>
      <Field label="Email" icon="mail-outline" error={errors.email} placeholder="name@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="What was your first pet's name?" icon="help-circle-outline" error={errors.answer} placeholder="Your recovery answer" value={answer} onChangeText={setAnswer} />
      <Field label="New password" icon="lock-closed-outline" error={errors.pw} secure placeholder="At least 6 characters" value={pw} onChangeText={setPw} />
      <Field label="Confirm password" icon="lock-closed-outline" error={errors.confirm} secure placeholder="Re-enter your new password" value={confirm} onChangeText={setConfirm} returnKeyType="done" onSubmitEditing={submit} />
      <Message errors={errors} />
      <AuthButton label="Reset password" onPress={submit} busy={busy} />
      <AuthFooter link="Back to log in" onPress={onGoToLogin} />
    </AuthLayout>
  );
}