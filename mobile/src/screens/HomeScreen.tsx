import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiRequest } from '../api';
import { appConfig } from '../config';
import { useAuth } from '../auth';
import { theme } from '../theme';
import TutorCard from '../components/TutorCard';
import StudentRequestCard from '../components/StudentRequestCard';
import FocusStatusBar from '../components/FocusStatusBar';
import type { MainTabParamList, RefItem, RootStackParamList, StudentNeed, TeacherSummary } from '../types';

type HomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const { user } = useAuth();
  const [searchCity, setSearchCity] = useState('');
  const [teachers, setTeachers] = useState<TeacherSummary[]>([]);
  const [needs, setNeeds] = useState<StudentNeed[]>([]);
  const [subjects, setSubjects] = useState<RefItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [metaRes, tRes, nRes] = await Promise.all([
        apiRequest<{ classes: RefItem[]; subjects: RefItem[] }>('/api/meta'),
        apiRequest<{ items: TeacherSummary[] }>('/api/teachers?sort=recommended'),
        apiRequest<{ items: StudentNeed[] }>('/api/students/needs?sort=newest'),
      ]);
      setSubjects(metaRes.subjects.slice(0, 8));
      setTeachers(tRes.items.slice(0, 5));
      setNeeds(nRes.items.slice(0, 3));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load tutors right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadData();
  }, [loadData]);

  const submitSearch = () => {
    navigation.navigate('Tutors', { initialCity: searchCity.trim() || undefined });
  };

  return (
    <View style={styles.root}>
      <FocusStatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.gold} />}
      >
        {/* Zomato/Flipkart-style Hero Banner */}
        <LinearGradient colors={[theme.colors.navyDark, theme.colors.navy, theme.colors.blue]} style={styles.hero}>
          <SafeAreaView edges={['top']}>
            <View style={styles.topBar}>
              <View>
                <View style={styles.brandRow}>
                  <Ionicons name="school" size={18} color={theme.colors.gold} />
                  <Text style={styles.brand}>{appConfig.appName}</Text>
                </View>
                <View style={styles.locRow}>
                  <Ionicons name="location" size={13} color={theme.colors.gold} />
                  <Text style={styles.locText}>{appConfig.primaryCity} &amp; Online across India</Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => (user ? navigation.navigate('Account') : navigation.navigate('Login'))}
                style={styles.profilePill}
              >
                <Ionicons name="person-circle-outline" size={20} color={theme.colors.white} />
                <Text style={styles.profileText}>{user ? user.name.split(' ')[0] : 'Sign in'}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.heroTitle}>
              Find the right tutor,{'\n'}
              <Text style={styles.heroAccent}>book with confidence.</Text>
            </Text>

            {/* Search bar */}
            <View style={[styles.searchBox, theme.shadow.floating]}>
              <Ionicons name="search" size={19} color={theme.colors.slate500} />
              <TextInput
                value={searchCity}
                onChangeText={setSearchCity}
                placeholder="Search city (e.g. Ranchi, Patna)"
                placeholderTextColor={theme.colors.slate400}
                returnKeyType="search"
                onSubmitEditing={submitSearch}
                style={styles.searchInput}
              />
              <TouchableOpacity activeOpacity={0.85} onPress={submitSearch} style={styles.searchBtn}>
                <Text style={styles.searchBtnText}>Go</Text>
              </TouchableOpacity>
            </View>

            {/* Quick action shortcuts */}
            <View style={styles.quickRow}>
              <TouchableOpacity
                style={styles.quickCard}
                onPress={() => navigation.navigate('Tutors', { initialMode: 'OFFLINE' })}
              >
                <Ionicons name="home-outline" size={18} color={theme.colors.gold} />
                <Text style={styles.quickTitle}>Home Tutors</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickCard}
                onPress={() => navigation.navigate('Tutors', { initialMode: 'ONLINE' })}
              >
                <Ionicons name="videocam-outline" size={18} color={theme.colors.gold} />
                <Text style={styles.quickTitle}>Online Class</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('Requests')}>
                <Ionicons name="briefcase-outline" size={18} color={theme.colors.gold} />
                <Text style={styles.quickTitle}>Teach Jobs</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={styles.content}>
          {/* Subjects horizontal rail */}
          {subjects.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Popular Subjects</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Tutors', {})}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
                {subjects.map((sub) => (
                  <TouchableOpacity
                    key={sub.id}
                    activeOpacity={0.82}
                    onPress={() => navigation.navigate('Tutors', { initialSubjectId: sub.id })}
                    style={styles.subjectTile}
                  >
                    <View style={styles.subjectIcon}>
                      <Ionicons name="book-outline" size={18} color={theme.colors.blue} />
                    </View>
                    <Text style={styles.subjectName} numberOfLines={1}>
                      {sub.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={theme.colors.navy} />
              <Text style={styles.loadingText}>Loading verified tutors...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorBox}>
              <Ionicons name="cloud-offline-outline" size={28} color={theme.colors.rose} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={onRefresh}>
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Top Verified Tutors */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Top Verified Tutors</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Tutors', {})}>
                    <Text style={styles.seeAll}>View all</Text>
                  </TouchableOpacity>
                </View>
                {teachers.length === 0 ? (
                  <Text style={styles.emptyText}>No tutors available right now.</Text>
                ) : (
                  teachers.map((t) => (
                    <TutorCard
                      key={t.id}
                      teacher={t}
                      onPress={() => navigation.navigate('TutorDetail', { id: t.id, name: t.name })}
                    />
                  ))
                )}
              </View>

              {/* Latest Student Tuition Requirements */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Latest Tuition Requests</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Requests')}>
                    <Text style={styles.seeAll}>View all</Text>
                  </TouchableOpacity>
                </View>
                {needs.length === 0 ? (
                  <Text style={styles.emptyText}>No open student requirements right now.</Text>
                ) : (
                  needs.map((item) => (
                    <StudentRequestCard
                      key={item.id}
                      item={item}
                      onApply={() => navigation.navigate('Requests')}
                    />
                  ))
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.mist,
  },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  profileText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    color: theme.colors.white,
    fontSize: 27,
    fontWeight: '900',
    lineHeight: 33,
    marginTop: 20,
  },
  heroAccent: {
    color: theme.colors.gold,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    marginTop: 18,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.slate900,
    paddingVertical: 6,
  },
  searchBtn: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: theme.radius.md,
  },
  searchBtnText: {
    color: theme.colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  quickTitle: {
    color: theme.colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.navy,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.blue,
  },
  hList: {
    gap: 10,
    paddingRight: 10,
  },
  subjectTile: {
    width: 96,
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.md,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.slate200,
  },
  subjectIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  subjectName: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.slate700,
    textAlign: 'center',
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: theme.colors.slate500,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: theme.colors.roseSoft,
    borderRadius: theme.radius.lg,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: theme.colors.rose,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: theme.colors.navy,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: theme.radius.md,
  },
  retryText: {
    color: theme.colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  emptyText: {
    color: theme.colors.slate500,
    fontSize: 13,
    fontStyle: 'italic',
  },
});
