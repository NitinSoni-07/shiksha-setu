import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { theme } from '../theme';

type Props = {
  label: string;
  active: boolean;
  onPress: () => void;
};

export default function FilterChip({ label, active, onPress }: Props) {
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.chip, active ? styles.activeChip : styles.inactiveChip]}
    >
      <Text style={[styles.label, active ? styles.activeLabel : styles.inactiveLabel]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
  },
  activeChip: {
    backgroundColor: theme.colors.navy,
    borderColor: theme.colors.navy,
  },
  inactiveChip: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.slate200,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  activeLabel: {
    color: theme.colors.white,
  },
  inactiveLabel: {
    color: theme.colors.slate700,
  },
});
