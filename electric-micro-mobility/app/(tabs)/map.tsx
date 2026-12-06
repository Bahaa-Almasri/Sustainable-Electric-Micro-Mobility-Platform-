import { router, useFocusEffect, type Href } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActiveRideDetails, ActiveRideStatusChip } from '@/components/active-ride-bottom-card';
import { MapExploreHeader, StationDiscovery } from '@/components/map-discovery';
import { OsmMapView } from '@/components/osm-map-view';
import { ParkingStationCard } from '@/components/parking-station-card';
import { MapStationsFilterSheet } from '@/components/map-stations-filter-sheet';
import type { OsmMapViewRef } from '@/components/osm-map-types';
import { RideEndReceiptModal } from '@/components/ride-end-receipt-modal';
import { ScanToRideModal } from '@/components/scan-to-ride-modal';
import { StationDetailsPanel } from '@/components/station-details-panel';
import { SlowConnectionHint } from '@/components/ui/skeleton';
import { ThemedView } from '@/components/themed-view';
import { RefreshIcon } from '@/components/wayfinder/icons';
import { Dialog, IconButton } from '@/components/wayfinder/ui';
import { LoaderAccent } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useMapScreen } from '@/hooks/use-map-screen';
import { useTabBarSpace, useWayfinder } from '@/hooks/use-wayfinder';
import { distanceMetersBetween } from '@/lib/geo-distance';
import { createReservation, fetchVehiclesForStation, startRide, type VehicleWithState } from '@/lib/mobility-api';
import { haptics } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import type { StationRow } from '@/types/entities';

/**
 * OpenStreetMap-derived tiles (Leaflet in a WebView, or an iframe on web). No Google / Apple map SDK.
 * Station markers and location behavior match `useMapScreen`.
 */
