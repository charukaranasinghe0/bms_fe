import api from "./axios";

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  isPerishable: boolean;
  minReorderLevel: number;
  totalQuantity: number;
  nextExpiry: string | null;
  isLowStock: boolean;
}

export interface InventoryBatch {
  id: string;
  itemId: string;
  lotNumber: string | null;
  quantity: number;
  unitCost: number | null;
  expirationDate: string | null;
  receivedAt: string;
}

export interface InventoryAlert {
  lowStockItems: { id: string; name: string; category: string; totalQuantity: number; minReorderLevel: number }[];
  expiringBatches: { id: string; itemId: string; itemName: string; lotNumber: string | null; quantity: number; expirationDate: string }[];
}

export interface Equipment {
  id: string;
  name: string;
  serialNumber: string | null;
  totalMaintenanceCost: number;
  upcomingMaintenance: { nextDueDate: string; description: string | null } | null;
}

export interface RecipeItem {
  id: string;
  productId: string;
  inventoryItemId: string;
  quantityPerUnit: number;
  inventoryItem: { id: string; name: string; unit: string };
}

type ApiResponse<T> = { success: boolean; data: T };

export const inventoryApi = {
  listItems: async (): Promise<InventoryItem[]> => {
    const res = await api.get<ApiResponse<InventoryItem[]>>("/inventory/items");
    return res.data.data;
  },

  createItem: async (data: { name: string; category: string; unit: string; isPerishable?: boolean; minReorderLevel?: number }): Promise<InventoryItem> => {
    const res = await api.post<ApiResponse<InventoryItem>>("/inventory/items", data);
    return res.data.data;
  },

  listBatches: async (itemId: string): Promise<InventoryBatch[]> => {
    const res = await api.get<ApiResponse<InventoryBatch[]>>(`/inventory/items/${itemId}/batches`);
    return res.data.data;
  },

  createBatch: async (data: { itemId: string; lotNumber?: string; quantity: number; unitCost?: number; expirationDate?: string | null }): Promise<InventoryBatch> => {
    const res = await api.post<ApiResponse<InventoryBatch>>("/inventory/batches", data);
    return res.data.data;
  },

  adjustStock: async (data: { batchId: string; quantity: number; type: "USE" | "SALE" | "DAMAGE" | "LOSS"; reason?: string }): Promise<void> => {
    await api.post("/inventory/batches/adjust", data);
  },

  getAlerts: async (): Promise<InventoryAlert> => {
    const res = await api.get<ApiResponse<InventoryAlert>>("/inventory/alerts");
    return res.data.data;
  },

  getRecipe: async (productId: string): Promise<RecipeItem[]> => {
    const res = await api.get<ApiResponse<RecipeItem[]>>(`/inventory/recipes/${productId}`);
    return res.data.data;
  },

  upsertRecipeItem: async (data: { productId: string; inventoryItemId: string; quantityPerUnit: number }): Promise<void> => {
    await api.post("/inventory/recipes", data);
  },

  deleteRecipeItem: async (productId: string, inventoryItemId: string): Promise<void> => {
    await api.delete(`/inventory/recipes/${productId}/${inventoryItemId}`);
  },

  listEquipment: async (): Promise<Equipment[]> => {
    const res = await api.get<ApiResponse<Equipment[]>>("/inventory/equipment");
    return res.data.data;
  },

  createEquipment: async (data: { name: string; serialNumber?: string }): Promise<Equipment> => {
    const res = await api.post<ApiResponse<Equipment>>("/inventory/equipment", data);
    return res.data.data;
  },

  createMaintenance: async (data: { equipmentId: string; description?: string; cost?: number; nextDueDate?: string }): Promise<void> => {
    await api.post("/inventory/equipment/maintenance", data);
  },

  getUsageReport: async (from?: string, to?: string) => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await api.get<ApiResponse<unknown>>(`/inventory/reports/usage?${params}`);
    return res.data.data;
  },
};
