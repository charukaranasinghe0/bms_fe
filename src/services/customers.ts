import api from "./axios";
import type { Customer } from "@/types/pos";

export const customersApi = {
  list: async (): Promise<Customer[]> => {
    const res = await api.get<Customer[]>("/customers");
    return res.data;
  },

  update: async (id: string, data: Partial<Customer>): Promise<Customer> => {
    const res = await api.put<Customer>(`/customers/${id}`, data);
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/customers/${id}`);
  },
};
