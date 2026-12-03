import React, { useState } from 'react';
import {  } from 'react-native';
import { Text } from '../Typography';
import { Screen, Card, Btn, FormModal, ConfirmModal, C } from '../ui';
import { useStore } from '../store';

export default function Settings({ onLogout, onVerifyPassword, onDeleteAccount, onEnroll }) {
  const { resetData } = useStore();
  const [recovery,setRecovery]=useState(false);
  const [clear, setClear] = useState(false);
  const [del, setDel] = useState(false);
  const [out, setOut] = useState(false);

  return (
    <Screen title="Settings">
      <Card>
        <Text style={{ fontWeight: '700', color: C.text }}>About PiggyPal</Text>
        <Text style={{ color: C.muted, marginTop: 6 }}>
          Version 1.0. A budget tracker built around allowance and salary cycles, e-wallets and liabilities.
        </Text>
      </Card>
      <Card>
        <Text style={{ fontWeight: '700', color: C.text }}>Your data</Text>
        <Text style={{ color: C.muted, marginVertical: 6 }}>
          Remove every wallet, transaction, budget, bill, liability and goal from this account. Your account will remain active.
        </Text>
        <Btn light label="Clear all my data" onPress={() => setClear(true)} />
      </Card>
      <Card>
        <Text style={{ fontWeight: '700', color: C.text }}>Account deletion</Text>
        <Text style={{ color: C.muted, marginVertical: 6 }}>
          Permanently delete your account and all associated financial records. This action cannot be undone.
        </Text>
        <Btn light label="Delete account" onPress={() => setDel(true)} />
      </Card>
      <Btn light label="Set or change recovery answer" onPress={()=>setRecovery(true)} />
      <FormModal visible={recovery} title="Recovery answer" onClose={()=>setRecovery(false)} onSubmit={v=>onEnroll(v.pw,v.answer)} fields={[{key:"pw",label:"Current password",secure:true,required:true},{key:"answer",label:"Name of your first pet",secure:true,required:true}]} requireFilled />
      <Btn label="Log out" onPress={() => setOut(true)} />

      <ConfirmModal
        visible={out}
        title="Log out?"
        message="Are you sure you want to log out?"
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={onLogout}
        onCancel={() => setOut(false)}
      />

      <FormModal
        visible={clear}
        title="Clear all data?"
        message="This deletes every wallet, transaction, budget, bill, liability and goal in this account. This can't be undone."
        submitLabel="Clear all data"
        danger
        requireFilled
        onClose={() => setClear(false)}
        onSubmit={async (v) => {
          const bad = await onVerifyPassword(v.pw);
          if (bad) return bad;
          return resetData(v.pw);
        }}
        fields={[{ key: 'pw', label: 'Enter your password to confirm', placeholder: 'Enter your password', secure: true, required: true }]}
      />
      <FormModal
        visible={del}
        title="Delete account?"
        message="This permanently deletes your account and all associated financial records. This cannot be undone."
        submitLabel="Delete account"
        danger
        requireFilled
        onClose={() => setDel(false)}
        onSubmit={async (v) => {
          const bad = await onVerifyPassword(v.pw);
          if (bad) return bad;
          return onDeleteAccount(v.pw);
        }}
        fields={[{ key: 'pw', label: 'Enter your password to confirm', placeholder: 'Enter your password', secure: true, required: true }]}
      />
    </Screen>
  );
}