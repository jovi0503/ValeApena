export type Platform = 'uber' | '99';
export type VehicleType = 'car' | 'moto';
export type FuelType = 'gasoline' | 'ethanol' | 'cng' | 'electric';
export type Color = 'green' | 'yellow' | 'red';
export type OfferStatus = 'accepted' | 'declined' | 'expired';
export type OfferSource = 'auto' | 'manual';

export type Offer = {
  platform: Platform;
  price: number;
  pickupKm: number;
  pickupMin: number;
  tripKm: number;
  tripMin: number;
  passengerRating?: number;
  destinationText?: string;
};

export type VehicleCosts = {
  fuelPrice: number;
  kmPerLiter: number;
  maintenancePerKm?: number;
  depreciationPerKm?: number;
  rentalPerKm?: number;
};

export type Rules = {
  minPerKm: number;
  minPerHour: number;
  minProfit: number;
  maxPickupKm: number;
  maxPickupMin: number;
  minRating?: number;
  yellowTolerance: number;
  avoidDestinations: string[];
};

export type CriterionId =
  | 'perKm'
  | 'perHour'
  | 'profit'
  | 'rating'
  | 'pickupKm'
  | 'pickupMin'
  | 'avoidDestination'
  | 'invalidData';

export type Evaluation = {
  color: Color;
  perKm: number;
  perHour: number;
  profit: number;
  profitPerHour: number;
  costPerKm: number;
  mainCriterion?: CriterionId;
  mainReason?: string;
  failed: CriterionId[];
};
