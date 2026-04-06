import api from "./axios";

export type ShiftStatus = "SCHEDULED" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type TaskStatus = "PENDING" | "IN_PROGRESS" | "DONE" | "SKIPPED";

export interface ShiftAssignment {
  id: string;
  userId: string;
  duty: string;
  clockIn: string | null;
  clockOut: string | null;
}

export interface ShiftTask {
  id: string;
  assignedTo: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface Shift {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
  assignments: ShiftAssignment[];
  tasks: ShiftTask[];
}

type ApiResponse<T> = { success: boolean; data: T };

export const shiftsApi = {
  list: async (date?: string): Promise<Shift[]> => {
    const params = date ? `?date=${date}` : "";
    const res = await api.get<ApiResponse<Shift[]>>(`/shifts${params}`);
    return res.data.data;
  },

  get: async (id: string): Promise<Shift> => {
    const res = await api.get<ApiResponse<Shift>>(`/shifts/${id}`);
    return res.data.data;
  },

  create: async (data: { date: string; startTime: string; endTime: string; notes?: string }): Promise<Shift> => {
    const res = await api.post<ApiResponse<Shift>>("/shifts", data);
    return res.data.data;
  },

  update: async (id: string, data: { status?: ShiftStatus; notes?: string; startTime?: string; endTime?: string }): Promise<Shift> => {
    const res = await api.patch<ApiResponse<Shift>>(`/shifts/${id}`, data);
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/shifts/${id}`);
  },

  assignStaff: async (shiftId: string, data: { userId: string; duty: string }): Promise<ShiftAssignment> => {
    const res = await api.post<ApiResponse<ShiftAssignment>>(`/shifts/${shiftId}/assign`, data);
    return res.data.data;
  },

  removeAssignment: async (assignmentId: string): Promise<void> => {
    await api.delete(`/shifts/assignments/${assignmentId}`);
  },

  clockIn: async (assignmentId: string): Promise<ShiftAssignment> => {
    const res = await api.patch<ApiResponse<ShiftAssignment>>(`/shifts/assignments/${assignmentId}/clock-in`);
    return res.data.data;
  },

  clockOut: async (assignmentId: string): Promise<ShiftAssignment> => {
    const res = await api.patch<ApiResponse<ShiftAssignment>>(`/shifts/assignments/${assignmentId}/clock-out`);
    return res.data.data;
  },

  createTask: async (shiftId: string, data: { assignedTo: string; title: string; description?: string }): Promise<ShiftTask> => {
    const res = await api.post<ApiResponse<ShiftTask>>(`/shifts/${shiftId}/tasks`, data);
    return res.data.data;
  },

  updateTaskStatus: async (taskId: string, status: TaskStatus): Promise<ShiftTask> => {
    const res = await api.patch<ApiResponse<ShiftTask>>(`/shifts/tasks/${taskId}/status`, { status });
    return res.data.data;
  },

  deleteTask: async (taskId: string): Promise<void> => {
    await api.delete(`/shifts/tasks/${taskId}`);
  },

  getAttendanceReport: async (from?: string, to?: string) => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await api.get<ApiResponse<unknown>>(`/shifts/reports/attendance?${params}`);
    return res.data.data;
  },
};
