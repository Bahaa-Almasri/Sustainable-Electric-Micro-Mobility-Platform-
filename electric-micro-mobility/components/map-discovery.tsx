import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import type { MapUserLocation } from '@/components/osm-map-types';
import { FiltersIcon, RefreshIcon, StationIcon } from '@/components/wayfinder/icons';
import { FadeIn, MotionPressable } from '@/components/wayfinder/motion';
import { FontFamily, SurfaceStyle, Type } from '@/constants/theme';
import { useWayfinder } from '@/hooks/use-wayfinder';
import { distanceMetersBetween } from '@/lib/geo-distance';
import type { StationRow } from '@/types/entities';

type HeaderProps = {
  query: string;
  onQueryChange: (value: string) => void;
  hasFilters: boolean;
  onFilters: () => void;
  onRefresh: () => void;
};

export function MapExploreHeader({ query, onQueryChange, hasFilters, onFilters, onRefresh }: HeaderProps) {
  const { c } = useWayfinder();
  const { height } = useWindowDimensions();
  const compact = height < 720;
  return (
    <FadeIn style={[styles.header, compact && styles.compactHeader, { backgroundColor: c.surface, borderColor: c.line }]}>
      <View style={styles.headerRow}>
        <View style={styles.grow}>
          {!compact ? <Text style={[styles.eyebrow, { color: c.accentText }]}>LET’S GET MOVING</Text> : null}
          <Text style={[styles.title, compact && styles.compactTitle, { color: c.text }]} accessibilityRole="header">
            {compact ? 'Find a ride.' : 'Find your next ride.'}
          </Text>
        </View>
        <MotionPressable onPress={onRefresh} accessibilityRole="button" accessibilityLabel="Refresh stations"
          style={[styles.refresh, { backgroundColor: c.tile }]}>
          <RefreshIcon color={c.text} size={20} />
        </MotionPressable>
      </View>
      {!compact ? <Text style={[Type.secondary, { color: c.muted }]}>Choose a station. Pick a vehicle. You’re off.</Text> : null}
      <View style={[styles.search, { backgroundColor: c.bg, borderColor: c.line }]}>
        <Ionicons name="search-outline" size={20} color={c.muted} />
        <TextInput value={query} onChangeText={onQueryChange} placeholder="Search stations"
          placeholderTextColor={c.muted} accessibilityLabel="Search stations by name"
          autoCorrect={false} autoCapitalize="none" returnKeyType="search"
          style={[styles.searchInput, { color: c.text }]} />
        {query ? (
          <MotionPressable onPress={() => onQueryChange('')} accessibilityRole="button" accessibilityLabel="Clear station search" style={styles.clear}>
            <Ionicons name="close-circle" size={20} color={c.muted} />
          </MotionPressable>
        ) : null}
        <MotionPressable onPress={onFilters} accessibilityRole="button"
          accessibilityLabel={hasFilters ? 'Station filters, active' : 'Station filters'}
          style={[styles.filter, { backgroundColor: hasFilters ? c.accentSoft : c.surface, borderColor: c.line }]}>
          <FiltersIcon color={hasFilters ? c.accentText : c.text} size={18} />
          <Text style={[styles.filterLabel, { color: hasFilters ? c.accentText : c.text }]}>Filters</Text>
        </MotionPressable>
      </View>
    </FadeIn>
  );
}

type DiscoveryProps = {
  stations: StationRow[];
  userLocation: MapUserLocation | null;
  query: string;
  showEmptyStations: boolean;
  onStationPress: (id: string) => void;
  onClearFilters: () => void;
};

