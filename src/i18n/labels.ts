// Rótulos de domínio em pt-BR, centralizados para i18n futuro (RNF07).
import type {
  Color,
  FuelType,
  OfferSource,
  OfferStatus,
  Platform,
  VehicleType,
} from '@/core/types';

export const platformLabel: Record<Platform, string> = { uber: 'Uber', '99': '99' };

export const vehicleTypeLabel: Record<VehicleType, string> = { car: 'Carro', moto: 'Moto' };

export const fuelTypeLabel: Record<FuelType, string> = {
  gasoline: 'Gasolina',
  ethanol: 'Etanol',
  cng: 'GNV',
  electric: 'Elétrico',
};

/** Unidade do consumo e do preço por tipo de combustível. */
export const fuelUnit: Record<FuelType, { consumption: string; price: string }> = {
  gasoline: { consumption: 'km/l', price: 'R$/l' },
  ethanol: { consumption: 'km/l', price: 'R$/l' },
  cng: { consumption: 'km/m³', price: 'R$/m³' },
  electric: { consumption: 'km/kWh', price: 'R$/kWh' },
};

export const colorLabel: Record<Color, string> = {
  green: 'Vale a pena',
  yellow: 'No limite',
  red: 'Não vale',
};

export const statusLabel: Record<OfferStatus, string> = {
  accepted: 'Aceita',
  declined: 'Recusada',
  expired: 'Expirada',
};

export const sourceLabel: Record<OfferSource, string> = {
  auto: 'Automática',
  manual: 'Manual',
};
