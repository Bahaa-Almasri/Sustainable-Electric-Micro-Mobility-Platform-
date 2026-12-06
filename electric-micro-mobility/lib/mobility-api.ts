import { ApiError, apiFetch } from '@/lib/api-client';
import { formatUnits, setUnitPriceUsd } from '@/lib/units';
import type {
  PackageRow,
  PaymentMethodRow,
  PaymentRow,
  PurchaseRow,
  WalletSummary,
  WalletTransactionRow,
  ReservationRow,
  RidePricingCatalog,
  RidePricingSnapshot,
  RideRow,
  RideRowWithVehicle,
  StationRow,
  TicketRow,
  UserRow,
  VehicleWithState,
} from '@/types/entities';

export type { VehicleWithState } from '@/types/entities';

function errMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Unknown error';
}

export async function fetchVehiclesForMap(): Promise<{ data: VehicleWithState[]; error: string | null }> {
  try {
    const data = await apiFetch<VehicleWithState[]>('/vehicles/available');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: [], error: errMessage(e) };
  }
}

export async function fetchActiveStations(): Promise<{ data: StationRow[]; error: string | null }> {
  try {
    const data = await apiFetch<StationRow[]>('/stations/active');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: [], error: errMessage(e) };
  }
}

/** Stations with at least one free parking slot (capacity − docked vehicles not on active ride). */
export async function fetchParkingAvailableStations(): Promise<{
  data: StationRow[];
  error: string | null;
}> {
  try {
    const data = await apiFetch<StationRow[]>('/stations/parking-available');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: [], error: errMessage(e) };
  }
}

export async function fetchVehiclesForStation(stationId: string): Promise<{
  data: VehicleWithState[];
  error: string | null;
}> {
  try {
    const data = await apiFetch<VehicleWithState[]>(
      `/stations/${encodeURIComponent(stationId)}/vehicles`
    );
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: [], error: errMessage(e) };
  }
}

export async function fetchVehicleDetail(vehicleId: string): Promise<{
  data: VehicleWithState | null;
  error: string | null;
}> {
  try {
    const data = await apiFetch<VehicleWithState>(`/vehicles/${vehicleId}`);
    return { data, error: null };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { data: null, error: 'Vehicle not found' };
    }
    return { data: null, error: errMessage(e) };
  }
}

