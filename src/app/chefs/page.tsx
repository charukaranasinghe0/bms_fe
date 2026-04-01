"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/contexts/AuthContext";
import { chefsApi, type CreateChefInput } from "@/services/chefs";
import type { Chef } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";

// ── Chef Form Modal ───────────────────────────────────────────────────────────
function ChefFormModal({
  chef,
  onClose,
  onSaved,
}: {
  chef?: Chef;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateChefInput>({
    defaultValues: { name: chef?.name ?? "", status: chef?.status ?? "AVAILABLE" },
  });

  const onSubmit = async (data: CreateChefInput) => {
    try {
      if (chef) {
        await chefsApi.update(chef.id, data);
        toast.success("Chef updated");
      } else {
        await chefsApi.create(data);
        toast.success("Chef added");
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Failed to save chef");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader>
          <CardTitle>{chef ? "Edit Chef" : "Add Chef"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Name *</label>
              <Input
                {...register("name", { required: "Name is required", minLength: { value: 2, message: "Min 2 characters" } })}
                placeholder="e.g. Chef Antoine"
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Status</label>
              <select
                {...register("status")}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="AVAILABLE">Available</option>
                <option value="BUSY">Busy</option>
              </select>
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
                {isSubmitting ? <><Spinner className="h-4 w-4 mr-2" />Saving...</> : chef ? "Update" : "Add Chef"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ChefsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [chefs, setChefs] = useState<Chef[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalChef, setModalChef] = useState<Chef | undefined>();
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Chef | null>(null);

  const isAdmin = (user as { role?: string } | null)?.role === "ADMIN";

  const load = async () => {
    try {
      const data = await chefsApi.list();
      setChefs(data);
    } catch {
      toast.error("Failed to load chefs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { router.replace("/auth"); return; }
    load();
  }, [user, router]);

  const handleToggleStatus = async (chef: Chef) => {
    const next = chef.status === "AVAILABLE" ? "BUSY" : "AVAILABLE";
    try {
      await chefsApi.setStatus(chef.id, next);
      toast.success(`${chef.name} marked as ${next}`);
      load();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await chefsApi.remove(deleteTarget.id);
      toast.success(`${deleteTarget.name} removed`);
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete chef");
      setDeleteTarget(null);
    }
  };

  const available = chefs.filter((c) => c.status === "AVAILABLE").length;
  const busy = chefs.filter((c) => c.status === "BUSY").length;

  const columns: ColumnDef<Chef>[] = [
    {
      accessorKey: "name",
      header: "Chef",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">
            {row.original.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
          </div>
          <span className="font-medium">{row.original.name}</span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "AVAILABLE" ? "default" : "secondary"}>
          {row.original.status === "AVAILABLE" ? "✓ Available" : "⏳ Busy"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleToggleStatus(row.original)}
          >
            {row.original.status === "AVAILABLE" ? "Mark Busy" : "Mark Available"}
          </Button>
          {isAdmin && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setModalChef(row.original); setShowModal(true); }}
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setDeleteTarget(row.original)}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Chefs</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage kitchen staff and availability</p>
        </div>
        {isAdmin && (
          <Button
            className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => { setModalChef(undefined); setShowModal(true); }}
          >
            + Add Chef
          </Button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Chefs", value: chefs.length },
          { label: "Available", value: available, color: "text-green-600" },
          { label: "Busy", value: busy, color: "text-amber-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">{s.label}</p>
              <p className={`mt-1 text-2xl font-bold ${s.color ?? ""}`}>{loading ? "—" : s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={chefs}
        loading={loading}
        searchColumn="name"
        searchPlaceholder="Search chefs..."
        emptyMessage="No chefs added yet."
      />

      {showModal && (
        <ChefFormModal
          chef={modalChef}
          onClose={() => setShowModal(false)}
          onSaved={load}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Chef"
        description={`Remove "${deleteTarget?.name}" from the system? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
