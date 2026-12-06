import { Ionicons } from '@expo/vector-icons';
import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';

import { FontFamily, SurfaceStyle, Type } from '@/constants/theme';
import { useWayfinder } from '@/hooks/use-wayfinder';
import { haptics } from '@/lib/haptics';
import { MotionPressable } from './motion';

type ButtonVariant = 'primary' | 'secondary' | 'inverse' | 'text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  height?: number;
  radius?: number;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Pushes the label and trailing icon to opposite ends. */
  spread?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  height = 56,
  radius = 18,
  leading,
  trailing,
  spread = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const { c } = useWayfinder();
  const colors = {
    primary: { bg: c.accent, fg: c.onAccent, border: 'transparent' },
    secondary: { bg: c.surface, fg: c.text, border: c.line },
    inverse: { bg: c.inverse, fg: c.inverseText, border: 'transparent' },
    text: { bg: 'transparent', fg: c.accentText, border: 'transparent' },
  }[variant];
  const inactive = disabled || loading;

  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: height,
          paddingVertical: 12,
          borderRadius: radius,
          backgroundColor: colors.bg,
          borderColor: colors.border,
          borderWidth: variant === 'secondary' ? 1 : 0,
          justifyContent: spread ? 'space-between' : 'center',
          paddingHorizontal: spread ? 22 : 12,
          opacity: disabled ? 0.45 : pressed ? 0.86 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={colors.fg} />
      ) : (
        <>
          {leading}
          <Text style={[Type.button, { color: colors.fg, flexShrink: 1, textAlign: 'center' }]}>
            {label}
          </Text>
          {trailing}
        </>
      )}
    </MotionPressable>
  );
}

type IconButtonProps = {
  icon: ReactNode;
  onPress: () => void;
  label: string;
  variant?: 'outline' | 'inverse' | 'line';
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, onPress, label, variant = 'outline', size = 44, style }: IconButtonProps) {
  const { c } = useWayfinder();
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.8 : 1 },
        variant === 'inverse'
          ? { backgroundColor: c.inverse }
          : { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
        style,
      ]}>
      {icon}
    </MotionPressable>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  const { c } = useWayfinder();
  return (
    <IconButton label="Back" onPress={onPress} icon={<Ionicons name="arrow-back" size={22} color={c.text} />} />
  );
}

type FieldProps = TextInputProps & { label: string; style?: StyleProp<ViewStyle> };

/** A persistent label and a generous, clearly focused input. */
export function Field({ label, style, onFocus, onBlur, ...input }: FieldProps) {
  const { c } = useWayfinder();
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      <Text style={[styles.fieldLabel, { color: c.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        {...input}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          Type.input,
          styles.input,
          input.multiline && styles.inputMultiline,
          { color: c.text, backgroundColor: c.surface, borderColor: focused ? c.accentText : c.line },
        ]}
      />
    </View>
  );
}

