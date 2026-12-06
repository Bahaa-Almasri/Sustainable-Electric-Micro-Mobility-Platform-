import { StyleSheet, Text, View } from 'react-native';

import { Dialog } from '@/components/wayfinder/ui';
import { FontFamily, Type } from '@/constants/theme';
import { useWayfinder } from '@/hooks/use-wayfinder';
import { formatUnlockRateLine, type EndRideBilling } from '@/lib/mobility-api';
import { formatUnits, formatUnitsWithUsd, formatUsd, unitsToUsd } from '@/lib/units';

type RideEndReceiptModalProps = {
  visible: boolean;
  billing: EndRideBilling | null;
  onClose: () => void;
};

export function RideEndReceiptModal({ visible, billing, onClose }: RideEndReceiptModalProps) {
  const { c } = useWayfinder();
  const p = billing?.pricing;
  const rateLine = p ? formatUnlockRateLine(p) : null;
  const minutes = billing?.duration_minutes ?? 0;
  const total = billing?.units_charged ?? billing?.total_price ?? 0;
  const perMinTotal = p != null ? minutes * p.price_per_minute : 0;
  const usd = billing?.amount_usd ?? unitsToUsd(total);
  const balance = billing?.balance_units;

  return (
    <Dialog
      visible={Boolean(visible && billing)}
      title="Ride complete"
      message={rateLine ?? undefined}
      onRequestClose={onClose}
      actions={[{ label: 'OK', onPress: onClose }]}>
      <View style={[styles.breakdown, { borderColor: c.line }]}>
        <Row label="Duration" value={`${minutes} min`} />
        {p != null ? (
          <>
            <Row label="Unlock fee" value={formatUnits(p.initial_fee)} />
            <Row
              label={`Ride time (${minutes} × ${formatUnits(p.price_per_minute, { short: true })}/min)`}
              value={formatUnits(perMinTotal)}
            />
          </>
        ) : null}
      </View>
      <View style={styles.total}>
        <Text style={[Type.label, { color: c.muted }]}>TOTAL</Text>
        <View style={styles.totalRight}>
          <Text style={[styles.totalValue, { color: c.text }]}>{formatUnits(total)}</Text>
          <Text style={[Type.secondary, { color: c.muted }]}>{formatUsd(usd)}</Text>
        </View>
      </View>
      {balance != null ? (
        <Text style={[Type.secondary, styles.balance, { color: balance < 0 ? c.accentText : c.muted }]}>
          Wallet balance: {formatUnitsWithUsd(balance)}
        </Text>
      ) : null}
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { c } = useWayfinder();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: c.muted }]} numberOfLines={2}>
        {label}
      </Text>
      <Text style={[styles.rowValue, { color: c.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  breakdown: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 10, gap: 8, marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowLabel: { flex: 1, fontFamily: FontFamily.regular, fontSize: 14 },
  rowValue: { fontFamily: FontFamily.bold, fontSize: 14 },
  total: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 },
  totalValue: { fontFamily: FontFamily.display, fontSize: 40, letterSpacing: -1.5 },
  totalRight: { alignItems: 'flex-end' },
  balance: { marginTop: 8 },
});
