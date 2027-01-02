import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiRequest, formatINR, formatMode, formatPeriod } from '../api';
import { useAuth } from '../auth';
import { theme } from '../theme';
import FilterChip from '../components/FilterChip';
import type { ParentDashboardData, RootStackParamList, TeacherDetail } from '../types';

export default function TutorDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'TutorDetail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();

  const [teacher, setTeacher] = useState<TeacherDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [students, setStudents] = useState<ParentDashboardData['students']>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedPriceId, setSelectedPriceId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ teacher: TeacherDetail }>(`/api/teachers/${route.params.id}`)
      .then((res) => setTeacher(res.teacher))
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load tutor profile.'))
      .finally(() => setLoading(false));
  }, [route.params.id]);

  const openEnquiryModal = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in as a Parent to send a tuition enquiry.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (user.role !== 'PARENT') {
      Alert.alert('Parent account needed', 'Only Parent accounts can send booking enquiries to tutors.');
      return;
    }
    try {
      const dash = await apiRequest<ParentDashboardData>('/api/parent/dashboard');
      setStudents(dash.students);
      if (dash.students[0]) setSelectedStudentId(dash.students[0].id);
      if (teacher?.prices[0]) setSelectedPriceId(teacher.prices[0].id);
      setEnquiryOpen(true);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not load your student profiles.');
    }
  };

  const submitEnquiry = async () => {
    if (!teacher) return;
    const price = teacher.prices.find((p) => p.id === selectedPriceId);
    if (!selectedStudentId || !price) {
      Alert.alert('Missing details', 'Please select a student and an available fee option.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          studentId: selectedStudentId,
          teacherId: teacher.id,
          subjectId: price.subjectId,
          priceId: price.id,
          message: message.trim() || undefined,
        }),
      });
      setEnquiryOpen(false);
      setMessage('');
      Alert.alert('Enquiry sent!', 'Your request has been sent. Track status from your Account tab.');
    } catch (e) {
      Alert.alert('Could not send enquiry', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.navy} />
      </View>
    );
  }

  if (error || !teacher) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Tutor not found.'}</Text>
      </View>
    );
  }

  const avgRating = teacher.reviews.length
    ? (teacher.reviews.reduce((sum, r) => sum + r.rating, 0) / teacher.reviews.length).toFixed(1)
    : null;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Header Card */}
        <View style={[styles.heroCard, theme.shadow.card]}>
          <View style={styles.row}>
            {teacher.photoUrl && /^https?:\/\//i.test(teacher.photoUrl) ? (
              <Image source={{ uri: teacher.photoUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.initials}>
                  {teacher.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() || '')
                    .join('')}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{teacher.name}</Text>
                {teacher.verified && <Ionicons name="shield-checkmark" size={18} color={theme.colors.emerald} />}
              </View>
              <Text style={styles.qual}>{teacher.qualification}</Text>
              <Text style={styles.loc}>
                {teacher.city} · {teacher.localities.join(', ')}
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{teacher.experienceYears}+ yrs</Text>
              <Text style={styles.statLabel}>Experience</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{formatMode(teacher.mode)}</Text>
              <Text style={styles.statLabel}>Mode</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{avgRating ? `★ ${avgRating}` : 'New'}</Text>
              <Text style={styles.statLabel}>{teacher.reviews.length} Reviews</Text>
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>About Tutor</Text>
          <Text style={styles.bio}>{teacher.bio}</Text>
        </View>

        {/* Fees */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Fee Structure</Text>
          {teacher.prices.length === 0 ? (
            <Text style={styles.muted}>No active fee options listed yet.</Text>
          ) : (
            teacher.prices.map((pr) => (
              <View key={pr.id} style={styles.priceRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.priceSubject}>
                    {pr.schoolClass?.name || 'Class'} · {pr.subject?.name || 'Subject'}
                  </Text>
                  <Text style={styles.priceMeta}>
                    {formatMode(pr.mode)} · {pr.period}
                  </Text>
                </View>
                <Text style={styles.priceAmount}>
                  {formatINR(pr.amount)}
                  <Text style={styles.pricePeriod}>{formatPeriod(pr.period)}</Text>
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Qualifications */}
        {teacher.qualifications.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Qualifications</Text>
            {teacher.qualifications.map((q) => (
              <View key={q.id} style={styles.qualRow}>
                <Ionicons name="ribbon-outline" size={16} color={theme.colors.blue} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.qualDegree}>{q.degree}</Text>
                  <Text style={styles.muted}>
                    {q.institution}
                    {q.year ? ` · ${q.year}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Reviews */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Parent Reviews</Text>
          {teacher.reviews.length === 0 ? (
            <Text style={styles.muted}>No approved reviews yet.</Text>
          ) : (
            teacher.reviews.map((r, idx) => (
              <View key={`${r.createdAt}-${idx}`} style={styles.reviewItem}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewAuthor}>{r.parent.name}</Text>
                  <Text style={styles.reviewRating}>{'★'.repeat(r.rating)}</Text>
                </View>
                {r.comment ? <Text style={styles.reviewText}>{r.comment}</Text> : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View style={[styles.stickyBar, theme.shadow.floating]}>
        <View>
          <Text style={styles.stickyLabel}>Starting fee</Text>
          <Text style={styles.stickyPrice}>
            {teacher.prices[0]
              ? `${formatINR(teacher.prices[0].amount)}${formatPeriod(teacher.prices[0].period)}`
              : 'On request'}
          </Text>
        </View>
        <TouchableOpacity activeOpacity={0.88} onPress={openEnquiryModal} style={styles.bookBtn}>
          <Text style={styles.bookBtnText}>Send Enquiry</Text>
          <Ionicons name="arrow-forward" size={16} color={theme.colors.white} />
        </TouchableOpacity>
      </View>

      {/* Enquiry Modal */}
      <Modal visible={enquiryOpen} animationType="slide" transparent onRequestClose={() => setEnquiryOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Send Tuition Enquiry</Text>
              <TouchableOpacity onPress={() => setEnquiryOpen(false)}>
                <Ionicons name="close" size={22} color={theme.colors.slate700} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              <Text style={styles.fieldLabel}>Select Student</Text>
              <View style={styles.wrapChips}>
                {students.map((st) => (
                  <FilterChip
                    key={st.id}
                    label={`${st.name} (${st.schoolClass.name})`}
                    active={selectedStudentId === st.id}
                    onPress={() => setSelectedStudentId(st.id)}
                  />
                ))}
              </View>

              <Text style={styles.fieldLabel}>Select Fee Option</Text>
              {teacher.prices.map((pr) => (
                <TouchableOpacity
                  key={pr.id}
                  onPress={() => setSelectedPriceId(pr.id)}
                  style={[styles.optionCard, selectedPriceId === pr.id && styles.optionCardActive]}
                >
                  <Text style={styles.optionTitle}>
                    {pr.schoolClass?.name} · {pr.subject?.name} ({formatMode(pr.mode)})
                  </Text>
                  <Text style={styles.optionPrice}>
                    {formatINR(pr.amount)}
                    {formatPeriod(pr.period)}
                  </Text>
                </TouchableOpacity>
              ))}

              <Text style={styles.fieldLabel}>Message (optional)</Text>
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Preferred timing, exam goals, etc."
                placeholderTextColor={theme.colors.slate400}
                multiline
                numberOfLines={3}
                style={styles.textArea}
              />
            </ScrollView>

            <TouchableOpacity
              disabled={submitting}
              onPress={submitEnquiry}
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            >
              {submitting ? (
                <ActivityIndicator color={theme.colors.white} />
              ) : (
                <Text style={styles.submitText}>Confirm &amp; Send Enquiry</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.mist },
  scroll: { padding: 16, paddingBottom: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: theme.colors.rose, fontSize: 14, fontWeight: '600' },
  heroCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  avatar: { width: 68, height: 68, borderRadius: 20 },
  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: theme.colors.gold, fontSize: 24, fontWeight: '900' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 20, fontWeight: '900', color: theme.colors.navy },
  qual: { fontSize: 13, color: theme.colors.slate700, marginTop: 2, fontWeight: '600' },
  loc: { fontSize: 12, color: theme.colors.slate500, marginTop: 3 },
  statsRow: {
    flexDirection: 'row',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: theme.colors.slate100,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 14, fontWeight: '800', color: theme.colors.navy },
  statLabel: { fontSize: 11, color: theme.colors.slate500, marginTop: 2 },
  sectionCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: theme.colors.navy, marginBottom: 10 },
  bio: { fontSize: 14, color: theme.colors.slate700, lineHeight: 21 },
  muted: { fontSize: 13, color: theme.colors.slate500 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.slate100,
  },
  priceSubject: { fontSize: 14, fontWeight: '700', color: theme.colors.slate900 },
  priceMeta: { fontSize: 11, color: theme.colors.slate500, marginTop: 2 },
  priceAmount: { fontSize: 16, fontWeight: '900', color: theme.colors.navy },
  pricePeriod: { fontSize: 11, fontWeight: '600', color: theme.colors.slate500 },
  qualRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 8 },
  qualDegree: { fontSize: 14, fontWeight: '700', color: theme.colors.slate900 },
  reviewItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.slate100,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewAuthor: { fontSize: 13, fontWeight: '700', color: theme.colors.navy },
  reviewRating: { fontSize: 12, color: theme.colors.gold },
  reviewText: { fontSize: 13, color: theme.colors.slate700, marginTop: 4, lineHeight: 19 },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: theme.colors.slate200,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stickyLabel: { fontSize: 11, color: theme.colors.slate500, fontWeight: '600' },
  stickyPrice: { fontSize: 19, fontWeight: '900', color: theme.colors.navy },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.blue,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: theme.radius.md,
  },
  bookBtnText: { color: theme.colors.white, fontSize: 14, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: theme.colors.navy },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: theme.colors.slate700, marginTop: 12, marginBottom: 6 },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionCard: {
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    borderRadius: theme.radius.md,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionCardActive: { borderColor: theme.colors.blue, backgroundColor: '#EEF2FF' },
  optionTitle: { fontSize: 13, fontWeight: '700', color: theme.colors.navy, flex: 1, marginRight: 8 },
  optionPrice: { fontSize: 13, fontWeight: '900', color: theme.colors.blue },
  textArea: {
    borderWidth: 1,
    borderColor: theme.colors.slate200,
    borderRadius: theme.radius.md,
    padding: 12,
    fontSize: 13,
    color: theme.colors.slate900,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  submitBtn: {
    marginTop: 16,
    backgroundColor: theme.colors.navy,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  submitText: { color: theme.colors.white, fontWeight: '800', fontSize: 14 },
});
