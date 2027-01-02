import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiRequest } from '../api';
import { theme } from '../theme';
import FilterChip from '../components/FilterChip';
import TutorCard from '../components/TutorCard';
import FocusStatusBar from '../components/FocusStatusBar';
import type { MainTabParamList, RefItem, RootStackParamList, TeacherSummary } from '../types';

export default function TutorsScreen() {
  const route = useRoute<RouteProp<MainTabParamList, 'Tutors'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [city, setCity] = useState(route.params?.initialCity || '');
  const [locality, setLocality] = useState('');
  const [mode, setMode] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>(route.params?.initialMode || 'ALL');
  const [subjectId, setSubjectId] = useState<string>(route.params?.initialSubjectId || '');
  const [classId, setClassId] = useState<string>('');
  const [sort, setSort] = useState<'recommended' | 'experience' | 'fee_asc'>('recommended');

  const [classes, setClasses] = useState<RefItem[]>([]);
  const [subjects, setSubjects] = useState<RefItem[]>([]);
  const [items, setItems] = useState<TeacherSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.initialCity !== undefined) setCity(route.params.initialCity);
    if (route.params?.initialMode !== undefined) setMode(route.params.initialMode);
    if (route.params?.initialSubjectId !== undefined) setSubjectId(route.params.initialSubjectId);
  }, [route.params]);

  useEffect(() => {
    apiRequest<{ classes: RefItem[]; subjects: RefItem[] }>('/api/meta')
      .then((res) => {
        setClasses(res.classes);
        setSubjects(res.subjects);
      })
      .catch(() => {});
  }, []);

  const fetchTeachers = useCallback(async () => {
    try {
      setError(null);
      const params = new URLSearchParams();
      params.set('sort', sort);
      if (city.trim()) params.set('city', city.trim());
      if (locality.trim()) params.set('locality', locality.trim());
      if (mode !== 'ALL') params.set('mode', mode);
      if (subjectId) params.set('subjectId', subjectId);
      if (classId) params.set('classId', classId);
      const res = await apiRequest<{ items: TeacherSummary[] }>(`/api/teachers?${params.toString()}`);
      setItems(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to fetch tutors.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [city, locality, mode, subjectId, classId, sort]);

  useEffect(() => {
    setLoading(true);
    void fetchTeachers();
  }, [fetchTeachers]);

  const clearFilters = () => {
    setCity('');
    setLocality('');
    setMode('ALL');
    setSubjectId('');
    setClassId('');
    setSort('recommended');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <FocusStatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Find Tutors</Text>
        <TouchableOpacity onPress={clearFilters}>
          <Text style={styles.resetText}>Reset</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.inputWrap}>
          <Ionicons name="location-outline" size={16} color={theme.colors.slate500} />
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="City (Ranchi)"
            placeholderTextColor={theme.colors.slate400}
            style={styles.input}
          />
        </View>
        <View style={styles.inputWrap}>
          <Ionicons name="navigate-outline" size={16} color={theme.colors.slate500} />
          <TextInput
            value={locality}
            onChangeText={setLocality}
            placeholder="Area (Lalpur)"
            placeholderTextColor={theme.colors.slate400}
            style={styles.input}
          />
        </View>
      </View>

      {/* Mode & Sort chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        <FilterChip label="All Modes" active={mode === 'ALL'} onPress={() => setMode('ALL')} />
        <FilterChip label="Home Tuition" active={mode === 'OFFLINE'} onPress={() => setMode('OFFLINE')} />
        <FilterChip label="Online" active={mode === 'ONLINE'} onPress={() => setMode('ONLINE')} />
        <View style={styles.divider} />
        <FilterChip label="Top Rated" active={sort === 'recommended'} onPress={() => setSort('recommended')} />
        <FilterChip label="Most Exp" active={sort === 'experience'} onPress={() => setSort('experience')} />
        <FilterChip label="Low Fee" active={sort === 'fee_asc'} onPress={() => setSort('fee_asc')} />
      </ScrollView>

      {/* Subjects chips */}
      {subjects.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <FilterChip label="All Subjects" active={!subjectId} onPress={() => setSubjectId('')} />
          {subjects.map((sub) => (
            <FilterChip
              key={sub.id}
              label={sub.name}
              active={subjectId === sub.id}
              onPress={() => setSubjectId(subjectId === sub.id ? '' : sub.id)}
            />
          ))}
        </ScrollView>
      )}

      {/* Classes chips */}
      {classes.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <FilterChip label="All Classes" active={!classId} onPress={() => setClassId('')} />
          {classes.map((cls) => (
            <FilterChip
              key={cls.id}
              label={cls.name}
              active={classId === cls.id}
              onPress={() => setClassId(classId === cls.id ? '' : cls.id)}
            />
          ))}
        </ScrollView>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.navy} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchTeachers}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void fetchTeachers();
              }}
              tintColor={theme.colors.navy}
            />
          }
          ListHeaderComponent={
            <Text style={styles.countText}>
              {items.length} tutor{items.length === 1 ? '' : 's'} found
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={34} color={theme.colors.slate400} />
              <Text style={styles.emptyTitle}>No matching tutors</Text>
              <Text style={styles.emptySub}>Try clearing a filter or searching a nearby area.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TutorCard
              teacher={item}
              onPress={() => navigation.navigate('TutorDetail', { id: item.id, name: item.name })}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.mist },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  title: { fontSize: 24, fontWeight: '900', color: theme.colors.navy },
  resetText: { fontSize: 13, fontWeight: '700', color: theme.colors.blue },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    paddingHorizontal: 10,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.slate900,
    paddingVertical: 10,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 18,
    backgroundColor: theme.colors.slate200,
    marginHorizontal: 2,
  },
  listContent: {
    padding: 16,
    paddingTop: 10,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.slate500,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  errorText: { color: theme.colors.rose, fontSize: 13, fontWeight: '600' },
  retryBtn: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  retryText: { color: theme.colors.white, fontWeight: '700' },
  emptyBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: theme.colors.navy },
  emptySub: { fontSize: 13, color: theme.colors.slate500, textAlign: 'center' },
});
