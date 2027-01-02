import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiRequest, formatINR } from '../api';
import { useAuth } from '../auth';
import { appConfig } from '../config';
import { theme } from '../theme';
import FocusStatusBar from '../components/FocusStatusBar';
import type { ParentDashboardData, RootStackParamList } from '../types';

export default function AccountScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, signOut, loading: authLoading } = useAuth();
  const [parentData, setParentData] = useState<ParentDashboardData | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadParentData = useCallback(async () => {
    if (!user || user.role !== 'PARENT') {
      setParentData(null);
      return;
    }
    setLoadingDash(true);
    try {
      const data = await apiRequest<ParentDashboardData>('/api/parent/dashboard');
      setParentData(data);
    } catch {
      // ignore transient error
    } finally {
      setLoadingDash(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    void loadParentData();
  }, [loadParentData]);

  if (authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.navy} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <FocusStatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadParentData();
            }}
            tintColor={theme.colors.navy}
          />
        }
      >
        <Text style={styles.pageTitle}>Account</Text>

        {!user ? (
          <View style={[styles.guestCard, theme.shadow.card]}>
            <View style={styles.guestIcon}>
              <Ionicons name="person-outline" size={32} color={theme.colors.navy} />
            </View>
            <Text style={styles.guestTitle}>Sign in to {appConfig.appName}</Text>
            <Text style={styles.guestSub}>
              Track enquiries, view tutor bookings, and manage your student profiles in one place.
            </Text>
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => navigation.navigate('Login')}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Sign In with Mobile</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={[styles.profileCard, theme.shadow.card]}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user.name[0]?.toUpperCase() || 'U'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userMeta}>+91 {user.mobile}</Text>
                <View style={styles.rolePill}>
                  <Text style={styles.roleText}>{user.role.replace('_', ' ')}</Text>
                </View>
              </View>
            </View>

            {user.role === 'PARENT' && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>My Enquiries &amp; Bookings</Text>
                {loadingDash ? (
                  <ActivityIndicator color={theme.colors.navy} style={{ marginVertical: 16 }} />
                ) : !parentData || parentData.enquiries.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>No enquiries yet. Browse tutors to send your first enquiry!</Text>
                  </View>
                ) : (
                  parentData.enquiries.map((enq) => (
                    <View key={enq.id} style={styles.enqCard}>
                      <View style={styles.enqHeader}>
                        <Text style={styles.enqTeacher}>{enq.teacher.name}</Text>
                        <View style={styles.statusPill}>
                          <Text style={styles.statusText}>{enq.status.replace('_', ' ')}</Text>
                        </View>
                      </View>
                      <Text style={styles.enqMeta}>
                        {enq.student.name} · {enq.schoolClass?.name || ''} {enq.subject?.name || ''}
                      </Text>
                      {enq.quotedAmount ? (
                        <Text style={styles.enqFee}>
                          Quoted Fee: {formatINR(enq.quotedAmount)} ({enq.pricePeriod || 'MONTHLY'})
                        </Text>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            )}

            {user.role === 'TEACHER' && (
              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/teacher`)}
              >
                <Ionicons name="speedometer-outline" size={20} color={theme.colors.blue} />
                <Text style={styles.menuText}>Open Tutor Web Dashboard</Text>
                <Ionicons name="open-outline" size={16} color={theme.colors.slate400} />
              </TouchableOpacity>
            )}

            {user.role === 'SUPER_ADMIN' && (
              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/admin`)}
              >
                <Ionicons name="shield-outline" size={20} color={theme.colors.blue} />
                <Text style={styles.menuText}>Open Admin Console (Web)</Text>
                <Ionicons name="open-outline" size={16} color={theme.colors.slate400} />
              </TouchableOpacity>
            )}
          </>
        )}

        {/* Helpful links */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>More</Text>
          <TouchableOpacity style={styles.menuRow} onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/contact`)}>
            <Ionicons name="headset-outline" size={20} color={theme.colors.navy} />
            <Text style={styles.menuText}>Contact Support</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.slate400} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuRow} onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/privacy`)}>
            <Ionicons name="lock-closed-outline" size={20} color={theme.colors.navy} />
            <Text style={styles.menuText}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.slate400} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuRow} onPress={() => Linking.openURL(`${appConfig.apiBaseUrl}/terms`)}>
            <Ionicons name="document-text-outline" size={20} color={theme.colors.navy} />
            <Text style={styles.menuText}>Terms &amp; Conditions</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.slate400} />
          </TouchableOpacity>
        </View>

        {user && (
          <TouchableOpacity activeOpacity={0.85} onPress={signOut} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={18} color={theme.colors.rose} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.mist },
  scroll: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontSize: 24, fontWeight: '900', color: theme.colors.navy, marginBottom: 14 },
  guestCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    marginBottom: 20,
  },
  guestIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  guestTitle: { fontSize: 18, fontWeight: '900', color: theme.colors.navy },
  guestSub: { fontSize: 13, color: theme.colors.slate500, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  primaryBtn: {
    marginTop: 18,
    width: '100%',
    backgroundColor: theme.colors.navy,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: theme.colors.white, fontSize: 14, fontWeight: '800' },
  profileCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    marginBottom: 18,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: theme.colors.gold, fontSize: 22, fontWeight: '900' },
  userName: { fontSize: 18, fontWeight: '900', color: theme.colors.navy },
  userMeta: { fontSize: 13, color: theme.colors.slate500, marginTop: 2 },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: theme.colors.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  roleText: { fontSize: 10, fontWeight: '800', color: theme.colors.navy },
  section: { marginBottom: 18 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: theme.colors.navy, marginBottom: 10 },
  emptyCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.md,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
  },
  emptyText: { fontSize: 13, color: theme.colors.slate500 },
  enqCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    marginBottom: 8,
  },
  enqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  enqTeacher: { fontSize: 15, fontWeight: '800', color: theme.colors.navy },
  statusPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  statusText: { fontSize: 10, fontWeight: '800', color: theme.colors.blue },
  enqMeta: { fontSize: 12, color: theme.colors.slate500, marginTop: 4 },
  enqFee: { fontSize: 12, fontWeight: '700', color: theme.colors.emerald, marginTop: 4 },
  menuRow: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    marginBottom: 8,
  },
  menuText: { flex: 1, fontSize: 14, fontWeight: '700', color: theme.colors.navy },
  logoutBtn: {
    marginTop: 4,
    backgroundColor: theme.colors.roseSoft,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: theme.colors.rose, fontSize: 14, fontWeight: '800' },
});
