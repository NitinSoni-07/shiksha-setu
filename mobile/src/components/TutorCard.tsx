import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatINR, formatMode, formatPeriod } from '../api';
import { theme } from '../theme';
import type { TeacherSummary } from '../types';

type Props = {
  teacher: TeacherSummary;
  onPress: () => void;
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function TutorCard({ teacher, onPress }: Props) {
  const subjects = [...new Set(teacher.offerings.map((o) => o.subject?.name).filter(Boolean))].slice(0, 3) as string[];
  const classes = [...new Set(teacher.offerings.map((o) => o.schoolClass?.name).filter(Boolean))].slice(0, 2) as string[];
  const lowestPrice = teacher.prices[0];

  return (
    <TouchableOpacity activeOpacity={0.86} onPress={onPress} style={[styles.card, theme.shadow.card]}>
      <View style={styles.topRow}>
        {teacher.photoUrl && /^https?:\/\//i.test(teacher.photoUrl) ? (
          <Image source={{ uri: teacher.photoUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.initials}>{getInitials(teacher.name) || 'T'}</Text>
          </View>
        )}

        <View style={styles.infoCol}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {teacher.name}
            </Text>
            {teacher.verified && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="shield-checkmark" size={12} color={theme.colors.emerald} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}
          </View>
          <Text style={styles.qual} numberOfLines={1}>
            {teacher.qualification}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={13} color={theme.colors.slate500} />
            <Text style={styles.metaText} numberOfLines={1}>
              {teacher.city}
              {teacher.localities.length > 0 ? ` · ${teacher.localities.slice(0, 2).join(', ')}` : ''}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.chipRow}>
        <View style={styles.modeChip}>
          <Text style={styles.modeChipText}>{formatMode(teacher.mode)}</Text>
        </View>
        <View style={styles.expChip}>
          <Ionicons name="briefcase-outline" size={11} color={theme.colors.navy} />
          <Text style={styles.expChipText}>{teacher.experienceYears} yrs exp</Text>
        </View>
        {classes.map((c) => (
          <View key={c} style={styles.subjectChip}>
            <Text style={styles.subjectChipText}>{c}</Text>
          </View>
        ))}
        {subjects.map((s) => (
          <View key={s} style={styles.subjectChip}>
            <Text style={styles.subjectChipText}>{s}</Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.feeLabel}>{lowestPrice ? 'Starts from' : 'Fees'}</Text>
          <Text style={styles.feeValue}>
            {lowestPrice ? (
              <>
                {formatINR(lowestPrice.amount)}
                <Text style={styles.feePeriod}>{formatPeriod(lowestPrice.period)}</Text>
              </>
            ) : (
              'On request'
            )}
          </Text>
        </View>
        <View style={styles.ctaBtn}>
          <Text style={styles.ctaText}>View Profile</Text>
          <Ionicons name="arrow-forward" size={14} color={theme.colors.white} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.slate200,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: theme.colors.slate100,
  },
  avatarFallback: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: theme.colors.gold,
    fontSize: 19,
    fontWeight: '800',
  },
  infoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.navy,
    flexShrink: 1,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.emeraldSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.emerald,
  },
  qual: {
    fontSize: 12,
    color: theme.colors.slate500,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.slate500,
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  modeChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  modeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.blue,
  },
  expChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  expChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  subjectChip: {
    backgroundColor: theme.colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  subjectChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.slate700,
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.slate100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  feeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.slate500,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  feeValue: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.navy,
  },
  feePeriod: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.slate500,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.navy,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radius.md,
  },
  ctaText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
