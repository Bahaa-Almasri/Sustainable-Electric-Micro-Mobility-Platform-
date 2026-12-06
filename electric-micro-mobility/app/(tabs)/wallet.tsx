import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { WalletSkeleton } from '@/components/screen-skeletons';
import { RouteIcon, TicketIcon } from '@/components/wayfinder/icons';
import { FadeIn } from '@/components/wayfinder/motion';
import { Button, Card, DashedLine, Dialog, EmptyNote, PageHeader, SectionTitle, StatusPill } from '@/components/wayfinder/ui';
import { FontFamily, LoaderAccent, Type } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useTabBarSpace, useWayfinder } from '@/hooks/use-wayfinder';
import { fetchRidePackages, fetchWalletOverview, purchaseRidePackage } from '@/lib/mobility-api';
import { toast } from '@/lib/toast';
import { formatUnits, formatUsd, getUnitPriceUsd, unitsToUsd } from '@/lib/units';
import type { PackageRow, PaymentMethodRow, WalletSummary, WalletTransactionRow } from '@/types/entities';

function formatDay(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function methodLabel(m: PaymentMethodRow): string {
  return `${m.brand ?? m.provider ?? 'Card'} •• ${m.last_four ?? '0000'}`;
}

/** The bundle with the biggest saving gets the "best value" highlight. */
function bestBundleId(bundles: PackageRow[]): string | null {
  let best: PackageRow | null = null;
  for (const pkg of bundles) {
    if ((pkg.bonus_percent ?? 0) <= 0) continue;
    if (!best || pkg.bonus_percent > best.bonus_percent) best = pkg;
  }
  return best?.package_id ?? null;
}

function purchaseMessage(pkg: PackageRow | null): string {
  if (!pkg) return '';
  const price = formatUsd(pkg.price);
  if (pkg.kind === 'money') {
    return `Add ${price} to your wallet. You get ${formatUnits(pkg.units)} at ${formatUsd(getUnitPriceUsd())} per unit.`;
  }
  const saving = pkg.bonus_percent > 0 ? ` That's ${pkg.bonus_percent}% off.` : '';
  return `Get ${formatUnits(pkg.units)} for ${price}.${saving}`;
}

export default function WalletScreen() {
  const { c } = useWayfinder();
  const tabBarSpace = useTabBarSpace();
  const { user } = useAuth();

  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [transactions, setTransactions] = useState<WalletTransactionRow[]>([]);
  const [methods, setMethods] = useState<PaymentMethodRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [pendingPackage, setPendingPackage] = useState<PackageRow | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const screenFocusRef = useRef(false);

  const topUps = useMemo(() => packages.filter((p) => p.kind === 'money'), [packages]);
  const bundles = useMemo(() => packages.filter((p) => p.kind === 'units'), [packages]);
  const featuredId = useMemo(() => bestBundleId(bundles), [bundles]);
  const defaultMethod = useMemo(() => methods.find((m) => m.is_default) ?? methods[0] ?? null, [methods]);

  const balance = wallet?.balance_units ?? 0;
  const unitPrice = wallet?.unit_price_usd ?? getUnitPriceUsd();

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const [pkgRes, overview] = await Promise.all([fetchRidePackages(), fetchWalletOverview()]);

        setPackages(!pkgRes.error && pkgRes.data ? pkgRes.data : []);

        if (!overview.error) {
          setWallet(overview.wallet);
          setTransactions(overview.transactions);
          setMethods(overview.payment_methods);
        } else {
          setWallet(null);
          setTransactions([]);
          setMethods([]);
        }
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      const silent = screenFocusRef.current;
      screenFocusRef.current = true;
      void load({ silent });
    }, [load])
  );

  function onBuy(pkg: PackageRow) {
    setPurchaseError(null);
    setPendingPackage(pkg);
  }

  async function confirmPurchase() {
    if (!user || !pendingPackage || buyingId) return;
    const pkg = pendingPackage;
    setPurchaseError(null);
    setBuyingId(pkg.package_id);
    try {
      const { error, data } = await purchaseRidePackage(user.id, pkg);
      if (error) { setPurchaseError(error); return; }
      setPendingPackage(null);
      toast.success(`${formatUnits(data?.units_added ?? pkg.units)} added`, {
        message: data ? `Your balance is now ${formatUnits(data.balance_units)}.` : undefined,
      });
      void load({ silent: true });
    } finally { setBuyingId(null); }
  }

  function onPaymentMethods() {
    toast.info('Coming soon', { message: 'Adding a payment method is not available yet.' });
  }

  if (loading && !refreshing) {
    return <WalletSkeleton pageBg={c.bg} cardBg={c.surface} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={LoaderAccent} colors={[LoaderAccent]} />
      }>
      <View style={styles.pageHeader}>
        <PageHeader title="Wallet" subtitle="Rides cost an unlock fee plus a rate per minute, paid in units." />
      </View>

      <FadeIn style={[styles.balance, { backgroundColor: c.accent }]}>
        <View style={styles.balanceTop}>
          <View style={styles.sectionRow}>
            <Text style={[Type.label, styles.balanceLabel, { color: c.onAccent }]}>BALANCE</Text>
            <TicketIcon color={c.onAccent} size={24} />
          </View>
          <View style={styles.balanceRow}>
            <Text style={[styles.balanceValue, { color: c.onAccent }]} accessibilityLabel={`Balance ${formatUnits(balance)}`}>
              {Number(balance.toFixed(2)).toString()}
            </Text>
            <Text style={[styles.balanceUnit, { color: c.onAccent }]}>{Math.abs(balance) === 1 ? 'unit' : 'units'}</Text>
          </View>
          <Text style={[styles.balanceUsd, { color: c.onAccent }]}>
            ≈ {formatUsd(wallet?.balance_usd ?? unitsToUsd(balance))} · 1 unit = {formatUsd(unitPrice)}
          </Text>
        </View>
        <View style={styles.tear}>
          <View style={[styles.notch, styles.notchLeft, { backgroundColor: c.bg }]} />
          <DashedLine color={c.onAccent} style={styles.tearLine} />
          <View style={[styles.notch, styles.notchRight, { backgroundColor: c.bg }]} />
        </View>
        <View style={styles.balanceBottom}>
          <Text style={[styles.balanceMeta, { color: c.onAccent }]} numberOfLines={2}>
            {balance < 0
              ? 'Your last ride went past your balance. Top up to ride again.'
              : balance === 0
                ? 'Top up to start riding.'
                : 'Enough for your next ride.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Payment methods"
            onPress={onPaymentMethods}
            hitSlop={12}>
            <Text style={[styles.balanceCard, { color: c.onAccent }]} numberOfLines={1}>
              {defaultMethod ? methodLabel(defaultMethod) : 'Add card +'}
            </Text>
          </Pressable>
        </View>
        {balance > 0 ? (
          <Button label="Find a ride" variant="inverse" onPress={() => router.push('/(tabs)/map' as Href)}
            height={48} radius={16} style={styles.findRide} />
        ) : null}
      </FadeIn>

      <SectionTitle title="Top up" style={styles.section} />
      {topUps.length === 0 ? (
        <View style={styles.pad}>
          <EmptyNote text="No top-ups available yet." />
        </View>
      ) : (
        <View style={styles.topUps}>
          {topUps.map((pkg) => (
            <Pressable
              key={pkg.package_id}
              accessibilityRole="button"
              accessibilityLabel={`Top up ${formatUsd(pkg.price)} for ${formatUnits(pkg.units)}`}
              onPress={() => onBuy(pkg)}
              disabled={!!buyingId}
              style={({ pressed }) => [
                styles.topUp,
                { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? 0.85 : 1 },
              ]}>
              <Text style={[styles.topUpPrice, { color: c.text }]}>{formatUsd(pkg.price).replace('.00', '')}</Text>
              <Text style={[Type.secondary, { color: c.muted }]}>{formatUnits(pkg.units)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <SectionTitle title="Unit bundles" style={styles.section} />
      {bundles.length === 0 ? (
        <View style={styles.pad}>
          <EmptyNote text="No bundles available yet." />
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packages}>
          {bundles.map((pkg) => {
            const featured = pkg.package_id === featuredId;
            const perUnit = pkg.units > 0 && pkg.price != null ? pkg.price / pkg.units : null;
            return (
              <View
                key={pkg.package_id}
                style={[
                  styles.package,
                  featured
                    ? { backgroundColor: c.inverse, borderColor: c.inverse }
                    : { backgroundColor: c.surface, borderColor: c.line },
                ]}>
                {pkg.bonus_percent > 0 ? (
                  <View style={[styles.valueBadge, { backgroundColor: featured ? c.accent : c.accentSoft }]}>
                    <Text style={[styles.valueBadgeText, { color: featured ? c.onAccent : c.accentText }]}>
                      {featured ? `BEST VALUE · ${pkg.bonus_percent}% OFF` : `${pkg.bonus_percent}% OFF`}
                    </Text>
                  </View>
                ) : <View style={styles.badgeSpace} />}
                <Text style={[styles.packageName, { color: featured ? c.inverseText : c.text }]} numberOfLines={1}>
                  {pkg.title ?? 'Bundle'}
                </Text>
                <Text style={[styles.packageCount, { color: featured ? c.inverseText : c.text }]}>
                  {Number(pkg.units.toFixed(2)).toString()}
                </Text>
                <Text style={[Type.label, { color: featured ? c.inverseMuted : c.muted }]}>UNITS</Text>
                {perUnit != null ? (
                  <Text style={[Type.secondary, { color: featured ? c.inverseMuted : c.muted, marginTop: 6 }]}>
                    {formatUsd(perUnit)} / unit
                  </Text>
                ) : null}
                <DashedLine color={featured ? c.inverseMuted : c.line} style={styles.packageTear} />
                <Button
                  label={formatUsd(pkg.price)}
                  variant={featured ? 'primary' : 'secondary'}
                  onPress={() => onBuy(pkg)}
                  loading={buyingId === pkg.package_id}
                  height={44}
                  radius={14}
                  style={styles.buy}
                  accessibilityLabel={`Buy ${formatUnits(pkg.units)} for ${formatUsd(pkg.price)}`}
                />
              </View>
            );
          })}
        </ScrollView>
      )}

      <SectionTitle title="Activity" style={styles.section} />
      {transactions.length === 0 ? (
        <View style={styles.pad}>
          <EmptyNote text="Top-ups and ride charges will show up here." />
        </View>
      ) : (
        <Card style={styles.list}>
          {transactions.map((t, i) => {
            const credit = t.units >= 0;
            return (
              <View key={t.transaction_id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: c.line }]}>
                <View style={[styles.rowIcon, { backgroundColor: credit ? c.accentSoft : c.tile }]}>
                  {credit
                    ? <Ionicons name="add" size={20} color={c.accentText} />
                    : <RouteIcon color={c.text} size={20} />}
                </View>
                <View style={styles.rowText}>
                  <Text style={[Type.body, { color: c.text }]} numberOfLines={1}>
                    {t.description ?? (credit ? 'Top up' : 'Ride')}
                  </Text>
                  <Text style={[Type.secondary, { color: c.muted }]} numberOfLines={1}>
                    {[formatDay(t.created_at), `Balance ${formatUnits(t.balance_after)}`].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <View style={styles.amountCol}>
                  <Text style={[styles.amount, { color: credit ? c.success : c.text }]}>
                    {credit ? '+' : '−'}{formatUnits(Math.abs(t.units))}
                  </Text>
                  <Text style={[Type.secondary, { color: c.muted }]}>{formatUsd(Math.abs(t.amount_usd))}</Text>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      <View style={[styles.sectionRow, styles.section]}>
        <SectionTitle title="Payment methods" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add payment method"
          onPress={onPaymentMethods}
          hitSlop={12}>
          <Ionicons name="add" size={26} color={c.text} />
        </Pressable>
      </View>
      {methods.length === 0 ? (
        <View style={styles.pad}>
          <EmptyNote text="No saved payment methods." />
        </View>
      ) : (
        <Card style={styles.list}>
          {methods.map((m, i) => (
            <View key={m.method_id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: c.line }]}>
              <View style={[styles.rowIcon, { backgroundColor: c.tile }]}>
                <MaterialIcons name="credit-card" size={20} color={c.text} />
              </View>
              <Text style={[Type.body, styles.rowText, { color: c.text }]} numberOfLines={1}>
                {methodLabel(m)}
              </Text>
              {m.is_default ? <StatusPill label="Default" color={c.muted} /> : null}
            </View>
          ))}
        </Card>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="View ride history"
        onPress={() => router.push('/(tabs)/account' as Href)}
        style={({ pressed }) => [styles.history, { borderColor: c.line, opacity: pressed ? 0.8 : 1 }]}>
        <View style={[styles.rowIcon, { backgroundColor: c.tile }]}>
          <RouteIcon color={c.text} size={20} />
        </View>
        <Text style={[Type.body, styles.rowText, { color: c.text }]}>View ride history</Text>
        <Ionicons name="chevron-forward" size={18} color={c.muted} />
      </Pressable>
    </ScrollView>
    <Dialog visible={!!pendingPackage}
      title={pendingPackage?.kind === 'money' ? 'Top up your wallet' : 'Buy a unit bundle'}
      message={purchaseMessage(pendingPackage)}
      onRequestClose={() => { if (!buyingId) setPendingPackage(null); }}
      actions={[
        { label: 'Cancel', variant: 'secondary', disabled: !!buyingId, onPress: () => setPendingPackage(null) },
        { label: `Pay ${formatUsd(pendingPackage?.price)}`, loading: !!buyingId, onPress: () => void confirmPurchase() },
      ]}>
      {purchaseError ? <Text style={[Type.secondary, { color: c.accentText }]} accessibilityRole="alert" accessibilityLiveRegion="assertive">{purchaseError}</Text> : null}
    </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  pageHeader: { marginHorizontal: -20 },
  pad: { paddingHorizontal: 8 },
  balance: { borderRadius: 26 },
  balanceTop: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 12 },
  balanceLabel: { fontFamily: FontFamily.bold },
  balanceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  balanceValue: { fontFamily: FontFamily.display, fontSize: 64, lineHeight: 74, letterSpacing: -2 },
  balanceUnit: { fontFamily: FontFamily.bold, fontSize: 17 },
  balanceUsd: { fontFamily: FontFamily.semibold, fontSize: 14, opacity: 0.85 },
  tear: { height: 24, justifyContent: 'center' },
  tearLine: { marginHorizontal: 18, opacity: 0.45 },
  notch: { position: 'absolute', top: 0, width: 24, height: 24, borderRadius: 12 },
  notchLeft: { left: -12 },
  notchRight: { right: -12 },
  balanceBottom: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingBottom: 14 },
  balanceMeta: { flex: 1, fontFamily: FontFamily.semibold, fontSize: 14 },
  balanceCard: { fontFamily: FontFamily.bold, fontSize: 14 },
  findRide: { marginHorizontal: 20, marginBottom: 20, marginTop: 4 },
  section: { marginTop: 28, marginBottom: 14, marginHorizontal: 4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topUps: { flexDirection: 'row', gap: 10 },
  topUp: { flex: 1, borderWidth: 1, borderRadius: 18, paddingVertical: 16, alignItems: 'center', gap: 2 },
  topUpPrice: { fontFamily: FontFamily.display, fontSize: 26, letterSpacing: -0.5 },
  packages: { gap: 12, paddingVertical: 2 },
  package: { width: 166, borderWidth: 1, borderRadius: 22, padding: 16 },
  packageName: { fontFamily: FontFamily.semibold, fontSize: 16 },
  valueBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginBottom: 12 },
  valueBadgeText: { fontFamily: FontFamily.bold, fontSize: 10, letterSpacing: 0.5 },
  badgeSpace: { height: 33 },
  packageCount: { fontFamily: FontFamily.display, fontSize: 36, lineHeight: 42, letterSpacing: -1, marginTop: 6 },
  packageTear: { marginVertical: 12 },
  buy: { paddingHorizontal: 2 },
  list: { paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, minWidth: 0 },
  amountCol: { alignItems: 'flex-end' },
  amount: { fontFamily: FontFamily.display, fontSize: 17 },
  history: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, padding: 12, borderWidth: 1, borderRadius: 20 },
});
