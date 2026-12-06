import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EndRideConfirmSheet } from '@/components/end-ride-confirm-sheet';
import { MotionPressable } from '@/components/wayfinder/motion';
import { RouteStop } from '@/components/wayfinder/route';
import { Button, IconButton } from '@/components/wayfinder/ui';
import { FontFamily, SurfaceStyle, Type } from '@/constants/theme';
import { useRideDistance } from '@/hooks/use-ride-distance';
import { useWayfinder } from '@/hooks/use-wayfinder';
import { distanceMetersBetween } from '@/lib/geo-distance';
import { fetchVehicleDetail } from '@/lib/mobility-api';
import { elapsedSeconds, estimateRideCost, formatClock, formatRideDuration } from '@/lib/ride-time';
import { formatUnits } from '@/lib/units';
import { estimateRangeKm, getVehicleImageSource, getVehicleVisual, vehicleKindFromDbType } from '@/lib/vehicle-image-map';
import type { RidePricingCatalog, RideRowWithVehicle, StationRow, VehicleWithState } from '@/types/entities';

const START_STATION_RADIUS_M = 300;

export const ActiveRideStatusChip = memo(function ActiveRideStatusChip() {
  const { c } = useWayfinder();
  return (
    <View style={[styles.chip, { backgroundColor: c.inverse }]}>
      <View style={[styles.chipDot, { backgroundColor: c.accent }]} />
      <Text style={[styles.chipText, { color: c.inverseText }]}>Active ride</Text>
    </View>
  );
});

function startStationName(ride: RideRowWithVehicle, stations: StationRow[]): string {
  if (ride.start_lat == null || ride.start_lng == null) return 'Ride start';
  const start = { latitude: ride.start_lat, longitude: ride.start_lng };
  let best: { name: string; meters: number } | null = null;
  for (const s of stations) {
    const meters = distanceMetersBetween(start, { latitude: s.lat, longitude: s.lng });
    if (!best || meters < best.meters) best = { name: s.name, meters };
  }
  return best && best.meters <= START_STATION_RADIUS_M ? best.name : 'Ride start';
}

