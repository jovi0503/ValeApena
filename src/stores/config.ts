import { create } from 'zustand';

import { RideReader } from '../../modules/ride-reader';

import { evaluate } from '@/core/evaluate';
import { pickRuleSet } from '@/core/rules';
import type { Evaluation, Offer, Platform } from '@/core/types';
import type { RuleSet, RuleSetInput, Vehicle, VehicleInput } from '@/db/models';
import { toVehicleCosts } from '@/db/models';
import * as ruleRepo from '@/db/ruleSets';
import * as vehicleRepo from '@/db/vehicles';

type ConfigState = {
  loaded: boolean;
  vehicles: Vehicle[];
  ruleSets: RuleSet[];
  load: () => Promise<void>;
  saveVehicle: (input: VehicleInput, id?: string) => Promise<string>;
  setActiveVehicle: (id: string) => Promise<void>;
  updateFuelPrice: (id: string, price: number) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
  saveRuleSet: (input: RuleSetInput, id?: string) => Promise<string>;
  setActiveRuleSet: (id: string) => Promise<void>;
  deleteRuleSet: (id: string) => Promise<void>;
};

export const useConfigStore = create<ConfigState>((set, get) => {
  const withReload =
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      const result = await fn(...args);
      await get().load();
      return result;
    };

  return {
    loaded: false,
    vehicles: [],
    ruleSets: [],

    load: async () => {
      const [vehicles, ruleSets] = await Promise.all([
        vehicleRepo.listVehicles(),
        ruleRepo.listRuleSets(),
      ]);
      set({ vehicles, ruleSets, loaded: true });
      syncNativeConfig(vehicles, ruleSets);
    },

    saveVehicle: withReload(vehicleRepo.saveVehicle),
    setActiveVehicle: withReload(vehicleRepo.setActiveVehicle),
    updateFuelPrice: withReload(vehicleRepo.updateFuelPrice),
    deleteVehicle: withReload(vehicleRepo.deleteVehicle),
    saveRuleSet: withReload(ruleRepo.saveRuleSet),
    setActiveRuleSet: withReload(ruleRepo.setActiveRuleSet),
    deleteRuleSet: withReload(ruleRepo.deleteRuleSet),
  };
});

function syncNativeConfig(vehicles: Vehicle[], ruleSets: RuleSet[]) {
  if (!RideReader) return;
  const vehicle = vehicles.find((v) => v.isActive);
  const rules = (p: Platform) => pickRuleSet(ruleSets, p) ?? null;
  RideReader.syncConfig(
    vehicle
      ? JSON.stringify({
          vehicle: toVehicleCosts(vehicle),
          rules: { uber: rules('uber'), '99': rules('99') },
        })
      : null,
  );
}

export const selectActiveVehicle = (s: ConfigState): Vehicle | undefined =>
  s.vehicles.find((v) => v.isActive);

export type EvaluationContext =
  | { ok: true; evaluation: Evaluation; vehicle: Vehicle; ruleSet: RuleSet }
  | { ok: false; missing: 'vehicle' | 'rules' };

export function evaluateWithActiveConfig(
  offer: Offer,
  state: Pick<ConfigState, 'vehicles' | 'ruleSets'>,
): EvaluationContext {
  const vehicle = state.vehicles.find((v) => v.isActive);
  if (!vehicle) return { ok: false, missing: 'vehicle' };
  const ruleSet = pickRuleSet(state.ruleSets, offer.platform);
  if (!ruleSet) return { ok: false, missing: 'rules' };
  return {
    ok: true,
    evaluation: evaluate(offer, toVehicleCosts(vehicle), ruleSet),
    vehicle,
    ruleSet,
  };
}