export async function fetchUserMe(): Promise<{
  data: UserRow | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<UserRow>('/users/me');
    return { data, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function fetchRidesForUser(_userId: string): Promise<{
  data: RideRow[] | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<RideRow[]>('/rides/me');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function fetchReservationsForUser(_userId: string): Promise<{
  data: ReservationRow[] | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<ReservationRow[]>('/reservations/me');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function fetchSupportTickets(_userId: string): Promise<{
  data: TicketRow[] | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<TicketRow[]>('/support/tickets');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function createSupportTicket(
  _userId: string,
  subject: string,
  description: string
): Promise<{ error: Error | null }> {
  try {
    await apiFetch('/support/tickets', { method: 'POST', body: JSON.stringify({ subject, description }) });
    return { error: null };
  } catch (e) {
    return { error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function createReservation(
  _userId: string,
  vehicleId: string,
  minutesTtl = 15
): Promise<{
  data: {
    ok?: boolean;
    message?: string;
    reservation?: {
      reservation_id?: string;
      user_id?: string;
      vehicle_id?: string;
      status?: string;
      created_at?: string;
      expires_at?: string;
    };
  } | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<{
      ok?: boolean;
      message?: string;
      reservation?: {
        reservation_id?: string;
        user_id?: string;
        vehicle_id?: string;
        status?: string;
        created_at?: string;
        expires_at?: string;
      };
    }>('/reservations/me', {
      method: 'POST',
      body: JSON.stringify({ vehicle_id: vehicleId, minutes_ttl: minutesTtl }),
    });
    return { data: data ?? null, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export type ReservationDeleteResponse = {
  ok: boolean;
  message?: string;
  reservation_id?: string;
  deleted_count?: number;
  released_vehicle_count?: number;
};

export async function cancelReservation(
  userId: string,
  reservationId: string
): Promise<{ data: ReservationDeleteResponse | null; error: Error | null }> {
  if (!reservationId?.trim()) {
    return { data: null, error: new Error('Missing reservation_id for cancellation request') };
  }
  const normalizedReservationId = reservationId.trim();
  const endpoint = `/reservations/me/${encodeURIComponent(normalizedReservationId)}`;
  console.log('[Reservations] cancelReservation helper preflight', {
    userId,
    reservation_id: normalizedReservationId,
    endpoint,
  });
  console.log('[Reservations] cancelReservation request', {
    userId,
    reservationId: normalizedReservationId,
    method: 'DELETE',
    endpoint,
    body: null,
  });
  try {
    const data = await apiFetch<ReservationDeleteResponse>(endpoint, {
      method: 'DELETE',
    });
    console.log('[Reservations] cancelReservation success', {
      userId,
      reservationId: normalizedReservationId,
      endpoint,
      data,
    });
    return { data: data ?? null, error: null };
  } catch (e) {
    console.log('[Reservations] cancelReservation failed', {
      userId,
      reservationId: normalizedReservationId,
      endpoint,
      error: errMessage(e),
    });
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function fetchRidePackages(): Promise<{
  data: PackageRow[] | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<PackageRow[]>('/wallet/packages');
    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export async function fetchWalletOverview(): Promise<{
  wallet: WalletSummary | null;
  transactions: WalletTransactionRow[];
  purchases: PurchaseRow[];
  payment_methods: PaymentMethodRow[];
  recent_payments: PaymentRow[];
  error: Error | null;
}> {
  try {
    const overview = await apiFetch<{
      wallet: WalletSummary | null;
      transactions: WalletTransactionRow[];
      purchases: PurchaseRow[];
      payment_methods: PaymentMethodRow[];
      recent_payments: PaymentRow[];
    }>('/wallet/overview');
    if (overview.wallet) setUnitPriceUsd(overview.wallet.unit_price_usd);
    return {
      wallet: overview.wallet ?? null,
      transactions: overview.transactions ?? [],
      purchases: overview.purchases ?? [],
      payment_methods: overview.payment_methods ?? [],
      recent_payments: overview.recent_payments ?? [],
      error: null,
    };
  } catch (e) {
    return {
      wallet: null,
      transactions: [],
      purchases: [],
      payment_methods: [],
      recent_payments: [],
      error: e instanceof Error ? e : new Error(errMessage(e)),
    };
  }
}

export type PurchaseResult = { units_added: number; balance_units: number };

export async function purchaseRidePackage(
  _userId: string,
  pkg: PackageRow
): Promise<{ error: string | null; data?: PurchaseResult }> {
  try {
    const data = await apiFetch<PurchaseResult>('/wallet/purchase', {
      method: 'POST',
      body: JSON.stringify({ package_id: pkg.package_id }),
    });
    return { error: null, data };
  } catch (e) {
    return { error: errMessage(e) };
  }
}

/** Display line for station / active ride. Rates are in units. */
export function formatUnlockRateLine(rate: RidePricingSnapshot | null | undefined): string | null {
  if (!rate || rate.initial_fee == null || rate.price_per_minute == null) return null;
  return `${formatUnits(rate.initial_fee)} unlock + ${formatUnits(rate.price_per_minute, { short: true })}/min`;
}

export async function fetchRidePricingCatalog(): Promise<{
  data: RidePricingCatalog | null;
  error: string | null;
}> {
  try {
    const res = await apiFetch<{ rates: RidePricingCatalog }>('/rides/pricing/catalog');
    return { data: res.rates ?? null, error: null };
  } catch (e) {
    return { data: null, error: errMessage(e) };
  }
}

export async function getActiveRideForUser(_userId: string): Promise<{
  data: RideRowWithVehicle | null;
  error: Error | null;
}> {
  try {
    const data = await apiFetch<RideRowWithVehicle | null>('/rides/me/active');
    return { data: data ?? null, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

/** Sections an aggregate endpoint could not load, keyed by section name (the rest of the response is still usable). */
type AggregateErrors = Record<string, string>;

export type MapOverview = {
  activeRide: RideRowWithVehicle | null;
  pricing: RidePricingCatalog | null;
  /** Active stations; empty while the user has an active ride. */
  stations: StationRow[];
  /** Stations with a free parking slot; only filled while the user has an active ride. */
  parkingStations: StationRow[];
};

/** One request for the map screen: active ride, pricing and the right station list. */
export async function fetchMapOverview(): Promise<{ data: MapOverview | null; error: string | null }> {
  try {
    const res = await apiFetch<{
      active_ride: RideRowWithVehicle | null;
      pricing_rates: RidePricingCatalog | null;
      stations: StationRow[];
      parking_stations: StationRow[];
      errors?: AggregateErrors;
    }>('/map/overview');
    return {
      data: {
        activeRide: res.active_ride ?? null,
        pricing: res.pricing_rates ?? null,
        stations: Array.isArray(res.stations) ? res.stations : [],
        parkingStations: Array.isArray(res.parking_stations) ? res.parking_stations : [],
      },
      error: null,
    };
  } catch (e) {
    return { data: null, error: errMessage(e) };
  }
}

export type AccountSummary = {
  profile: UserRow;
  rides: RideRow[] | null;
  reservations: ReservationRow[] | null;
  wallet: {
    wallet: WalletSummary | null;
    purchases: PurchaseRow[];
    payment_methods: PaymentMethodRow[];
    recent_payments: PaymentRow[];
  } | null;
  errors: AggregateErrors;
};

/** One request for the account screen: profile, rides, reservations and wallet. */
export async function fetchAccountSummary(): Promise<{ data: AccountSummary | null; error: Error | null }> {
  try {
    const res = await apiFetch<AccountSummary>('/users/me/summary');
    if (res.wallet?.wallet) setUnitPriceUsd(res.wallet.wallet.unit_price_usd);
    return { data: { ...res, errors: res.errors ?? {} }, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(errMessage(e)) };
  }
}

export type VehicleDetails = {
  vehicle: VehicleWithState;
  /** The current user's reservations for this vehicle only; null if they could not be loaded. */
  myReservations: ReservationRow[] | null;
  pricing: RidePricingCatalog | null;
};

/** One request for the vehicle screen: the vehicle, your reservations for it, and pricing. */
export async function fetchVehicleDetails(vehicleId: string): Promise<{
  data: VehicleDetails | null;
  error: string | null;
}> {
  try {
    const res = await apiFetch<{
      vehicle: VehicleWithState;
      my_reservations: ReservationRow[] | null;
      pricing_rates: RidePricingCatalog | null;
      errors?: AggregateErrors;
    }>(`/vehicles/${encodeURIComponent(vehicleId)}/details`);
    return {
      data: {
        vehicle: res.vehicle,
        myReservations: Array.isArray(res.my_reservations) ? res.my_reservations : null,
        pricing: res.pricing_rates ?? null,
      },
      error: null,
    };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { data: null, error: 'Vehicle not found' };
    }
    return { data: null, error: errMessage(e) };
  }
}

export type StartRideResult = {
  ok: boolean;
  ride_id?: string;
  pricing?: RidePricingSnapshot;
};

export async function startRide(params: {
  userId: string;
  vehicleId: string;
  startLat: number;
  startLng: number;
}): Promise<{ error: string | null; data?: StartRideResult; insufficientBalance?: boolean }> {
  try {
    const active = await getActiveRideForUser(params.userId);
    if (active.error) return { error: active.error.message };
    if (active.data) {
      return { error: 'You already have an active ride. End it before starting another.' };
    }
    const data = await apiFetch<StartRideResult>('/rides/start', {
      method: 'POST',
      body: JSON.stringify({
        vehicle_id: params.vehicleId,
        start_lat: params.startLat,
        start_lng: params.startLng,
      }),
    });
    return { error: null, data };
  } catch (e) {
    const insufficientBalance = e instanceof ApiError && e.code === 'InsufficientBalance';
    return { error: errMessage(e), insufficientBalance };
  }
}

/** Prices are in units; `amount_usd` and `balance_units` come from the wallet charge. */
export type EndRideBilling = {
  duration_minutes: number;
  pricing: RidePricingSnapshot;
  total_price: number;
  units_charged?: number;
  amount_usd?: number;
  balance_units?: number;
};

export async function endRide(
  rideId: string,
  vehicleId: string,
  endLat: number,
  endLng: number
): Promise<{ error: string | null; data?: EndRideBilling }> {
  try {
    const res = await apiFetch<{ ok: boolean } & EndRideBilling>('/rides/end', {
      method: 'POST',
      body: JSON.stringify({
        ride_id: rideId,
        end_lat: endLat,
        end_lng: endLng,
      }),
    });
    const { duration_minutes, pricing, total_price, units_charged, amount_usd, balance_units } = res;
    return {
      error: null,
      data: { duration_minutes, pricing, total_price, units_charged, amount_usd, balance_units },
    };
  } catch (e) {
    return { error: errMessage(e) };
  }
}
