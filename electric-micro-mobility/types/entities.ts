/** Domain shapes aligned with PostgreSQL / ER model (client-side). */

export type VehicleRow = {
  vehicle_id: string;
  model: string | null;
  type: string | null;
  qr_code: string | null;
  status: string | null;
  last_gps_at: string | null;
};

export type VehicleWithState = {
  state_id: string;
  vehicle_id: string;
  battery_level: number | null;
  lat: number | null;
  lng: number | null;
  status: string | null;
  last_updated: string | null;
  vehicles: VehicleRow | null;
};

export type StationRow = {
  station_id: string;
  name: string;
  lat: number;
  lng: number;
  capacity: number | null;
  available_vehicles: number;
  /** From GET /stations/parking-available — free parking slots (ride / end-ride map). */
  available_parking_spots?: number | null;
};

/** Per-minute pricing snapshot from backend (DB with config fallback). */
export type RidePricingSnapshot = {
  initial_fee: number;
  price_per_minute: number;
};

export type RideRow = {
  ride_id: string;
  user_id: string;
  vehicle_id: string;
  start_time: string | null;
  end_time: string | null;
  start_lat: number | null;
  start_lng: number | null;
  end_lat: number | null;
  end_lng: number | null;
  distance_meters: number | null;
  status: string | null;
  cost: number | null;
  /** Set when billing ran (completed trips) or echoed from ride row when present. */
  duration_minutes?: number | null;
  /** Nested breakdown when returned by list/active endpoints. */
  pricing?: RidePricingSnapshot | null;
};

export type RideRowWithVehicle = RideRow & {
  vehicles: Pick<VehicleRow, 'model' | 'type' | 'qr_code'> | null;
};

/** GET /rides/pricing/catalog → `rates` keyed by normalized vehicle type (scooter | bike | car). */
export type RidePricingCatalog = Record<string, RidePricingSnapshot & { source?: string }>;

/** `money`: a dollar top-up. `units`: a fixed bundle of units, usually discounted. */
export type PackageKind = 'money' | 'units';

export type PackageRow = {
  package_id: string;
  title: string | null;
  description: string | null;
  /** Legacy ride credits; unused since the wallet moved to units. */
  ride_credits: number | null;
  price: number | null;
  currency: string | null;
  is_active: boolean | null;
  kind: PackageKind;
  /** Units the buyer gets today (a top-up converts at the current unit price). */
  units: number;
  /** Saving vs. buying the same units at the unit price; 0 for top-ups. */
  bonus_percent: number;
};

/** Balance in units plus its dollar value at `unit_price_usd`. */
export type WalletSummary = {
  balance_units: number;
  balance_usd: number;
  unit_price_usd: number;
  currency: string;
};

/** Ledger line: positive units for a top-up, negative for a ride. */
export type WalletTransactionRow = {
  transaction_id: string;
  kind: 'top_up' | 'ride_charge';
  units: number;
  amount_usd: number;
  balance_after: number;
  ride_id: string | null;
  package_id: string | null;
  description: string | null;
  created_at: string;
};

export type PurchaseRow = {
  purchase_id: string;
  user_id: string;
  package_id: string;
  rides_remaining: number | null;
  payment_id: string | null;
  created_at: string | null;
  ride_packages: Pick<PackageRow, 'title' | 'ride_credits' | 'price' | 'currency'> | null;
};

export type PaymentMethodRow = {
  method_id: string;
  user_id: string;
  provider: string | null;
  last_four: string | null;
  brand: string | null;
  is_default: boolean | null;
  created_at: string | null;
};

export type PaymentRow = {
  payment_id: string;
  user_id: string;
  amount: number | null;
  currency: string | null;
  status: string | null;
  method: string | null;
  created_at: string | null;
};

export type UserRow = {
  user_id: string;
  email: string | null;
  name: string | null;
  phone_number: string | null;
  status: string | null;
};

export type ReservationRow = {
  reservation_id: string;
  user_id: string;
  vehicle_id: string;
  status: string | null;
  created_at: string | null;
  expires_at: string | null;
  vehicles: VehicleRow | null;
};

export type TicketRow = {
  ticket_id: string;
  user_id: string;
  subject: string | null;
  description: string | null;
  status: string | null;
  created_at: string | null;
};
