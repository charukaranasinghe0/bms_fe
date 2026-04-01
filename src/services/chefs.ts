import api from "./axios";
import type { Chef } from "@/types/pos";

export interface CreateChefInput {
  name: string;
  status?: "AVAILABLE" | "BUSY";
}

export const chefsApi = {
  list: async (): Promise<Chef[]> => {
    const res = await api.get<{ success: boolean; data: Chef[] }>("/chefs");
    return res.data.data;
  },

  create: async (input: CreateChefInput): Promise<Chef> => {
    const res = await api.post<{ success: boolean; data: Chef }>("/chefs", input);
    return res.data.data;
  },

  update: async (id: string, input: Partial<CreateChefInput>): Promise<Chef> => {
    const res = await api.patch<{ success: boolean; data: Chef }>(`/chefs/${id}`, input);
    return res.data.data;
  },

  setStatus: async (id: string, status: "AVAILABLE" | "BUSY"): Promise<Chef> => {
    const res = await api.patch<{ success: boolean; data: Chef }>(`/chefs/${id}/status`, { status });
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/chefs/${id}`);
  },
};
