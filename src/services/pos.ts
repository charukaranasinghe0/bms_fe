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
    paymentMethod: "CASH" | "CARD";
  }) => {
    const res = await api.post<ApiResponse<Order>>("/pos/orders", payload);
    return res.data.data;
  },

  downloadBill: (orderId: string) => {
    return `${api.defaults.baseURL}/pos/orders/${orderId}/bill`;
  },
};
