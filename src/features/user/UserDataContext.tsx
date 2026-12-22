/* eslint-disable react-refresh/only-export-components -- context + hook module */
/**
 * Chooses the personal-data implementation (PROMPT 12):
 * - Supabase configured AND signed in → SupabaseUserDataService
 *   (private rows, RLS-enforced).
 * - Otherwise → LocalUserDataService (local/demo mode, this device
 *   only, labelled everywhere it is shown).
 * Favorites are cached here so catalog/detail buttons share one state.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { localUserDataService } from '../../services/userData/localUserDataService';
import { SupabaseUserDataService } from '../../services/userData/supabaseUserDataService';
import type { DataMode, FavoriteMedicine, UserDataService } from '../../services/userData/types';
import { useAuth } from '../auth/AuthContext';

export interface UserDataContextValue {
  service: UserDataService;
  mode: DataMode;
  favorites: FavoriteMedicine[];
  favoritesLoading: boolean;
  isFavorite(medicineKey: string): boolean;
  toggleFavorite(medicineKey: string, medicineLabel: string): Promise<void>;
  refreshFavorites(): Promise<void>;
}

const defaultValue: UserDataContextValue = {
  service: localUserDataService,
  mode: 'local',
  favorites: [],
  favoritesLoading: false,
  isFavorite: () => false,
  toggleFavorite: async (medicineKey, medicineLabel) => {
    const favorites = await localUserDataService.listFavorites();
    if (favorites.some((favorite) => favorite.medicineKey === medicineKey)) {
      await localUserDataService.removeFavorite(medicineKey);
    } else {
      await localUserDataService.addFavorite(medicineKey, medicineLabel);
    }
  },
  refreshFavorites: async () => undefined,
};

const UserDataContext = createContext<UserDataContextValue>(defaultValue);

export function useUserData(): UserDataContextValue {
  return useContext(UserDataContext);
}

export function UserDataProvider({ children }: { children: ReactNode }) {
  const { client, user } = useAuth();
  const service = useMemo<UserDataService>(
    () => (client && user ? new SupabaseUserDataService(client, user.id) : localUserDataService),
    [client, user],
  );
  const [favorites, setFavorites] = useState<FavoriteMedicine[]>([]);
  const [loadedService, setLoadedService] = useState<UserDataService | null>(null);
  const favoritesLoading = loadedService !== service;

  const refreshFavorites = useCallback(async () => {
    try {
      const list = await service.listFavorites();
      setFavorites(list);
    } catch {
      setFavorites([]);
    } finally {
      setLoadedService(service);
    }
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    service
      .listFavorites()
      .then((list) => {
        if (!cancelled) setFavorites(list);
      })
      .catch(() => {
        if (!cancelled) setFavorites([]);
      })
      .finally(() => {
        if (!cancelled) setLoadedService(service);
      });
    return () => {
      cancelled = true;
    };
  }, [service]);

  const value = useMemo<UserDataContextValue>(
    () => ({
      service,
      mode: service.mode,
      favorites,
      favoritesLoading,
      isFavorite: (medicineKey) =>
        favorites.some((favorite) => favorite.medicineKey === medicineKey),
      toggleFavorite: async (medicineKey, medicineLabel) => {
        if (favorites.some((favorite) => favorite.medicineKey === medicineKey)) {
          await service.removeFavorite(medicineKey);
          setFavorites((current) =>
            current.filter((favorite) => favorite.medicineKey !== medicineKey),
          );
        } else {
          const favorite = await service.addFavorite(medicineKey, medicineLabel);
          setFavorites((current) => [favorite, ...current]);
        }
      },
      refreshFavorites,
    }),
    [service, favorites, favoritesLoading, refreshFavorites],
  );

  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}
