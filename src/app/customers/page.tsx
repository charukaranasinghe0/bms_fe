"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { customersApi } from "@/services/customers";
import api from "@/services/axios";
import type { Customer } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

// ── Register Form ─────────────────────────────────────────────────────────────
interface RegisterFields { name: string; phone: string; email: string }

function RegisterForm({ onRegistered }: { onRegistered?: () => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [success, setSuccess] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<RegisterFields>({ defaultValues: { name: "", phone: searchParams.get("phone") ?? "", email: "" } });

  const onSubmit = async (data: RegisterFields) => {
    try {
      await api.post("/customers", {
        name: data.name.trim(),
        phone: data.phone.trim(),
        ...(data.email.trim() ? { email: data.email.trim() } : {}),
      });
      toast.success(`${data.name} registered successfully`);
      setSuccess(data.name);
      onRegistered?.();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : "Failed to register customer.");
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <div className="text-3xl">✓</div>
        <p className="font-semibold text-green-700">{success} registered!</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.back()}>← Back to POS</Button>
          <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => { reset(); setSuccess(null); }}>
            Register Another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <label className="text-sm font-medium">Full Name *</label>
        <Input {...register("name", { required: "Name is required" })} placeholder="Sarah Ahmed" className="mt-1" />
        <FieldError msg={errors.name?.message} />
      </div>
      <div>
        <label className="text-sm font-medium">Phone *</label>
        <Input {...register("phone", {
          required: "Phone is required",
          pattern: { value: /^\d{7,15}$/, message: "Enter a valid phone number (digits only)" },
        })} type="tel" placeholder="0501234567" className="mt-1" />
        <FieldError msg={errors.phone?.message} />
      </div>
      <div>
        <label className="text-sm font-medium">Email <span className="text-xs text-muted-foreground">(optional)</span></label>
        <Input {...register("email", {
          pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" },
        })} type="email" placeholder="sarah@email.com" className="mt-1" />
        <FieldError msg={errors.email?.message} />
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
          {isSubmitting ? <><Spinner className="h-4 w-4 mr-1" />Registering...</> : "Register"}
        </Button>
      </div>
    </form>
  );
}

// ── Edit Modal ────────────────────────────────────────────────────────────────
interface EditFields { name: string; phone: string; email: string }

function EditModal({ customer, onClose, onSaved }: { customer: Customer; onClose: () => void; onSaved: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<EditFields>({ defaultValues: { name: customer.name, phone: customer.phone, email: customer.email ?? "" } });

  const onSubmit = async (data: EditFields) => {
    try {
      await customersApi.update(customer.id, { name: data.name, phone: data.phone, email: data.email || undefined });
      toast.success("Customer updated");
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Failed to update customer");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Edit Customer</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input {...register("name", { required: "Name is required" })} className="mt-1" />
              <FieldError msg={errors.name?.message} />
            </div>
            <div>
              <label className="text-sm font-medium">Phone *</label>
              <Input {...register("phone", {
                required: "Phone is required",
                pattern: { value: /^\d{7,15}$/, message: "Enter a valid phone number" },
              })} className="mt-1" />
              <FieldError msg={errors.phone?.message} />
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <Input {...register("email", {
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" },
              })} type="email" className="mt-1" />
              <FieldError msg={errors.email?.message} />
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function CustomersPage() {
  const { user, ready } = useRequireAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const isAdmin = user?.role === "ADMIN";

  const load = async () => {
    try {
      const data = await customersApi.list();
      setCustomers(data);
    } catch {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ready && user) load();
  }, [ready, user]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await customersApi.remove(deleteTarget.id);
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete customer");
      setDeleteTarget(null);
    }
  };

  const columns: ColumnDef<Customer>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: "phone", header: "Phone" },
    {
      accessorKey: "email", header: "Email",
      cell: ({ row }) => row.original.email
        ? <span className="text-sm">{row.original.email}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      accessorKey: "createdAt", header: "Registered",
      cell: ({ row }) => row.original.createdAt
        ? <span className="text-xs text-muted-foreground">{new Date(row.original.createdAt).toLocaleDateString()}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      id: "actions", header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => setEditCustomer(row.original)}>Edit</Button>
          {isAdmin && (
            <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(row.original)}>Delete</Button>
          )}
        </div>
      ),
    },
  ];

  if (!ready || !user) return null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Customers</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage customer accounts</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Register New Customer</CardTitle>
            <CardDescription>Add a customer to the system</CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Spinner />}>
              <RegisterForm onRegistered={load} />
            </Suspense>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <DataTable columns={columns} data={customers} loading={loading}
            searchColumn="name" searchPlaceholder="Search customers..."
            emptyMessage="No customers registered yet." />
        </div>
      </div>

      {editCustomer && (
        <EditModal customer={editCustomer} onClose={() => setEditCustomer(null)} onSaved={load} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Customer"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