export default function MapScreen() {
  const { c, isDark } = useWayfinder();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const {
    region,
    stations,
    parkingStations,
    userLocation,
    loading,
    activeRide,
    pricingCatalog,
    ending,
    refresh,
    onEndRide,
    rideEndReceipt,
    dismissRideEndReceipt,
  } = useMapScreen();
  const mapRef = useRef<OsmMapViewRef>(null);
  const mapHasBeenFocusedRef = useRef(false);
  const [selectedStation, setSelectedStation] = useState<StationRow | null>(null);
  const [stationVehicles, setStationVehicles] = useState<VehicleWithState[]>([]);
  const [stationLoading, setStationLoading] = useState(false);
  const [stationError, setStationError] = useState<string | null>(null);
  const [reserveBusyVehicleId, setReserveBusyVehicleId] = useState<string | null>(null);
  const [startRideBusyVehicleId, setStartRideBusyVehicleId] = useState<string | null>(null);
  const [scanVehicleId, setScanVehicleId] = useState<string | null>(null);
  const [scanVisible, setScanVisible] = useState(false);
  const [mapFiltersVisible, setMapFiltersVisible] = useState(false);
  const [showEmptyStations, setShowEmptyStations] = useState(false);
  const [stationQuery, setStationQuery] = useState('');
  const stationRequestRef = useRef(0);
  const [reserveSuccessVisible, setReserveSuccessVisible] = useState(false);
  const [reserveSuccessMessage, setReserveSuccessMessage] = useState('Your vehicle has been reserved successfully.');
  /** Station tapped during a ride: its free parking shows in a card over the map. */
  const [parkingInfoStation, setParkingInfoStation] = useState<StationRow | null>(null);

  const rideActive = !!activeRide;
  const [previousRideActive, setPreviousRideActive] = useState(rideActive);

  // Reset browse-only UI as the ride phase changes, before painting either phase.
  if (previousRideActive !== rideActive) {
    setPreviousRideActive(rideActive);
    setParkingInfoStation(null);
    setSelectedStation(null);
    setMapFiltersVisible(false);
    setScanVisible(false);
    setScanVehicleId(null);
    setStationVehicles([]);
    setStationError(null);
  }

  const browseStationList = useMemo(
    () => stations.filter((s) =>
      (showEmptyStations || (s.available_vehicles ?? 0) > 0) &&
      s.name.toLocaleLowerCase().includes(stationQuery.trim().toLocaleLowerCase())
    ).sort((a, b) => userLocation
      ? distanceMetersBetween(userLocation, { latitude: a.lat, longitude: a.lng }) -
        distanceMetersBetween(userLocation, { latitude: b.lat, longitude: b.lng })
      : a.name.localeCompare(b.name)),
    [showEmptyStations, stationQuery, stations, userLocation]
  );

  const mapStations = rideActive ? parkingStations : browseStationList;
  const hasMapFilters = showEmptyStations;

  const refreshAndAnimate = useCallback(async () => {
    const { region: next, stations: rawNext } = await refresh();
    const fitStations = rideActive
      ? rawNext
      : rawNext.filter((s) => (showEmptyStations || (s.available_vehicles ?? 0) > 0) &&
        s.name.toLocaleLowerCase().includes(stationQuery.trim().toLocaleLowerCase()));
    mapRef.current?.animateToRegion(next, fitStations, userLocation);
  }, [refresh, rideActive, showEmptyStations, stationQuery, userLocation]);
  const refreshAndAnimateRef = useRef(refreshAndAnimate);
  useEffect(() => { refreshAndAnimateRef.current = refreshAndAnimate; }, [refreshAndAnimate]);

  useEffect(() => {
    console.log('[Map] reserve success modal visibility changed', { visible: reserveSuccessVisible });
  }, [reserveSuccessVisible]);

  const loadStationVehicles = useCallback(async (station: StationRow) => {
    const requestId = ++stationRequestRef.current;
    setStationLoading(true);
    setStationError(null);
    const { data, error } = await fetchVehiclesForStation(station.station_id);
    if (requestId !== stationRequestRef.current) return;
    const filtered = (data ?? []).filter((v) => (v.vehicles?.status ?? '').toLowerCase() === 'available');
    setStationVehicles(filtered);
    if (error) {
      if (__DEV__) {
        console.error('[map] station vehicles fetch failed', {
          station_id: station.station_id,
          backend_error: error,
        });
      }
      setStationError('Unable to load vehicles right now. Please try again.');
    } else {
      setStationError(null);
    }
    setStationLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!mapHasBeenFocusedRef.current) {
        mapHasBeenFocusedRef.current = true;
        void refreshAndAnimateRef.current();
        return;
      }
      void refresh({ silent: true });
    }, [refresh])
  );

  const onStationPress = useCallback(
    (stationId: string) => {
      haptics.selection();
      if (rideActive) {
        const s = parkingStations.find((x) => x.station_id === stationId);
        if (s) setParkingInfoStation(s);
        return;
      }
      const station = browseStationList.find((x) => x.station_id === stationId);
      if (!station) return;
      Keyboard.dismiss();
      setSelectedStation(station);
      setStationVehicles([]);
      mapRef.current?.animateToRegion({
        latitude: station.lat, longitude: station.lng, latitudeDelta: 0.008, longitudeDelta: 0.008,
      });
      void loadStationVehicles(station);
    },
    [browseStationList, loadStationVehicles, parkingStations, rideActive]
  );

  const onReserveList = useCallback(async (vehicleId: string) => {
    if (!user) return;
    console.log('[Map] reserve button pressed', { vehicleId, userId: user.id });
    setReserveBusyVehicleId(vehicleId);
    console.log('[Map] reserve loading set', {
      reserveLoadingVehicleId: vehicleId,
      startRideLoadingVehicleId: startRideBusyVehicleId,
      scanUsesReserveLoading: false,
    });
    try {
      const { data, error } = await createReservation(user.id, vehicleId);
      if (error) {
        toast.error('Reservation failed', {
          message: error.message,
          action: { label: 'Retry', onPress: () => void reserveRef.current?.(vehicleId) },
        });
        return;
      }
      console.log('[Map] reservation API success response', { vehicleId, data });
      const backendMessage = data?.message?.trim();
      const message = backendMessage || 'Your vehicle has been reserved successfully.';
      setReserveSuccessMessage(message);
      // Close the station sheet now so only one native modal is ever up; iOS can leave an
      // invisible, touch-blocking layer when stacked modals are dismissed together.
      setSelectedStation(null);
      haptics.success();
      setReserveSuccessVisible(true);
    } finally {
      setReserveBusyVehicleId((current) => (current === vehicleId ? null : current));
    }
  }, [startRideBusyVehicleId, user]);
  /** Lets the toast's Retry call the latest `onReserveList` without a dependency cycle. */
  const reserveRef = useRef(onReserveList);
  useEffect(() => {
    reserveRef.current = onReserveList;
  }, [onReserveList]);

  const selectedScanVehicle = useMemo(
    () => stationVehicles.find((v) => v.vehicle_id === scanVehicleId) ?? null,
    [scanVehicleId, stationVehicles]
  );

  const openScanToRideList = useCallback((vehicleId: string) => {
    setScanVehicleId(vehicleId);
    setScanVisible(true);
  }, []);

  const closeScanToRideList = useCallback(() => {
    setScanVisible(false);
    setScanVehicleId(null);
  }, []);

  const onStartRideAfterScanList = useCallback(async () => {
    if (!user || !scanVehicleId) return;
    setStartRideBusyVehicleId(scanVehicleId);
    try {
      const { error, insufficientBalance } = await startRide({
        userId: user.id,
        vehicleId: scanVehicleId,
        startLat: userLocation?.latitude ?? region.latitude,
        startLng: userLocation?.longitude ?? region.longitude,
      });
      if (error) {
        toast.error(insufficientBalance ? 'Top up to ride' : 'Cannot start ride', {
          message: error,
          action: insufficientBalance
            ? { label: 'Wallet', onPress: () => { closeScanToRideList(); router.push('/(tabs)/wallet' as Href); } }
            : undefined,
        });
        return;
      }
      toast.success('Ride started', { message: 'Have a safe trip.' });
      closeScanToRideList();
      setSelectedStation(null);
      await refreshAndAnimate();
    } finally {
      setStartRideBusyVehicleId((current) => (current === scanVehicleId ? null : current));
    }
  }, [closeScanToRideList, region.latitude, region.longitude, refreshAndAnimate, scanVehicleId, user, userLocation?.latitude, userLocation?.longitude]);

  const onReserveSuccessOk = useCallback(() => {
    const reservationsRoute = '/(tabs)/reservations' as Href;
    console.log('[Map] reservation success modal OK pressed');
    console.log('[Map] navigating to reservations route', { route: reservationsRoute });
    setReserveSuccessVisible(false);
    router.push(reservationsRoute);
  }, []);

  const rideMapTop = insets.top + 8;

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      {loading ? (
        <ThemedView style={styles.overlay}>
          <ActivityIndicator size="large" color={LoaderAccent} />
          <SlowConnectionHint />
        </ThemedView>
      ) : null}

      <View style={styles.map}>
        <OsmMapView
          ref={mapRef}
          style={styles.map}
          region={region}
          stations={mapStations}
          userLocation={userLocation}
          onStationPress={onStationPress}
          stationMarkerMode={rideActive ? 'parking' : 'browse'}
          isDark={isDark}
          selectedStationId={selectedStation?.station_id ?? parkingInfoStation?.station_id ?? null}
        />
      </View>

      {rideActive && activeRide ? (
        <>
          <View style={[styles.rideChrome, { top: rideMapTop + 10 }]} pointerEvents="box-none">
            <ActiveRideStatusChip />
            <IconButton
              label="Refresh map"
              variant="inverse"
              onPress={() => void refreshAndAnimate()}
              icon={<RefreshIcon color={c.inverseText} />}
            />
          </View>
          <View style={[styles.rideSummary, { bottom: tabBarSpace - 12 }]} pointerEvents="box-none">
            <ActiveRideDetails
              activeRide={activeRide}
              ending={ending}
              stations={parkingStations}
              userLocation={userLocation}
              pricingCatalog={pricingCatalog}
              onEndRide={onEndRide}
            />
          </View>
          {parkingInfoStation ? (
            <ParkingStationCard
              station={parkingInfoStation}
              onClose={() => setParkingInfoStation(null)}
              style={[styles.parkingCard, { top: rideMapTop + 64, maxWidth: 480 }]}
            />
          ) : null}
        </>
      ) : (
        <>
          <View style={[styles.topControls, { top: insets.top + 12, maxWidth: width >= 768 ? 430 : undefined }]} pointerEvents="box-none">
            <MapExploreHeader query={stationQuery} onQueryChange={setStationQuery} hasFilters={hasMapFilters}
              onFilters={() => { Keyboard.dismiss(); setMapFiltersVisible(true); }}
              onRefresh={() => void refreshAndAnimate()} />
          </View>
          {!loading ? (
            <View style={[styles.discovery, { bottom: tabBarSpace - 12, maxWidth: width >= 768 ? 560 : undefined }]} pointerEvents="box-none">
              <StationDiscovery stations={browseStationList} userLocation={userLocation} query={stationQuery}
                showEmptyStations={showEmptyStations} onStationPress={onStationPress}
                onClearFilters={() => { setStationQuery(''); setShowEmptyStations(false); }} />
            </View>
          ) : null}
          <StationDetailsPanel
            visible={!!selectedStation}
            station={selectedStation}
            vehicles={stationVehicles}
            loading={stationLoading}
            error={stationError}
            reserveBusyVehicleId={reserveBusyVehicleId}
            startRideBusyVehicleId={startRideBusyVehicleId}
            activeVehicleId={null}
            userLocation={userLocation}
            pricingCatalog={pricingCatalog}
            onClose={() => setSelectedStation(null)}
            onReserve={onReserveList}
            onStartRide={openScanToRideList}
          />
          <ScanToRideModal
            visible={scanVisible}
            busy={startRideBusyVehicleId === scanVehicleId}
            expectedPayloads={[
              ...(selectedScanVehicle?.vehicles?.qr_code ? [selectedScanVehicle.vehicles.qr_code] : []),
              ...(selectedScanVehicle?.vehicle_id ? [selectedScanVehicle.vehicle_id] : []),
            ]}
            onClose={closeScanToRideList}
            onScanConfirmed={onStartRideAfterScanList}
          />
          <MapStationsFilterSheet
            visible={mapFiltersVisible}
            showEmptyStations={showEmptyStations}
            visibleStationsCount={browseStationList.length}
            totalStationsCount={stations.length}
            onClose={() => setMapFiltersVisible(false)}
            onToggleShowEmptyStations={() => setShowEmptyStations((prev) => !prev)}
            onReset={() => setShowEmptyStations(false)}
          />
          <Dialog
            inline
            visible={reserveSuccessVisible}
            title="Reserved successfully"
            message={reserveSuccessMessage}
            onRequestClose={onReserveSuccessOk}
            actions={[{ label: 'OK', onPress: onReserveSuccessOk }]}
          />
        </>
      )}
      <RideEndReceiptModal visible={!!rideEndReceipt} billing={rideEndReceipt} onClose={dismissRideEndReceipt} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  map: { ...StyleSheet.absoluteFill },
  rideSummary: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 3 },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    pointerEvents: 'none',
  },
  parkingCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 6,
  },
  rideChrome: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  topControls: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 4,
  },
  discovery: { position: 'absolute', left: 16, right: 16, zIndex: 3 },
});
