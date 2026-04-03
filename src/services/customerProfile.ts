import api from "./axios";
import type { Customer } from "@/types/pos";

export interface LoyaltyConfig {
  id: string;
  currencyCode: string;
  currencySymbol: string;
  pointsPerAmount: number;
  amountPerPoints: number;
  redeemThreshold: number;
  redeemDiscount: number;
  regularThreshold: number;
  loyalThreshold: number;
  vipThreshold: number;
  updatedAt: string;
  updatedBy: string | null;
}

export interface CustomerProfile extends Customer {
  loyaltyPoints: number;
  customerType: string;
  loyaltyDiscount: number;
  totalSpent: number;
  totalOrders: number;
  orders: {
    id: string;
    total: number;
    discount: number;
    paymentMethod: string;
    status: string;
    createdAt: string;
    items: { quantity: number; price: number; product: { name: string } }[];
  }[];
  config: LoyaltyConfig;
}

type ApiResponse<T> = { success: boolean; data: T };

export const customerProfileApi = {
  getConfig: async (): Promise<LoyaltyConfig> => {
    const res = await api.get<ApiResponse<LoyaltyConfig>>("/customer-profile/config");
    return res.data.data;
  },

  updateConfig: async (data: Partial<LoyaltyConfig>): Promise<LoyaltyConfig> => {
    const res = await api.patch<ApiResponse<LoyaltyConfig>>("/customer-profile/config", data);
    return res.data.data;
  },

  getProfile: async (id: string): Promise<CustomerProfile> => {
    const res = await api.get<ApiResponse<CustomerProfile>>(`/customer-profile/${id}`);
    return res.data.data;
  },

  getProfileByPhone: async (phone: string): Promise<CustomerProfile> => {
    const res = await api.get<ApiResponse<CustomerProfile>>(`/customer-profile/phone/${phone}`);
    return res.data.data;
  },

  adjustPoints: async (id: string, points: number, reason?: string): Promise<Customer> => {
    const res = await api.patch<ApiResponse<Customer>>(`/customer-profile/${id}/points`, { points, reason });
    return res.data.data;
  },

  redeemPoints: async (id: string): Promise<{ deducted: number; discount: number }> => {
    const res = await api.post<ApiResponse<{ deducted: number; discount: number }>>(`/customer-profile/${id}/redeem`);
    return res.data.data;
  },

  getPosCustomerInfo: async (phone: string): Promise<{ exists: boolean; data?: Customer }> => {
    const res = await api.get<ApiResponse<{ exists: boolean; data?: Customer }>>(`/pos/customer?phone=${encodeURIComponent(phone)}`);
    return res.data.data;
  },
};

export const CUSTOMER_TYPE_LABELS: Record<string, { label: string; color: string; emoji: string }> = {
  NEW:     { label: "New",     color: "bg-zinc-100 text-zinc-700",    emoji: "👋" },
  REGULAR: { label: "Regular", color: "bg-blue-100 text-blue-700",    emoji: "⭐" },
  LOYAL:   { label: "Loyal",   color: "bg-amber-100 text-amber-700",  emoji: "🏆" },
  VIP:     { label: "VIP",     color: "bg-purple-100 text-purple-700", emoji: "💎" },
};
