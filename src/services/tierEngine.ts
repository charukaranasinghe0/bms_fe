import api from "./axios";

export interface LoyaltyTier {
  id: string;
  name: string;
  minPoints: number;
  maxPoints: number | null;
  pointMultiplier: string; // Decimal comes as string from Prisma JSON
  perksConfig: PerksConfig;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PerksConfig {
  free_coffee?: boolean;
  birthday_discount?: number;
  [key: string]: unknown;
}

export interface LoyaltySettings {
  id: string;
  pointsPerCurrencyUnit: string;
  redemptionThreshold: number;
  redemptionValue: string;
  currencyCode: string;
  currencySymbol: string;
  updatedAt: string;
}

export type TierFormValues = {
  name: string;
  minPoints: number;
  maxPoints: number | null;
  pointMultiplier: number;
  perksConfig: PerksConfig;
};

type ApiResponse<T> = { success: boolean; data: T; message?: string };

export const tierEngineApi = {
  listTiers: async (): Promise<LoyaltyTier[]> => {
    const res = await api.get<ApiResponse<LoyaltyTier[]>>("/loyalty-tiers");
    return res.data.data;
  },

  createTier: async (data: TierFormValues): Promise<LoyaltyTier> => {
    const res = await api.post<ApiResponse<LoyaltyTier>>("/loyalty-tiers", data);
    return res.data.data;
  },

  updateTier: async (id: string, data: Partial<TierFormValues>): Promise<LoyaltyTier> => {
    const res = await api.patch<ApiResponse<LoyaltyTier>>(`/loyalty-tiers/${id}`, data);
    return res.data.data;
  },

  deleteTier: async (id: string): Promise<{ deleted: string; affectedCustomers: number }> => {
    const res = await api.delete<ApiResponse<{ deleted: string; affectedCustomers: number }>>(`/loyalty-tiers/${id}`);
    return res.data.data;
  },

  getSettings: async (): Promise<LoyaltySettings> => {
    const res = await api.get<ApiResponse<LoyaltySettings>>("/loyalty-tiers/settings");
    return res.data.data;
  },

  updateSettings: async (data: Partial<Omit<LoyaltySettings, "id" | "updatedAt">>): Promise<LoyaltySettings> => {
    const res = await api.patch<ApiResponse<LoyaltySettings>>("/loyalty-tiers/settings", data);
    return res.data.data;
  },

  recalculate: async (): Promise<{ recalculated: number }> => {
    const res = await api.post<ApiResponse<{ recalculated: number }>>("/loyalty-tiers/recalculate");
    return res.data.data;
  },
};
