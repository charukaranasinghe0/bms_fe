import api from "./axios";
import type { Customer, Product, Chef, Order } from "@/types/pos";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const posApi = {
  lookupCustomer: async (phone: string) => {
    const res = await api.get<ApiResponse<{ exists: boolean; data?: Customer }>>(
      `/pos/customer?phone=${encodeURIComponent(phone)}`
    );
    return res.data.data;
  },

  getProducts: async () => {
    const res = await api.get<ApiResponse<Product[]>>("/pos/products");
    return res.data.data;
  },

  getChefs: async () => {
    const res = await api.get<ApiResponse<Chef[]>>("/pos/chefs");
    return res.data.data;
  },

  createOrder: async (payload: {
    customerId: string;
    items: { productId: string; quantity: number; assignedChefId?: string }[];
    discount: number;
    loyaltyDiscount?: number;
    paymentMethod: "CASH" | "CARD";
  }) => {
    const res = await api.post<ApiResponse<Order>>("/pos/orders", payload);
    return res.data.data;
  },

  downloadBill: async (orderId: string): Promise<void> => {
    const res = await api.get(`/pos/orders/${orderId}/bill`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(new Blob([res.data as BlobPart], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${orderId.slice(0, 8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },

  getPendingChefOrders: async () => {
    const res = await api.get<ApiResponse<import("@/types/pos").ChefOrderPending[]>>("/pos/chef-orders/pending");
    return res.data.data ?? [];
  },

  getReadyChefOrders: async () => {
    const res = await api.get<ApiResponse<import("@/types/pos").ChefOrderPending[]>>("/pos/chef-orders/ready");
    return res.data.data ?? [];
  },

  completeChefOrder: async (chefOrderId: string) => {
    const res = await api.patch<ApiResponse<unknown>>(`/pos/chef-orders/${chefOrderId}/complete`);
    return res.data;
  },

  markChefOrderCooked: async (chefOrderId: string) => {
    const res = await api.patch<ApiResponse<unknown>>(`/pos/chef-orders/${chefOrderId}/cooked`);
    return res.data;
  },
};
