import api from "./axios";

export interface ReportSummary {
  totalOrders: number;
  totalRevenue: number;
  totalDiscount: number;
  avgOrderValue: number;
  revenueByPayment: Record<string, number>;
  ordersByStatus: Record<string, number>;
  topProducts: { name: string; qty: number; revenue: number }[];
  dailyRevenue: { date: string; revenue: number }[];
}

export const reportsApi = {
  getSummary: async (from?: string, to?: string): Promise<ReportSummary> => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await api.get<ReportSummary>(`/reports/summary?${params.toString()}`);
    return res.data;
  },
};
