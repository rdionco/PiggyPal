import React from 'react';
import { Text as NativeText, TextInput as NativeInput, Platform } from 'react-native';
const fontFamily = Platform.select({ ios: 'System', android: 'sans-serif', web: '"Trebuchet MS", Arial, sans-serif', default: 'System' });
export const Text = React.forwardRef((props, ref) => <NativeText {...props} ref={ref} style={[{ fontFamily }, props.style]} />);
export const TextInput = React.forwardRef((props, ref) => <NativeInput {...props} ref={ref} style={[{ fontFamily }, props.style]} />);
