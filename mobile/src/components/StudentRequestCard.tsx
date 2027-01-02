import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatMode } from '../api';
import { theme } from '../theme';
import type { StudentNeed } from '../types';

type Props = {
  item: StudentNeed;
  onApply: () => void;
};

export default function StudentRequestCard({ item, onApply }: Props) {
  return (
    <View style={[styles.card, theme.shadow.card]}>
      <View style={styles.headerRow}>
        <View style={styles.refPill}>
          <Text style={styles.refText}>{item.refCode}</Text>
        </View>
        <View style={styles.boardPill}>
          <Text style={styles.boardText}>{item.board.replace('_', ' ')}</Text>
        </View>
      </View>

      <Text style={styles.title}>{item.className} Tuition Required</Text>

      <View style={styles.metaRow}>
        <Ionicons name="location-outline" size={14} color={theme.colors.slate500} />
        <Text style={styles.metaText}>
          {item.locality}, {item.city}
        </Text>
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="laptop-outline" size={14} color={theme.colors.slate500} />
        <Text style={styles.metaText}>{formatMode(item.preferredMode)}</Text>
      </View>

      {(item.subjects.length > 0 || item.subjectNote) && (
        <View style={styles.subjectsRow}>
          {item.subjects.map((sub) => (
            <View key={sub} style={styles.subjectChip}>
              <Text style={styles.subjectText}>{sub}</Text>
            </View>
          ))}
          {item.subjects.length === 0 && item.subjectNote ? (
            <View style={styles.subjectChip}>
              <Text style={styles.subjectText}>{item.subjectNote}</Text>
            </View>
          ) : null}
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.applicantsText}>
          {item.applicationsCount} tutor{item.applicationsCount === 1 ? '' : 's'} applied
        </Text>
        <TouchableOpacity activeOpacity={0.85} onPress={onApply} style={styles.applyBtn}>
          <Text style={styles.applyText}>Apply to Teach</Text>
          <Ionicons name="paper-plane-outline" size={13} color={theme.colors.white} />
        </TouchableOpacity>
      </View>
    </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  refText: {
    color: theme.colors.blue,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  boardPill: {
    backgroundColor: theme.colors.goldSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  boardText: {
    color: theme.colors.navy,
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.navy,
    marginTop: 10,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  metaText: {
    fontSize: 13,
    color: theme.colors.slate500,
  },
  subjectsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  subjectChip: {
    backgroundColor: theme.colors.slate100,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  subjectText: {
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
  applicantsText: {
    fontSize: 12,
    color: theme.colors.slate500,
    fontWeight: '600',
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.blue,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radius.md,
  },
  applyText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
