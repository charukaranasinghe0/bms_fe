import api from "./axios";
import type { Order } from "@/types/pos";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

interface OrdersResponse {
  orders: Order[];
  total: number;
}

export interface OrderFilters {
  skip?: number;
  take?: number;
  customerId?: string;
  from?: string;
  to?: string;
}

export const ordersApi = {
  getOrders: async (filters?: OrderFilters): Promise<OrdersResponse> => {
    const params = new URLSearchParams();
    if (filters?.skip !== undefined) params.set("skip", String(filters.skip));
    if (filters?.take !== undefined) params.set("take", String(filters.take));
    if (filters?.customerId) params.set("customerId", filters.customerId);
    if (filters?.from) params.set("from", filters.from);
    if (filters?.to) params.set("to", filters.to);

    const res = await api.get<ApiResponse<OrdersResponse>>(
      `/pos/orders?${params.toString()}`
    );
    return res.data.data;
  },

  getOrderById: async (id: string): Promise<Order> => {
    const res = await api.get<ApiResponse<Order>>(`/pos/orders/${id}`);
    return res.data.data;
  },
};
