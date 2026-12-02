import React from 'react';
import { Text as NativeText, TextInput as NativeInput, Platform } from 'react-native';
const fontFamily = Platform.select({ ios: 'System', android: 'sans-serif', web: 'Roboto, "Helvetica Neue", Arial, sans-serif', default: 'System' });

if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('roboto-font')) {
  const link = document.createElement('link');
  link.id = 'roboto-font';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;800;900&display=swap';
  document.head.appendChild(link);
}

export const brandStyle = { fontFamily: 'DynaPuff-Bold', fontWeight: 'normal' };
export const Text = React.forwardRef((props, ref) => <NativeText {...props} ref={ref} style={[{ fontFamily }, props.style]} />);
export const TextInput = React.forwardRef((props, ref) => <NativeInput {...props} ref={ref} style={[{ fontFamily }, props.style]} />);