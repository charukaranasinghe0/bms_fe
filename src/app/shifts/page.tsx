"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  shiftsApi,
  type Shift,
  type ShiftStatus,
  type TaskStatus,
} from "@/services/shifts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// ── Helpers ───────────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

function apiErr(err: unknown) {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data
      ?.message ?? "Something went wrong"
  );
}

const STATUS_COLORS: Record<ShiftStatus, string> = {
  SCHEDULED: "bg-blue-100 text-blue-700",
  ACTIVE: "bg-green-100 text-green-700",
  COMPLETED: "bg-zinc-100 text-zinc-600",
  CANCELLED: "bg-red-100 text-red-600",
};

const TASK_COLORS: Record<TaskStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  DONE: "bg-green-100 text-green-700",
  SKIPPED: "bg-zinc-100 text-zinc-500",
};

// ── Create Shift Modal ────────────────────────────────────────────────────────
interface ShiftFields {
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
}

function CreateShiftModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ShiftFields>({
    defaultValues: { date: "", startTime: "08:00", endTime: "16:00", notes: "" },
  });

  const onSubmit = async (data: ShiftFields) => {
    try {
      await shiftsApi.create(data);
      toast.success("Shift created");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader>
          <CardTitle>Create Shift</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Date *</label>
              <Input type="date" {...register("date", { required: "Required" })} className="mt-1" />
              <FieldError msg={errors.date?.message} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Start Time *</label>
                <Input type="time" {...register("startTime", { required: "Required" })} className="mt-1" />
                <FieldError msg={errors.startTime?.message} />
              </div>
              <div>
                <label className="text-sm font-medium">End Time *</label>
                <Input type="time" {...register("endTime", { required: "Required" })} className="mt-1" />
                <FieldError msg={errors.endTime?.message} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Notes</label>
              <Input {...register("notes")} placeholder="Optional notes" className="mt-1" />
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
              >
                {isSubmitting ? "Saving..." : "Create"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Assign Staff Modal ────────────────────────────────────────────────────────
interface AssignFields { userId: string; duty: string }

function AssignModal({
  shiftId,
  onClose,
  onSaved,
}: {
  shiftId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AssignFields>({ defaultValues: { userId: "", duty: "CASHIER" } });

  const onSubmit = async (data: AssignFields) => {
    try {
      await shiftsApi.assignStaff(shiftId, data);
      toast.success("Staff assigned");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Assign Staff</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">User ID *</label>
              <Input {...register("userId", { required: "Required" })} placeholder="Paste user UUID" className="mt-1" />
              <FieldError msg={errors.userId?.message} />
            </div>
            <div>
              <label className="text-sm font-medium">Duty *</label>
              <select
                {...register("duty", { required: "Required" })}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {["CASHIER", "BAKER", "CLEANER", "MANAGER", "DELIVERY"].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <FieldError msg={errors.duty?.message} />
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Assigning..." : "Assign"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Add Task Modal ────────────────────────────────────────────────────────────
interface TaskFields { assignedTo: string; title: string; description: string }

function AddTaskModal({
  shiftId,
  onClose,
  onSaved,
}: {
  shiftId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TaskFields>({ defaultValues: { assignedTo: "", title: "", description: "" } });

  const onSubmit = async (data: TaskFields) => {
    try {
      await shiftsApi.createTask(shiftId, data);
      toast.success("Task added");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Add Task</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Assign To (User ID) *</label>
              <Input {...register("assignedTo", { required: "Required" })} placeholder="Paste user UUID" className="mt-1" />
              <FieldError msg={errors.assignedTo?.message} />
            </div>
            <div>
              <label className="text-sm font-medium">Title *</label>
              <Input {...register("title", { required: "Required" })} placeholder="e.g. Prepare croissants" className="mt-1" />
              <FieldError msg={errors.title?.message} />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Input {...register("description")} placeholder="Optional details" className="mt-1" />
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Saving..." : "Add Task"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Shift Detail Panel ────────────────────────────────────────────────────────
function ShiftDetail({
  shift,
  onRefresh,
  onClose,
}: {
  shift: Shift;
  onRefresh: () => void;
  onClose: () => void;
}) {
  const [showAssign, setShowAssign] = useState(false);
  const [showTask, setShowTask] = useState(false);

  const handleStatusChange = async (status: ShiftStatus) => {
    try {
      await shiftsApi.update(shift.id, { status });
      toast.success("Status updated");
      onRefresh();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  const handleClockIn = async (assignmentId: string) => {
    try {
      await shiftsApi.clockIn(assignmentId);
      toast.success("Clocked in");
      onRefresh();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  const handleClockOut = async (assignmentId: string) => {
    try {
      await shiftsApi.clockOut(assignmentId);
      toast.success("Clocked out");
      onRefresh();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    try {
      await shiftsApi.removeAssignment(assignmentId);
      toast.success("Assignment removed");
      onRefresh();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  const handleTaskStatus = async (taskId: string, status: TaskStatus) => {
    try {
      await shiftsApi.updateTaskStatus(taskId, status);
      toast.success("Task updated");
      onRefresh();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await shiftsApi.deleteTask(taskId);
      toast.success("Task deleted");
      onRefresh();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/30 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-zinc-900">
              {new Date(shift.date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </h2>
            <p className="text-sm text-zinc-500">{shift.startTime} – {shift.endTime}</p>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 text-xl font-bold">✕</button>
        </div>

        {/* Status */}
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[shift.status]}`}>
            {shift.status}
          </span>
          {(["SCHEDULED", "ACTIVE", "COMPLETED", "CANCELLED"] as ShiftStatus[]).map((s) => (
            s !== shift.status && (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                className="text-xs text-zinc-500 hover:text-zinc-800 underline"
              >
                → {s}
              </button>
            )
          ))}
        </div>

        {shift.notes && (
          <p className="text-sm text-zinc-600 bg-zinc-50 rounded-lg px-3 py-2">{shift.notes}</p>
        )}

        {/* Assignments */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-zinc-800">Staff Assignments</h3>
            <Button size="sm" onClick={() => setShowAssign(true)} className="bg-amber-500 hover:bg-amber-600 text-white text-xs h-7">
              + Assign
            </Button>
          </div>
          {shift.assignments.length === 0 ? (
            <p className="text-sm text-zinc-400">No staff assigned yet.</p>
          ) : (
            <div className="space-y-2">
              {shift.assignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-lg border border-zinc-100 px-3 py-2 bg-zinc-50">
                  <div>
                    <p className="text-xs font-semibold text-zinc-700">{a.duty}</p>
                    <p className="text-[10px] text-zinc-400 font-mono">{a.userId.slice(0, 8)}…</p>
                    <p className="text-[10px] text-zinc-500">
                      {a.clockIn ? `In: ${new Date(a.clockIn).toLocaleTimeString()}` : "Not clocked in"}
                      {a.clockOut ? ` · Out: ${new Date(a.clockOut).toLocaleTimeString()}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {!a.clockIn && (
                      <button onClick={() => handleClockIn(a.id)} className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded font-medium hover:bg-green-200">
                        Clock In
                      </button>
                    )}
                    {a.clockIn && !a.clockOut && (
                      <button onClick={() => handleClockOut(a.id)} className="text-[10px] bg-orange-100 text-orange-700 px-2 py-1 rounded font-medium hover:bg-orange-200">
                        Clock Out
                      </button>
                    )}
                    <button onClick={() => handleRemoveAssignment(a.id)} className="text-[10px] bg-red-50 text-red-500 px-2 py-1 rounded font-medium hover:bg-red-100">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tasks */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-zinc-800">Tasks</h3>
            <Button size="sm" onClick={() => setShowTask(true)} className="bg-amber-500 hover:bg-amber-600 text-white text-xs h-7">
              + Task
            </Button>
          </div>
          {shift.tasks.length === 0 ? (
            <p className="text-sm text-zinc-400">No tasks yet.</p>
          ) : (
            <div className="space-y-2">
              {shift.tasks.map((t) => (
                <div key={t.id} className="rounded-lg border border-zinc-100 px-3 py-2 bg-zinc-50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-800 truncate">{t.title}</p>
                      {t.description && <p className="text-xs text-zinc-500">{t.description}</p>}
                      <p className="text-[10px] text-zinc-400 font-mono mt-0.5">{t.assignedTo.slice(0, 8)}…</p>
                    </div>
                    <span className={`flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${TASK_COLORS[t.status]}`}>
                      {t.status}
                    </span>
                  </div>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {(["PENDING", "IN_PROGRESS", "DONE", "SKIPPED"] as TaskStatus[]).map((s) => (
                      s !== t.status && (
                        <button
                          key={s}
                          onClick={() => handleTaskStatus(t.id, s)}
                          className="text-[10px] bg-white border border-zinc-200 text-zinc-600 px-2 py-0.5 rounded hover:bg-zinc-100"
                        >
                          {s}
                        </button>
                      )
                    ))}
                    <button
                      onClick={() => handleDeleteTask(t.id)}
                      className="text-[10px] bg-red-50 text-red-500 px-2 py-0.5 rounded hover:bg-red-100 ml-auto"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAssign && (
        <AssignModal shiftId={shift.id} onClose={() => setShowAssign(false)} onSaved={onRefresh} />
      )}
      {showTask && (
        <AddTaskModal shiftId={shift.id} onClose={() => setShowTask(false)} onSaved={onRefresh} />
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ShiftsPage() {
  useRequireAuth();

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<Shift | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await shiftsApi.list(filterDate || undefined);
      setShifts(data);
    } catch (err) {
      toast.error(apiErr(err));
    } finally {
      setLoading(false);
    }
  }, [filterDate]);

  useEffect(() => { void load(); }, [load]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this shift?")) return;
    try {
      await shiftsApi.delete(id);
      toast.success("Shift deleted");
      void load();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  const refreshSelected = async () => {
    await load();
    if (selected) {
      const updated = await shiftsApi.get(selected.id).catch(() => null);
      if (updated) setSelected(updated);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Shifts & Tasks</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Manage staff schedules, assignments, and tasks</p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-amber-500 hover:bg-amber-600 text-white"
        >
          + New Shift
        </Button>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <Input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="w-44"
        />
        {filterDate && (
          <button
            onClick={() => setFilterDate("")}
            className="text-xs text-zinc-500 hover:text-zinc-800 underline"
          >
            Clear filter
          </button>
        )}
        <span className="text-sm text-zinc-400">{shifts.length} shift{shifts.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Shifts Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : shifts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
          <span className="text-5xl mb-3">🗓️</span>
          <p className="text-sm font-medium">No shifts found</p>
          <p className="text-xs mt-1">Create a shift to get started</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shifts.map((shift) => (
            <Card
              key={shift.id}
              className="cursor-pointer hover:shadow-md transition-shadow border-zinc-100"
              onClick={() => setSelected(shift)}
            >
              <CardContent className="p-4 space-y-3">
                {/* Date & time */}
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-zinc-900 text-sm">
                      {new Date(shift.date).toLocaleDateString("en-US", {
                        weekday: "short", month: "short", day: "numeric",
                      })}
                    </p>
                    <p className="text-xs text-zinc-500">{shift.startTime} – {shift.endTime}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_COLORS[shift.status]}`}>
                    {shift.status}
                  </span>
                </div>

                {/* Stats */}
                <div className="flex gap-4 text-xs text-zinc-500">
                  <span>👤 {shift.assignments.length} staff</span>
                  <span>✅ {shift.tasks.filter((t) => t.status === "DONE").length}/{shift.tasks.length} tasks</span>
                </div>

                {/* Notes */}
                {shift.notes && (
                  <p className="text-xs text-zinc-400 truncate">{shift.notes}</p>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-xs h-7"
                    onClick={() => setSelected(shift)}
                  >
                    Manage
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 text-red-500 hover:text-red-700 hover:border-red-300"
                    onClick={() => handleDelete(shift.id)}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreate && (
        <CreateShiftModal onClose={() => setShowCreate(false)} onSaved={load} />
      )}
      {selected && (
        <ShiftDetail
          shift={selected}
          onRefresh={refreshSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
