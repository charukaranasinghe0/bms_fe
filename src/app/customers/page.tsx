"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/contexts/AuthContext";
import { customersApi } from "@/services/customers";
import api from "@/services/axios";
import type { Customer } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";

// ── Register Form ─────────────────────────────────────────────────────────────
function RegisterForm({ onRegistered }: { onRegistered?: () => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({ name: "", phone: searchParams.get("phone") ?? "", email: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/customers", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        ...(form.email.trim() ? { email: form.email.trim() } : {}),
      });
      toast.success(`${form.name} registered successfully`);
      setSuccess(true);
      onRegistered?.();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : "Failed to register customer.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <div className="text-3xl">✓</div>
        <p className="font-semibold text-green-700">{form.name} registered!</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.back()}>← Back to POS</Button>
          <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => { setForm({ name: "", phone: "", email: "" }); setSuccess(false); }}>
            Register Another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1">
        <label className="text-sm font-medium">Full Name *</label>
        <Input name="name" value={form.name} onChange={handleChange} placeholder="Sarah Ahmed" required />
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium">Phone *</label>
        <Input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="0501234567" required />
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium">Email <span className="text-xs text-muted-foreground">(optional)</span></label>
        <Input name="email" type="email" value={form.email} onChange={handleChange} placeholder="sarah@email.com" />
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" disabled={loading} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
          {loading ? <><Spinner className="h-4 w-4 mr-1" />Registering...</> : "Register"}
        </Button>
      </div>
    </form>
  );
}

// ── Edit Modal ────────────────────────────────────────────────────────────────
function EditModal({ customer, onClose, onSaved }: { customer: Customer; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: customer.name, phone: customer.phone, email: customer.email ?? "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await customersApi.update(customer.id, { name: form.name, phone: form.phone, email: form.email || undefined });
      toast.success("Customer updated");
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Failed to update customer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Edit Customer</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Name *</label>
              <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Phone *</label>
              <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <Input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={loading} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {loading ? "Saving..." : "Save"}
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
  const { user } = useAuth();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const isAdmin = (user as { role?: string } | null)?.role === "ADMIN";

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
    if (!user) { router.replace("/auth"); return; }
    load();
  }, [user, router]);

  const handleDelete = async (c: Customer) => {
    if (!confirm(`Delete customer "${c.name}"? This cannot be undone.`)) return;
    try {
      await customersApi.remove(c.id);
      toast.success(`${c.name} deleted`);
      load();
    } catch {
      toast.error("Failed to delete customer");
    }
  };

  const columns: ColumnDef<Customer>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    { accessorKey: "phone", header: "Phone" },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => row.original.email
        ? <span className="text-sm">{row.original.email}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      accessorKey: "createdAt",
      header: "Registered",
      cell: ({ row }) => row.original.createdAt
        ? <span className="text-xs text-muted-foreground">{new Date(row.original.createdAt).toLocaleDateString()}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => setEditCustomer(row.original)}>Edit</Button>
          {isAdmin && (
            <Button size="sm" variant="destructive" onClick={() => handleDelete(row.original)}>Delete</Button>
          )}
        </div>
      ),
    },
  ];

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Customers</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage customer accounts</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Register form */}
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

        {/* Customer list */}
        <div className="lg:col-span-2">
          <DataTable
            columns={columns}
            data={customers}
            loading={loading}
            searchColumn="name"
            searchPlaceholder="Search customers..."
            emptyMessage="No customers registered yet."
          />
        </div>
      </div>

      {editCustomer && (
        <EditModal customer={editCustomer} onClose={() => setEditCustomer(null)} onSaved={load} />
      )}
    </div>
  );
}
