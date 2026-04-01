import api from "./axios";

export interface KitchenOrder {
  id: string;
  status: "PENDING" | "IN_PROGRESS" | "DONE";
  cookCategory: "PASTRY" | "BREAD" | "HOT_FOOD";
  createdAt: string;
  acceptedAt: string | null;
  completedAt: string | null;
  assignedChefName: string | null;
  product: {
    id: string;
    name: string;
    cookCategory: string | null;
    imageUrl: string | null;
    requiresCooking: boolean;
  };
  order: {
    id: string;
    createdAt: string;
    paymentMethod: string;
    customer: { name: string; phone: string };
  };
  orderItem: {
    quantity: number;
    assignedChefId: string | null;
  };
}

export interface KitchenChef {
  id: string;
  name: string;
  status: "AVAILABLE" | "BUSY";
  activeOrders: number;
  currentItems: string[];
}

export interface KitchenStats {
  pending: number;
  inProgress: number;
  done: number;
  total: number;
}

export interface KitchenProduct {
  id: string;
  name: string;
  cookCategory: string | null;
  isAvailable: boolean;
  imageUrl: string | null;
  requiresCooking: boolean;
}

export const kitchenApi = {
  getActiveOrders: async (): Promise<KitchenOrder[]> => {
    const res = await api.get<KitchenOrder[]>("/kitchen/orders");
    return res.data;
  },

  getChefs: async (): Promise<KitchenChef[]> => {
    const res = await api.get<KitchenChef[]>("/kitchen/chefs");
    return res.data;
  },

  getStats: async (): Promise<KitchenStats> => {
    const res = await api.get<KitchenStats>("/kitchen/stats");
    return res.data;
  },

  getProducts: async (): Promise<KitchenProduct[]> => {
    const res = await api.get<KitchenProduct[]>("/kitchen/products");
    return res.data;
  },

  acceptOrder: async (id: string): Promise<KitchenOrder> => {
    const res = await api.patch<KitchenOrder>(`/kitchen/orders/${id}/accept`);
    return res.data;
  },

  markDone: async (id: string): Promise<KitchenOrder> => {
    const res = await api.patch<KitchenOrder>(`/kitchen/orders/${id}/done`);
    return res.data;
  },
};
