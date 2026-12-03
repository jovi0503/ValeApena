import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { OfferRecord } from '@/db/models';
import { listOffers, type OfferFilters } from '@/db/offers';

/** Lista de ofertas recarregada sempre que a tela ganha foco ou os filtros mudam. */
export function useOffers(filters: OfferFilters) {
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(filters);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setOffers(await listOffers(JSON.parse(key) as OfferFilters));
    } finally {
      setLoading(false);
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { offers, loading, reload };
}
