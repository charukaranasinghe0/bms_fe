import api from "./axios";

export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";
export type PromotionScope = "ORDER" | "PRODUCT" | "CATEGORY";

export interface Promotion {
  id: string;
  name: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  scope: PromotionScope;
  productIds: string[];
  category?: string | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  minOrderAmount?: number | null;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePromotionInput {
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  scope?: PromotionScope;
  productIds?: string[];
  category?: string;
  startsAt: string;
  endsAt: string;
  isActive?: boolean;
  minOrderAmount?: number;
}

export type UpdatePromotionInput = Partial<CreatePromotionInput>;

export const promotionsApi = {
  list: async (activeOnly = false): Promise<Promotion[]> => {
    const res = await api.get<{ success: boolean; data: Promotion[] }>(
      `/promotions${activeOnly ? "?active=true" : ""}`,
    );
    return res.data.data;
  },

  getOne: async (id: string): Promise<Promotion> => {
    const res = await api.get<{ success: boolean; data: Promotion }>(`/promotions/${id}`);
    return res.data.data;
  },

  create: async (input: CreatePromotionInput): Promise<Promotion> => {
    const res = await api.post<{ success: boolean; data: Promotion }>("/promotions", input);
    return res.data.data;
  },

  update: async (id: string, input: UpdatePromotionInput): Promise<Promotion> => {
    const res = await api.patch<{ success: boolean; data: Promotion }>(`/promotions/${id}`, input);
    return res.data.data;
  },

  toggle: async (id: string): Promise<Promotion> => {
    const res = await api.patch<{ success: boolean; data: Promotion }>(`/promotions/${id}/toggle`);
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/promotions/${id}`);
  },
};
