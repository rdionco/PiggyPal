import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../Typography';
import { Screen, Card, Btn, FormModal, C } from '../ui';

export default function Account({ user, onRename, onChangePassword }) {
  const [modal, setModal] = useState(null);
  const close = () => setModal(null);

  return (
    <Screen title="Account">
      <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
          <Text style={{ color: C.white, fontSize: 30, fontWeight: '800' }}>{user.name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>{user.name}</Text>
        <Text style={{ color: C.muted, marginTop: 2 }}>{user.email}</Text>
      </Card>
      <Btn light label="Edit name" onPress={() => setModal('name')} />
      <View style={{ height: 10 }} />
      <Btn light label="Change password" onPress={() => setModal('pw')} />

      <FormModal
        visible={modal === 'name'}
        title="Edit name"
        onClose={close}
        onSubmit={(v) => (v.name.trim() ? onRename(v.name.trim()) : 'Enter a name.')}
        fields={[{ key: 'name', label: 'Name', required: true, initial: user.name }]}
      />
      <FormModal
        visible={modal === 'pw'}
        title="Change password"
        onClose={close}
        onSubmit={(v) => {
          if (v.pw.length < 6) return 'New password must be at least 6 characters.';
          if (v.pw !== v.confirm) return 'Passwords do not match.';
          return onChangePassword({ old: v.old, password: v.pw });
        }}
        fields={[
          { key: 'old', label: 'Current password', secure: true, required: true },
          { key: 'pw', label: 'New password', secure: true, required: true },
          { key: 'confirm', label: 'Confirm new password', secure: true, required: true },
        ]}
      />
    </Screen>
  );
}