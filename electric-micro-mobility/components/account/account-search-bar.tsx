import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { FontFamily } from '@/constants/theme';
import { useWayfinder } from '@/hooks/use-wayfinder';
import { MotionPressable } from '@/components/wayfinder/motion';

type Props = {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  colors: {
    text: string;
    muted: string;
  };
};

export function AccountSearchBar({ value, onChangeText, placeholder = 'Search settings', colors }: Props) {
  const { c } = useWayfinder();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.wrap, { backgroundColor: c.surface, borderColor: focused ? c.accentText : c.line }]}>
      <Ionicons name="search" size={18} color={colors.text} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={[styles.input, { color: colors.text }]}
        autoCorrect={false}
        autoCapitalize="none"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={placeholder}
      />
      {value ? <MotionPressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Clear settings search" style={styles.clear}>
        <Ionicons name="close-circle" size={20} color={colors.muted} />
      </MotionPressable> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 24,
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 16,
    paddingVertical: 14,
  },
  clear: { width: 32, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