export function DashedLine({ color, style }: { color?: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useWayfinder();
  return (
    <View style={[styles.dashed, style]} accessibilityElementsHidden importantForAccessibility="no">
      <Svg width="100%" height={2}>
        <Line x1="0" y1="1" x2="100%" y2="1" stroke={color ?? c.line} strokeWidth={2} strokeDasharray="6 5" />
      </Svg>
    </View>
  );
}

export function StatusPill({ label, color, filled = false }: { label: string; color: string; filled?: boolean }) {
  const { c } = useWayfinder();
  return (
    <View
      style={[
        styles.pill,
        filled ? { backgroundColor: color, borderColor: color } : { borderColor: color },
      ]}>
      <Text style={[styles.pillText, { color: filled ? c.onAccent : color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useWayfinder();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, style]}>{children}</View>;
}

/** Page title with room for the status bar. */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { c } = useWayfinder();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + 24 }]}>
      <Text style={[Type.pageTitle, { color: c.text }]} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={[styles.headerSub, { color: c.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ title, style }: { title: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useWayfinder();
  return (
    <View style={style}>
      <Text style={[Type.sectionTitle, { color: c.text }]} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

export function EmptyNote({ text }: { text: string }) {
  const { c } = useWayfinder();
  return <Text style={[styles.empty, { color: c.muted }]}>{text}</Text>;
}

export function EmptyState({ icon, title, description, action }: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  action?: { label: string; onPress: () => void };
}) {
  const { c } = useWayfinder();
  return (
    <Card style={styles.emptyState}>
      <View style={[styles.emptyIcon, { backgroundColor: c.accentSoft }]}>
        <Ionicons name={icon} size={28} color={c.accentText} />
      </View>
      <Text style={[Type.sectionTitle, { color: c.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[Type.secondary, { color: c.muted, textAlign: 'center' }]}>{description}</Text>
      {action ? <Button label={action.label} onPress={action.onPress} style={styles.emptyAction} height={48} /> : null}
    </Card>
  );
}

type UnderlineTabsProps<T extends string> = {
  options: { label: string; value: T }[];
  value: T;
  onChange: (next: T) => void;
  style?: StyleProp<ViewStyle>;
};

export function UnderlineTabs<T extends string>({ options, value, onChange, style }: UnderlineTabsProps<T>) {
  const { c } = useWayfinder();
  return (
    <View style={[styles.tabs, { backgroundColor: c.tile }, style]} accessibilityRole="tablist">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <MotionPressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (opt.value !== value) haptics.selection();
              onChange(opt.value);
            }}
            style={[styles.tab, active && { backgroundColor: c.surface }]}>
            <Text style={[styles.tabText, { color: active ? c.text : c.muted }, active && styles.tabTextActive]}>
              {opt.label}
            </Text>
          </MotionPressable>
        );
      })}
    </View>
  );
}

type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
};

type DialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  onRequestClose: () => void;
  actions: DialogAction[];
  children?: ReactNode;
  /**
   * Render over the screen instead of in a native Modal. Use right after closing another modal:
   * iOS can leave an invisible, touch-blocking layer when modals are swapped in the same tick.
   */
  inline?: boolean;
};

/** The card rises a little and settles with a soft spring, instead of popping in (e.g. the ride receipt). */
const DIALOG_ENTERING = FadeInDown.duration(260).springify().damping(18).stiffness(180);

/** Centered confirmation or result card, used in place of the older per-screen dialogs. */
export function Dialog({ visible, title, message, onRequestClose, actions, children, inline = false }: DialogProps) {
  const { c } = useWayfinder();
  const body = (
      <View style={[inline ? styles.inlineBackdrop : styles.backdrop, { backgroundColor: c.backdrop }]}>
        <Animated.View
          entering={DIALOG_ENTERING}
          style={[styles.dialog, { backgroundColor: c.surface, borderColor: c.line }]}>
          <Text style={[Type.sectionTitle, { color: c.text }]} accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text style={[styles.dialogMessage, { color: c.muted }]}>{message}</Text> : null}
          {children}
          <View style={styles.dialogActions}>
            {actions.map((a) => (
              <Button
                key={a.label}
                label={a.label}
                onPress={a.onPress}
                variant={a.variant}
                loading={a.loading}
                disabled={a.disabled}
                height={50}
                radius={16}
                style={styles.flex}
              />
            ))}
          </View>
        </Animated.View>
      </View>
  );
  if (inline) return visible ? body : null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      {body}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  button: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { fontFamily: FontFamily.semibold, fontSize: 14, lineHeight: 20, marginBottom: 8 },
  input: { minHeight: 54, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderRadius: 16 },
  inputMultiline: { minHeight: 116, textAlignVertical: 'top' },
  dashed: { height: 2, overflow: 'hidden' },
  pill: {
    minHeight: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: FontFamily.bold, fontSize: 12 },
  card: { ...SurfaceStyle, borderWidth: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 24 },
  headerSub: { fontFamily: FontFamily.regular, fontSize: 16, lineHeight: 23, marginTop: 6 },
  empty: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, paddingVertical: 8 },
  emptyState: { padding: 28, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyAction: { marginTop: 10, alignSelf: 'stretch' },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 18 },
  tab: { flex: 1, minHeight: 44, paddingHorizontal: 10, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  tabText: { fontFamily: FontFamily.semibold, fontSize: 15, textAlign: 'center' },
  tabTextActive: { fontFamily: FontFamily.bold },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  inlineBackdrop: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 20,
  },
  dialog: { width: '100%', maxWidth: 360, borderRadius: 26, borderWidth: 1, padding: 22, gap: 10 },
  dialogMessage: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 21 },
  dialogActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
});
