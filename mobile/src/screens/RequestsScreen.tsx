import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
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
import { apiRequest } from '../api';
import { useAuth } from '../auth';
import { theme } from '../theme';
import FilterChip from '../components/FilterChip';
import StudentRequestCard from '../components/StudentRequestCard';
import FocusStatusBar from '../components/FocusStatusBar';
import type { Board, StudentNeed } from '../types';

export default function RequestsScreen() {
  const { user } = useAuth();
  const [mode, setMode] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [board, setBoard] = useState<'ALL' | Board>('ALL');
  const [items, setItems] = useState<StudentNeed[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedNeed, setSelectedNeed] = useState<StudentNeed | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [applicantMobile, setApplicantMobile] = useState('');
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState('1');
  const [subjectNote, setSubjectNote] = useState('');
  const [expectedFee, setExpectedFee] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadNeeds = useCallback(async () => {
    try {
      const params = new URLSearchParams({ sort: 'newest' });
      if (mode !== 'ALL') params.set('mode', mode);
      if (board !== 'ALL') params.set('board', board);
      const res = await apiRequest<{ items: StudentNeed[] }>(`/api/students/needs?${params.toString()}`);
      setItems(res.items);
    } catch {
      // leave previous state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mode, board]);

  useEffect(() => {
    setLoading(true);
    void loadNeeds();
  }, [loadNeeds]);

  const openApply = (item: StudentNeed) => {
    setSelectedNeed(item);
    setApplicantName(user?.name || '');
    setApplicantMobile(user?.mobile || '');
    setSubjectNote(item.subjects.join(', ') || item.subjectNote || '');
  };

  const submitApplication = async () => {
    if (!selectedNeed) return;
    if (!/^[6-9]\d{9}$/.test(applicantMobile.trim())) {
      Alert.alert('Invalid mobile', 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/students/apply', {
        method: 'POST',
        body: JSON.stringify({
          studentId: selectedNeed.id,
          applicantName: applicantName.trim(),
          applicantMobile: applicantMobile.trim(),
          qualification: qualification.trim(),
          experienceYears: Number(experienceYears) || 0,
          subjectNote: subjectNote.trim(),
          expectedFee: expectedFee.trim() ? Number(expectedFee.trim()) : undefined,
          message: message.trim(),
        }),
      });
      setSelectedNeed(null);
      setQualification('');
      setExpectedFee('');
      setMessage('');
      Alert.alert('Application sent!', 'The parent & admin team will review your offer and contact you.');
      void loadNeeds();
    } catch (e) {
      Alert.alert('Could not apply', e instanceof Error ? e.message : 'Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <FocusStatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Student Requests</Text>
        <Text style={styles.subtitle}>Open tuition requirements across India</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        <FilterChip label="All" active={mode === 'ALL'} onPress={() => setMode('ALL')} />
        <FilterChip label="Home Tuition" active={mode === 'OFFLINE'} onPress={() => setMode('OFFLINE')} />
        <FilterChip label="Online" active={mode === 'ONLINE'} onPress={() => setMode('ONLINE')} />
        <View style={styles.divider} />
        <FilterChip label="All Boards" active={board === 'ALL'} onPress={() => setBoard('ALL')} />
        <FilterChip label="CBSE" active={board === 'CBSE'} onPress={() => setBoard('CBSE')} />
        <FilterChip label="ICSE" active={board === 'ICSE'} onPress={() => setBoard('ICSE')} />
      </ScrollView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.navy} />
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
                void loadNeeds();
              }}
              tintColor={theme.colors.navy}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="document-text-outline" size={34} color={theme.colors.slate400} />
              <Text style={styles.emptyTitle}>No open requests</Text>
              <Text style={styles.emptySub}>Check back soon for new tuition requirements.</Text>
            </View>
          }
          renderItem={({ item }) => <StudentRequestCard item={item} onApply={() => openApply(item)} />}
        />
      )}

      {/* Apply to Teach Modal */}
      <Modal visible={Boolean(selectedNeed)} animationType="slide" transparent onRequestClose={() => setSelectedNeed(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Apply · {selectedNeed?.refCode}</Text>
              <TouchableOpacity onPress={() => setSelectedNeed(null)}>
                <Ionicons name="close" size={22} color={theme.colors.slate700} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 410 }}>
              <Text style={styles.label}>Your Full Name</Text>
              <TextInput value={applicantName} onChangeText={setApplicantName} style={styles.input} placeholder="e.g. Rahul Verma" />

              <Text style={styles.label}>Mobile Number (10 digits)</Text>
              <TextInput
                value={applicantMobile}
                onChangeText={setApplicantMobile}
                keyboardType="phone-pad"
                maxLength={10}
                style={styles.input}
                placeholder="9876543210"
              />

              <Text style={styles.label}>Qualification</Text>
              <TextInput value={qualification} onChangeText={setQualification} style={styles.input} placeholder="e.g. M.Sc Mathematics, B.Ed" />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Experience (yrs)</Text>
                  <TextInput value={experienceYears} onChangeText={setExperienceYears} keyboardType="number-pad" style={styles.input} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Expected Fee (₹)</Text>
                  <TextInput value={expectedFee} onChangeText={setExpectedFee} keyboardType="number-pad" style={styles.input} placeholder="Optional" />
                </View>
              </View>

              <Text style={styles.label}>Subjects you can teach</Text>
              <TextInput value={subjectNote} onChangeText={setSubjectNote} style={styles.input} placeholder="Mathematics, Science" />

              <Text style={styles.label}>Short message to parent</Text>
              <TextInput
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
                placeholder="Share your teaching approach and availability."
              />
            </ScrollView>

            <TouchableOpacity
              disabled={submitting}
              onPress={submitApplication}
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            >
              {submitting ? <ActivityIndicator color={theme.colors.white} /> : <Text style={styles.submitText}>Submit Application</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.mist },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: '900', color: theme.colors.navy },
  subtitle: { fontSize: 12, color: theme.colors.slate500, marginTop: 2 },
  filterRow: { paddingHorizontal: 16, paddingVertical: 6, gap: 8, alignItems: 'center' },
  divider: { width: 1, height: 18, backgroundColor: theme.colors.slate200 },
  listContent: { padding: 16, paddingTop: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: theme.colors.navy },
  emptySub: { fontSize: 13, color: theme.colors.slate500 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: theme.colors.navy },
  label: { fontSize: 12, fontWeight: '700', color: theme.colors.slate700, marginTop: 10, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.slate900,
    backgroundColor: theme.colors.white,
  },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  twoCol: { flexDirection: 'row', gap: 10 },
  submitBtn: {
    marginTop: 16,
    backgroundColor: theme.colors.blue,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  submitText: { color: theme.colors.white, fontWeight: '800', fontSize: 14 },
});
