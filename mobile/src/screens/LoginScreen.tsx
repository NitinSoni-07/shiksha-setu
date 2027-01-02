import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../auth';
import { appConfig } from '../config';
import { theme } from '../theme';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { signIn } = useAuth();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      Alert.alert('Invalid mobile', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!password) {
      Alert.alert('Password required', 'Please enter your password.');
      return;
    }
    setBusy(true);
    try {
      const u = await signIn(mobile.trim(), password);
      Alert.alert('Welcome back!', `Signed in as ${u.name}.`);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Sign in failed', e instanceof Error ? e.message : 'Invalid mobile number or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandBox}>
          <View style={styles.logoCircle}>
            <Ionicons name="school" size={30} color={theme.colors.gold} />
          </View>
          <Text style={styles.brandName}>{appConfig.appName}</Text>
          <Text style={styles.brandTag}>Sign in to manage bookings, students &amp; enquiries</Text>
        </View>

        <View style={[styles.card, theme.shadow.card]}>
          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.inputRow}>
            <Text style={styles.prefix}>+91</Text>
            <TextInput
              value={mobile}
              onChangeText={setMobile}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={theme.colors.slate400}
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>Password</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholder="Enter password"
              placeholderTextColor={theme.colors.slate400}
              style={[styles.input, { paddingLeft: 12 }]}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.colors.slate500} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            disabled={busy}
            activeOpacity={0.88}
            onPress={handleLogin}
            style={[styles.submitBtn, busy && { opacity: 0.7 }]}
          >
            {busy ? <ActivityIndicator color={theme.colors.white} /> : <Text style={styles.submitText}>Sign In</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/reset-password`)}
            style={styles.linkBtn}
          >
            <Text style={styles.linkText}>Forgot password?</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.signupCard}>
          <Text style={styles.signupTitle}>New to {appConfig.appName}?</Text>
          <View style={styles.signupRow}>
            <TouchableOpacity
              style={styles.signupPill}
              onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/register`)}
            >
              <Text style={styles.signupPillText}>Register as Parent</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.signupPill, { backgroundColor: '#EEF2FF' }]}
              onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/register/teacher`)}
            >
              <Text style={[styles.signupPillText, { color: theme.colors.blue }]}>Register as Tutor</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.mist },
  scroll: { padding: 20, paddingTop: 32 },
  brandBox: { alignItems: 'center', marginBottom: 24 },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandName: { fontSize: 26, fontWeight: '900', color: theme.colors.navy },
  brandTag: { fontSize: 13, color: theme.colors.slate500, marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
  },
  label: { fontSize: 12, fontWeight: '700', color: theme.colors.slate700, marginTop: 12, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.mist,
    overflow: 'hidden',
  },
  prefix: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.navy,
    borderRightWidth: 1,
    borderRightColor: theme.colors.slate200,
  },
  input: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: 14,
    color: theme.colors.slate900,
  },
  eyeBtn: { paddingHorizontal: 12 },
  submitBtn: {
    marginTop: 20,
    backgroundColor: theme.colors.navy,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  submitText: { color: theme.colors.white, fontSize: 15, fontWeight: '800' },
  linkBtn: { marginTop: 14, alignItems: 'center' },
  linkText: { color: theme.colors.blue, fontSize: 13, fontWeight: '700' },
  signupCard: { marginTop: 22, alignItems: 'center' },
  signupTitle: { fontSize: 13, fontWeight: '700', color: theme.colors.slate500, marginBottom: 10 },
  signupRow: { flexDirection: 'row', gap: 10 },
  signupPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  signupPillText: { fontSize: 12, fontWeight: '800', color: theme.colors.navy },
});
