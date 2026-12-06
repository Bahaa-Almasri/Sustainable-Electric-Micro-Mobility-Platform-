import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScanIcon } from '@/components/wayfinder/icons';
import { Button } from '@/components/wayfinder/ui';
import { FontFamily, Type } from '@/constants/theme';
import { useWayfinder } from '@/hooks/use-wayfinder';
import { distanceMetersBetween, formatDistanceAway } from '@/lib/geo-distance';
import {
  estimateRangeKm,
  getVehicleCommerceSpecs,
  getVehicleImageSource,
  getVehicleVisual,
  vehicleKindFromDbType,
} from '@/lib/vehicle-image-map';
import { formatUnits } from '@/lib/units';
import type { RidePricingCatalog, VehicleWithState } from '@/types/entities';

type StationVehicleCardProps = {
  vehicle: VehicleWithState;
  cardWidth: number;
  userLocation: { latitude: number; longitude: number } | null;
  stationLocation: { latitude: number; longitude: number };
  reserveBusy: boolean;
  startRideBusy: boolean;
  /** When set, replaces hardcoded hourly rate with backend unlock + per-minute rate. */
  pricingCatalog: RidePricingCatalog | null;
  onReserve: (vehicleId: string) => void;
  onStartRide: (vehicleId: string) => void;
};

function formatOperationalLine(operational: string | null | undefined): string | null {
  if (!operational) return null;
  const o = operational.toLowerCase().trim();
  if (o === 'healthy' || o === 'ok' || o === 'operational') return null;
  return `Status · ${operational.replace(/_/g, ' ')}`;
}

export const StationVehicleCard = memo(function StationVehicleCard({
  vehicle,
  cardWidth,
  userLocation,
  stationLocation,
  reserveBusy,
  startRideBusy,
  pricingCatalog,
  onReserve,
  onStartRide,
}: StationVehicleCardProps) {
  const { c } = useWayfinder();
  const dbType = vehicle.vehicles?.type ?? null;
  const kind = vehicleKindFromDbType(dbType);
  const visual = getVehicleVisual(dbType);
  const imageSource = getVehicleImageSource(dbType);
  const commerce = getVehicleCommerceSpecs(dbType);
  const rate = pricingCatalog?.[kind] ?? null;
  const rangeKm = estimateRangeKm(dbType, vehicle.battery_level);
  const operationalLine = formatOperationalLine(vehicle.status);

  const batteryPct =
    vehicle.battery_level == null || Number.isNaN(vehicle.battery_level)
      ? null
      : Math.round(vehicle.battery_level);
  const batteryColor = batteryPct == null ? c.muted : batteryPct < 25 ? c.accentText : batteryPct < 55 ? c.warning : c.success;

  const distanceMeters = useMemo(() => {
    if (!userLocation) return null;
    const vLat = vehicle.lat;
    const vLng = vehicle.lng;
    if (vLat != null && vLng != null && !Number.isNaN(vLat) && !Number.isNaN(vLng)) {
      return distanceMetersBetween(userLocation, { latitude: vLat, longitude: vLng });
    }
    return distanceMetersBetween(userLocation, stationLocation);
  }, [userLocation, vehicle.lat, vehicle.lng, stationLocation]);
  const distanceLabel = userLocation ? formatDistanceAway(distanceMeters) : 'Turn on location';

  return (
    <View style={[styles.card, { width: cardWidth, backgroundColor: c.surface, borderColor: c.line }]}>
      <View style={styles.top}>
        <View style={[styles.tile, { backgroundColor: c.photoTile }]}>
          {imageSource ? (
            <Image source={imageSource} style={styles.image} contentFit="contain" contentPosition="center" cachePolicy="memory-disk" accessibilityLabel={visual.title} />
          ) : (
            <Ionicons name={visual.icon} size={32} color="#121212" accessibilityLabel={visual.title} />
          )}
        </View>
        <View style={styles.info}>
          <Text style={[Type.body, styles.name, { color: c.text }]} numberOfLines={1}>
            {vehicle.vehicles?.model?.trim() || visual.title}
          </Text>
          <View style={styles.batteryRow}>
            <View style={[styles.batteryTrack, { backgroundColor: c.line }]}>
              <View style={[styles.batteryFill, { width: `${batteryPct ?? 0}%`, backgroundColor: batteryColor }]} />
            </View>
            <Text style={[Type.secondary, styles.batteryText, { color: c.muted }]} numberOfLines={2}>
              <Text style={[styles.batteryPct, { color: batteryColor }]}>{batteryPct == null ? '—' : `${batteryPct}%`}</Text>
              {' · '}
              {rangeKm == null ? '—' : `${rangeKm} km`}
            </Text>
          </View>
          {rate ? (
            <Text style={[styles.priceSub, { color: c.muted }]}>
              <Text style={[styles.priceValue, { color: c.text }]}>{formatUnits(rate.price_per_minute, { short: true })}</Text>
              /min · {formatUnits(rate.initial_fee, { short: true })} unlock
            </Text>
          ) : (
            <Text style={[styles.priceSub, { color: c.muted }]}>
              <Text style={[styles.priceValue, { color: c.text }]}>${commerce.pricePerHour}</Text>/hr
            </Text>
          )}
        </View>
      </View>

      <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
        {operationalLine ?? `${distanceLabel} · ${commerce.maxSpeedKmh} km/h max · ${commerce.maxLoadKg} kg load`}
      </Text>
      <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
        ID {vehicle.vehicle_id.slice(0, 8)}…
      </Text>

      <View style={styles.actions}>
        <Button
          label="Reserve"
          variant="secondary"
          onPress={() => onReserve(vehicle.vehicle_id)}
          loading={reserveBusy}
          height={46}
          radius={14}
          style={styles.reserve}
        />
        <Button
          label="Scan to Ride"
          onPress={() => onStartRide(vehicle.vehicle_id)}
          loading={startRideBusy}
          height={46}
          radius={14}
          leading={<ScanIcon color={c.onAccent} size={18} />}
          style={styles.scan}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  tile: { width: 76, height: 76, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  image: { width: 70, height: 66 },
  info: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 16 },
  batteryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  batteryText: { flexShrink: 1 },
  /** Same color as the bar (red under 25%, amber under 55%), so low battery reads at a glance. */
  batteryPct: { fontFamily: FontFamily.bold },
  batteryTrack: { width: 44, height: 4, borderRadius: 2, overflow: 'hidden' },
  batteryFill: { height: 4, borderRadius: 2 },
  priceValue: { fontFamily: FontFamily.display, fontSize: 17 },
  priceSub: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 20 },
  meta: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  reserve: { flex: 1 },
  scan: { flex: 1.4 },
});
