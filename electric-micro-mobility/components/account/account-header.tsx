import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/wayfinder/ui';
import { FadeIn, MotionPressable } from '@/components/wayfinder/motion';
import { FontFamily, Type } from '@/constants/theme';
import { useWayfinder } from '@/hooks/use-wayfinder';

type Props = {
  displayName: string;
  email: string;
  phone?: string | null;
  memberSinceLabel: string;
  avatarLetter: string;
  verificationLabel: string;
  isVerified: boolean;
  profileCompletion: number;
  onEditProfile: () => void;
  onChangePhoto: () => void;
};

export function AccountHeader({
  displayName,
  email,
  phone,
  memberSinceLabel,
  avatarLetter,
  verificationLabel,
  isVerified,
  profileCompletion,
  onEditProfile,
  onChangePhoto,
}: Props) {
  const { c } = useWayfinder();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const completion = Math.min(100, Math.max(0, Math.round(profileCompletion)));
  const contact = [email, phone].filter(Boolean).join(' · ');

  return (
    <View style={[styles.wrap, { paddingTop: top + 24 }]}>
      <Text style={[Type.pageTitle, styles.pageTitle, { color: c.text }]} accessibilityRole="header">Account</Text>
      <FadeIn style={[styles.profile, { backgroundColor: c.surface, borderColor: c.line }]}>
      <View style={styles.row}>
        <MotionPressable
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          onPress={onChangePhoto}
          style={[styles.avatar, { backgroundColor: c.accentSoft }]}>
          <Text style={[styles.avatarText, { color: c.accentText }]}>{avatarLetter}</Text>
        </MotionPressable>
        <View style={styles.identity}>
          <Text style={[styles.name, { color: c.text }]} numberOfLines={2} accessibilityRole="header">
            {displayName}
          </Text>
          <View style={styles.status}>
            <Ionicons
              name={isVerified ? 'checkmark' : 'time-outline'}
              size={15}
              color={isVerified ? c.success : c.warning}
            />
            <Text style={[styles.statusText, { color: isVerified ? c.success : c.warning }]} numberOfLines={1}>
              {isVerified ? 'Verified rider' : verificationLabel}
            </Text>
          </View>
        </View>
        {width >= 420 ? <Button
          label="Edit profile"
          variant="secondary"
          onPress={onEditProfile}
          height={44}
          radius={22}
          style={styles.edit}
        /> : null}
      </View>
      {contact ? (
        <Text style={[Type.secondary, styles.meta, { color: c.muted }]} numberOfLines={2}>
          {contact}
        </Text>
      ) : null}
      <Text style={[Type.secondary, { color: c.muted }]}>{memberSinceLabel}</Text>
      <View style={styles.completionRow}>
        <Text style={[styles.completionLabel, { color: c.muted }]}>Profile complete</Text>
        <Text style={[styles.completionLabel, { color: c.accentText }]}>{completion}%</Text>
      </View>
      <View style={[styles.track, { backgroundColor: c.tile }]} accessibilityRole="progressbar"
        accessibilityLabel="Profile completion" accessibilityValue={{ min: 0, max: 100, now: completion }}>
        <View style={[styles.fill, { backgroundColor: c.accent, width: `${completion}%` }]} />
      </View>
      {width < 420 ? <Button label="Edit profile" variant="secondary" onPress={onEditProfile} height={44} style={styles.mobileEdit} /> : null}
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 20 },
  pageTitle: { marginBottom: 20, marginHorizontal: 4 },
  profile: { borderRadius: 24, borderWidth: 1, padding: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FontFamily.display, fontSize: 22 },
  identity: { flex: 1, minWidth: 0 },
  name: { fontFamily: FontFamily.display, fontSize: 24, lineHeight: 29, letterSpacing: -0.6 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusText: { fontFamily: FontFamily.bold, fontSize: 13 },
  edit: { paddingHorizontal: 14 },
  meta: { marginTop: 10 },
  completionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 8 },
  completionLabel: { fontFamily: FontFamily.medium, fontSize: 13 },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  mobileEdit: { marginTop: 16 },
});
