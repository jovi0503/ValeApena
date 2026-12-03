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

export const fuelUnit: Record<FuelType, { consumption: string; price: string }> = {
  gasoline: { consumption: 'km/l', price: 'R$/l' },
  ethanol: { consumption: 'km/l', price: 'R$/l' },
  cng: { consumption: 'km/m³', price: 'R$/m³' },
  electric: { consumption: 'km/kWh', price: 'R$/kWh' },
};

export const colorLabel: Record<Color, string> = {
  green: 'VALE A PENA',
  yellow: 'TALVEZ',
  red: 'NÃO VALE',
};

export const colorTagLabel: Record<Color, string> = {
  green: 'Verde',
  yellow: 'Amarela',
  red: 'Vermelha',
};

export const colorFilterLabel: Record<Color, string> = {
  green: 'Verdes',
  yellow: 'Amarelas',
  red: 'Vermelhas',
};

export const colorHint: Record<Color, string> = {
  green: 'Dentro das suas regras',
  yellow: 'Próxima do seu limite',
  red: 'Abaixo das suas regras',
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