export function StationDiscovery({ stations, userLocation, query, showEmptyStations, onStationPress, onClearFilters }: DiscoveryProps) {
  const { c } = useWayfinder();
  const { width, height } = useWindowDimensions();
  const compact = height < 720;
  const vehicleCount = stations.reduce((sum, station) => sum + station.available_vehicles, 0);

  return (
    <FadeIn delay={100} style={[styles.discovery, { backgroundColor: c.surface, borderColor: c.line }]}>
      <View style={styles.discoveryHead}>
        <View style={styles.grow}>
          <Text style={[styles.discoveryTitle, compact && styles.compactDiscoveryTitle, { color: c.text }]} accessibilityRole="header">
            {query ? 'Search results' : userLocation ? 'Stations near you' : 'Explore stations'}
          </Text>
          <Text style={[styles.caption, { color: c.muted }]} accessibilityLiveRegion="polite">
            {stations.length} {stations.length === 1 ? 'station' : 'stations'} · {vehicleCount} vehicles{compact ? '' : ' available'}
          </Text>
        </View>
        <View style={[styles.legend, { backgroundColor: c.accentSoft }]} accessibilityLabel="Map pins show stations. Their badges show available vehicles.">
          <StationIcon color={c.accentText} size={22} />
          {!compact ? <Text style={[styles.legendText, { color: c.accentText }]}>Stations</Text> : null}
        </View>
      </View>
      {stations.length === 0 ? (
        <View style={styles.noResults}>
          <Text style={[Type.secondary, { color: c.muted }]}>
            {query ? 'No stations match this name. Try another search.' : 'No vehicles available right now. Try showing empty stations or refresh the map.'}
          </Text>
          {query || showEmptyStations ? (
            <MotionPressable onPress={onClearFilters} accessibilityRole="button" style={styles.reset}>
              <Text style={[Type.button, { color: c.accentText }]}>Reset search & filters</Text>
            </MotionPressable>
          ) : null}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.rail} decelerationRate="fast" snapToInterval={Math.min(width - 80, 270) + 10}>
          {stations.map((station) => {
            const distance = userLocation ? distanceMetersBetween(userLocation, { latitude: station.lat, longitude: station.lng }) : null;
            const distanceLabel = distance == null ? 'Tap to see vehicles' : `${Math.max(1, Math.ceil(distance / 80))} min walk · ${distance < 1000 ? `${Math.round(distance)} m` : `${(distance / 1000).toFixed(1)} km`}`;
            const available = station.available_vehicles;
            return (
              <MotionPressable key={station.station_id} accessibilityRole="button"
                accessibilityLabel={`${station.name}, ${available} vehicles available. ${distanceLabel}. View station.`}
                onPress={() => onStationPress(station.station_id)}
                style={({ pressed }) => [styles.station, {
                  width: Math.min(width - 80, 270), backgroundColor: pressed ? c.accentSoft : c.bg, borderColor: c.line,
                }, compact && styles.compactStation]}>
                {compact ? (
                  <>
                    <View style={styles.stationTop}>
                      <StationIcon color={c.text} size={22} />
                      <Text style={[styles.stationName, styles.grow, { color: c.text }]} numberOfLines={1}>{station.name}</Text>
                      <Ionicons name="chevron-forward" size={17} color={c.muted} />
                    </View>
                    <View style={styles.compactMeta}>
                      <Text style={[styles.availability, { color: available > 0 ? c.success : c.muted }]}>
                        {available > 0 ? `${available} available` : 'Empty station'}
                      </Text>
                      <Text style={[styles.caption, { color: c.muted }]} numberOfLines={1}>
                        {distance == null ? 'View vehicles' : `${Math.max(1, Math.ceil(distance / 80))} min walk`}
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                <View style={styles.stationTop}>
                  <View style={[styles.stationIcon, { backgroundColor: c.surface }]}><StationIcon color={c.text} /></View>
                  <Text style={[styles.availability, { color: available > 0 ? c.success : c.muted }]}>
                    {available > 0 ? `${available} available` : 'Empty station'}
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={c.muted} />
                </View>
                <Text style={[styles.stationName, { color: c.text }]} numberOfLines={1}>{station.name}</Text>
                <Text style={[styles.caption, { color: c.muted }]} numberOfLines={1}>{distanceLabel}</Text>
                  </>
                )}
              </MotionPressable>
            );
          })}
        </ScrollView>
      )}
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  header: { ...SurfaceStyle, borderWidth: 1, padding: 18, gap: 6 },
  compactHeader: { padding: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: { fontFamily: FontFamily.semibold, fontSize: 11, lineHeight: 16, letterSpacing: 1.1, marginBottom: 2 },
  title: { fontFamily: FontFamily.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  compactTitle: { fontSize: 24, lineHeight: 30 },
  refresh: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  search: { minHeight: 52, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 4, gap: 8, marginTop: 8 },
  searchInput: { fontFamily: FontFamily.regular, fontSize: 15, flex: 1, minWidth: 0, paddingVertical: 12 },
  clear: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  filter: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  filterLabel: { fontFamily: FontFamily.semibold, fontSize: 13 },
  discovery: { ...SurfaceStyle, borderWidth: 1, paddingTop: 16, paddingBottom: 14 },
  discoveryHead: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12 },
  discoveryTitle: { fontFamily: FontFamily.display, fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
  compactDiscoveryTitle: { fontSize: 18, lineHeight: 24 },
  caption: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 19 },
  legend: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 8, flexDirection: 'row', gap: 5, alignItems: 'center' },
  legendText: { fontFamily: FontFamily.semibold, fontSize: 12 },
  rail: { paddingHorizontal: 14, gap: 10 },
  station: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 4 },
  compactStation: { paddingVertical: 10 },
  compactMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stationTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  stationIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  availability: { flex: 1, fontFamily: FontFamily.semibold, fontSize: 13 },
  stationName: { fontFamily: FontFamily.semibold, fontSize: 16, lineHeight: 22 },
  noResults: { paddingHorizontal: 18, paddingBottom: 6, gap: 4 },
  reset: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