type ActiveRideDetailsProps = {
  activeRide: RideRowWithVehicle;
  ending: boolean;
  stations: StationRow[];
  userLocation: { latitude: number; longitude: number } | null;
  pricingCatalog: RidePricingCatalog | null;
  onEndRide: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Compact controls over the map; the route and full stats open only when requested. */
export const ActiveRideDetails = memo(function ActiveRideDetails({
  activeRide, ending, stations, userLocation, pricingCatalog, onEndRide, style,
}: ActiveRideDetailsProps) {
  const { c } = useWayfinder();
  const { bottom } = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const vehicleType = activeRide.vehicles?.type ?? null;
  const visual = getVehicleVisual(vehicleType);
  const imageSource = getVehicleImageSource(vehicleType);
  const [vehicleState, setVehicleState] = useState<VehicleWithState | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const loadVehicle = useCallback(async () => {
    const res = await fetchVehicleDetail(activeRide.vehicle_id);
    setVehicleState(res.data);
  }, [activeRide.vehicle_id]);

  useEffect(() => { void loadVehicle(); }, [loadVehicle]);

  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const ridden = useRideDistance(activeRide.ride_id, userLocation);
  const startName = useMemo(() => startStationName(activeRide, stations), [activeRide, stations]);
  const battery = vehicleState?.battery_level;
  const batteryPct = battery == null || Number.isNaN(battery) ? null : Math.round(battery);
  const rangeKm = estimateRangeKm(vehicleType, battery ?? null);
  const seconds = elapsedSeconds(activeRide.start_time);
  const rate = activeRide.pricing ?? pricingCatalog?.[vehicleKindFromDbType(vehicleType)] ?? null;
  const costSoFar = estimateRideCost(rate, seconds);
  const vehicleName = activeRide.vehicles?.model?.trim() || visual.title;

  return (
    <>
      <View testID="active-ride-card" style={[styles.summary, { backgroundColor: c.surface, borderColor: c.line }, style]}>
        <View style={styles.summaryHead}>
          <View style={[styles.tile, { backgroundColor: c.photoTile }]}>
            {imageSource ? (
              <Image source={imageSource} style={styles.tileImage} contentFit="contain" contentPosition="center" cachePolicy="memory-disk" accessibilityLabel={visual.title} />
            ) : <Ionicons name={visual.icon} size={20} color="#121212" />}
          </View>
          <Text style={[styles.vehicleName, { color: c.text }]} numberOfLines={1}>{vehicleName}</Text>
          <MotionPressable accessibilityRole="button" accessibilityLabel="Ride details" onPress={() => setDetailsVisible(true)} style={styles.detailsButton}>
            <Text style={[styles.detailsLabel, { color: c.accentText }]}>Details</Text>
            <Ionicons name="chevron-up" size={16} color={c.accentText} />
          </MotionPressable>
        </View>
        <View style={styles.controls}>
          <View style={styles.duration}>
            <Text style={[styles.smallLabel, { color: c.muted }]}>DURATION</Text>
            <Text style={[styles.timer, { color: c.text }]} accessibilityLabel={`Ride duration ${formatRideDuration(seconds)}`} numberOfLines={1}>
              {formatRideDuration(seconds)}
            </Text>
          </View>
          <MotionPressable
            accessibilityRole="button"
            accessibilityLabel="Stop ride"
            accessibilityHint="Asks you to confirm before the ride ends"
            accessibilityState={{ disabled: ending }}
            disabled={ending}
            onPress={() => setConfirmVisible(true)}
            style={[styles.stop, { backgroundColor: c.inverse }]}>
            {ending ? <ActivityIndicator size="small" color={c.inverseText} /> : <View style={[styles.stopSquare, { backgroundColor: c.accent }]} />}
            <Text style={[styles.stopText, { color: c.inverseText }]}>{ending ? 'Ending…' : 'Stop ride'}</Text>
          </MotionPressable>
        </View>
        <View style={[styles.summaryFooter, { borderTopColor: c.line }]}>
          <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
            {batteryPct == null ? 'Battery —' : `${batteryPct}% battery`}{rangeKm == null ? '' : ` · ${rangeKm} km range`}
          </Text>
          <Text style={[styles.cost, { color: c.text }]}>{costSoFar == null ? '—' : formatUnits(costSoFar)} <Text style={{ color: c.muted }}>so far</Text></Text>
        </View>
      </View>

      <Modal visible={detailsVisible} transparent animationType={reducedMotion ? 'none' : 'slide'} onRequestClose={() => setDetailsVisible(false)}>
        <View style={[styles.backdrop, { backgroundColor: c.backdrop }]}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => setDetailsVisible(false)} />
          <View style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: bottom + 16 }]}>
            <View style={styles.sheetHead}>
              <Text style={[Type.sectionTitle, { color: c.text }]}>Ride details</Text>
              <IconButton label="Close ride details" onPress={() => setDetailsVisible(false)} icon={<Ionicons name="close" size={20} color={c.text} />} />
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
              <Text style={[Type.body, { color: c.text }]}>{vehicleName}</Text>
              <View>
                <RouteStop state="end" line="text" dotOffset={3}>
                  <View style={styles.stopRow}>
                    <View style={styles.routeText}>
                      <Text style={[Type.body, { color: c.text }]} numberOfLines={1}>{startName}</Text>
                      <Text style={[Type.secondary, { color: c.muted }]}>Started at {formatClock(activeRide.start_time)}</Text>
                    </View>
                  </View>
                </RouteStop>
                <RouteStop state="current" line="dashed" dotOffset={3}>
                  <Text style={[Type.body, { color: c.text }]}>You are here</Text>
                  <Text style={[Type.secondary, { color: c.muted }]}>{ridden == null ? 'Turn on location to track distance' : `${(ridden / 1000).toFixed(1)} km ridden`}</Text>
                </RouteStop>
                <RouteStop state="open" dotOffset={3}>
                  <Text style={[Type.body, { color: c.text }]}>Any station with free spots</Text>
                  <Text style={[Type.secondary, { color: c.muted }]}>Park there to end your ride</Text>
                </RouteStop>
              </View>
              <View style={[styles.stats, { borderColor: c.line }]}>
                <View style={styles.stat}>
                  <Text style={[Type.secondary, { color: c.muted }]}>Battery</Text>
                  <Text style={[Type.stat, { color: c.success }]}>{batteryPct == null ? '—' : `${batteryPct}%`}</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={[Type.secondary, { color: c.muted }]}>Est. range</Text>
                  <Text style={[Type.stat, { color: c.text }]}>{rangeKm == null ? '—' : `${rangeKm} km`}</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={[Type.secondary, { color: c.muted }]}>So far</Text>
                  <Text style={[Type.stat, { color: c.text }]}>{costSoFar == null ? '—' : formatUnits(costSoFar)}</Text>
                </View>
              </View>
              <Button label="Back to map" onPress={() => setDetailsVisible(false)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
      <EndRideConfirmSheet visible={confirmVisible} vehicleName={vehicleName} startTime={activeRide.start_time} rate={rate} ending={ending} onConfirm={onEndRide} onCancel={() => setConfirmVisible(false)} />
    </>
  );
});

const styles = StyleSheet.create({
  chip: { height: 30, paddingHorizontal: 12, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontFamily: FontFamily.bold, fontSize: 13 },
  summary: { ...SurfaceStyle, width: '100%', maxWidth: 480, borderWidth: 1, paddingHorizontal: 14, paddingBottom: 12, paddingTop: 6, gap: 6 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tile: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tileImage: { width: 28, height: 28 },
  vehicleName: { fontFamily: FontFamily.semibold, fontSize: 14, flex: 1, minWidth: 0 },
  detailsButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 3, paddingLeft: 6 },
  detailsLabel: { fontFamily: FontFamily.semibold, fontSize: 13 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  duration: { flex: 1, minWidth: 0 },
  smallLabel: { fontFamily: FontFamily.semibold, fontSize: 10, lineHeight: 14, letterSpacing: 1 },
  timer: { fontFamily: FontFamily.display, fontSize: 32, lineHeight: 36, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  stop: { minHeight: 48, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  stopSquare: { width: 12, height: 12, borderRadius: 3 },
  stopText: { fontFamily: FontFamily.bold, fontSize: 14 },
  summaryFooter: { borderTopWidth: 1, paddingTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  meta: { fontFamily: FontFamily.regular, fontSize: 12, lineHeight: 17, flexShrink: 1 },
  cost: { fontFamily: FontFamily.semibold, fontSize: 12, lineHeight: 17 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '80%', paddingHorizontal: 24, paddingTop: 12 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 12 },
  sheetContent: { gap: 18, paddingBottom: 4 },
  stopRow: { flexDirection: 'row', gap: 12 },
  routeText: { flex: 1, minWidth: 0 },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 12, gap: 8 },
  stat: { flex: 1, minWidth: 0 },
});
