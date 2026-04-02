import api from "./axios";
import type { Product, CookCategory } from "@/types/pos";

export interface CreateProductInput {
  name: string;
  description?: string;
  sku?: string;
  price: number;
  unit?: string;
  stockQty?: number;
  lowStockThreshold?: number;
  isAvailable?: boolean;
  requiresCooking?: boolean;
  cookCategory?: CookCategory | null;
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  sku?: string;
  price?: number;
  unit?: string;
  stockQty?: number;
  lowStockThreshold?: number;
  isAvailable?: boolean;
  requiresCooking?: boolean;
  cookCategory?: CookCategory | null;
}

export const productsApi = {
  list: async (): Promise<{ success: boolean; data: Product[] }> => {
    const res = await api.get<{ success: boolean; data: Product[] }>("/products");
    return res.data;
  },

  create: async (input: CreateProductInput): Promise<Product> => {
    const res = await api.post<{ success: boolean; data: Product }>("/products", input);
    return res.data.data;
  },

  update: async (id: string, input: UpdateProductInput): Promise<Product> => {
    const res = await api.patch<{ success: boolean; data: Product }>(`/products/${id}`, input);
    return res.data.data;
  },

  toggle: async (id: string): Promise<Product> => {
    const res = await api.patch<{ success: boolean; data: Product }>(`/products/${id}/toggle`);
    return res.data.data;
  },

  adjustStock: async (id: string, delta: number): Promise<Product> => {
    const res = await api.patch<{ success: boolean; data: Product }>(`/products/${id}/stock`, { delta });
    return res.data.data;
  },

  getLowStock: async (): Promise<Product[]> => {
    const res = await api.get<{ success: boolean; data: Product[] }>("/products/low-stock");
    return res.data.data ?? [];
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  },
};
