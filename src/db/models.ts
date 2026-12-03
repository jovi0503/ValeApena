import type {
  Color,
  FuelType,
  OfferSource,
  OfferStatus,
  Platform,
  Rules,
  VehicleCosts,
  VehicleType,
} from '@/core/types';

export type Vehicle = {
  id: string;
  name: string;
  type: VehicleType;
  fuelType: FuelType;
  /** km/l (ou km/kWh para elétrico) */
  kmPerUnit: number;
  fuelPrice: number;
  maintenancePerKm: number;
  depreciationPerKm: number;
  rentalPerKm: number;
  rentalDaily: number | null;
  avgKmPerDay: number | null;
  isActive: boolean;
  updatedAt: string;
};

export type VehicleInput = Omit<Vehicle, 'id' | 'isActive' | 'updatedAt'>;

export type RuleSet = Rules & {
  id: string;
  name: string;
  /** null = vale para Uber e 99 */
  platform: Platform | null;
  isActive: boolean;
  updatedAt: string;
};

export type RuleSetInput = Omit<RuleSet, 'id' | 'isActive' | 'updatedAt'>;

export type OfferRecord = {
  id: string;
  platform: Platform;
  source: OfferSource;
  detectedAt: string;
  price: number;
  pickupKm: number;
  pickupMin: number;
  tripKm: number;
  tripMin: number;
  passengerRating: number | null;
  destinationText: string | null;
  vehicleId: string | null;
  costPerKm: number;
  perKm: number;
  perHour: number;
  profit: number;
  color: Color;
  mainReason: string | null;
  status: OfferStatus;
  finalPrice: number | null;
  updatedAt: string;
};

export function toVehicleCosts(
  v: Pick<
    Vehicle,
    'fuelPrice' | 'kmPerUnit' | 'maintenancePerKm' | 'depreciationPerKm' | 'rentalPerKm'
  >,
): VehicleCosts {
  return {
    fuelPrice: v.fuelPrice,
    kmPerLiter: v.kmPerUnit,
    maintenancePerKm: v.maintenancePerKm,
    depreciationPerKm: v.depreciationPerKm,
    rentalPerKm: v.rentalPerKm,
  };
}
