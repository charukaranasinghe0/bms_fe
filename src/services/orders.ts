import api from "./axios";
import type { Order } from "@/types/pos";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const ordersApi = {
  getOrders: async (): Promise<Order[]> => {
    const res = await api.get<ApiResponse<Order[]>>("/pos/orders");
    return res.data.data ?? [];
  },

  getOrderById: async (id: string): Promise<Order> => {
    const res = await api.get<ApiResponse<Order>>(`/pos/orders/${id}`);
    return res.data.data;
  },
};
