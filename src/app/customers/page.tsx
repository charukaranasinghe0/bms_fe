"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import api from "@/services/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";

function RegisterCustomerForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [form, setForm] = useState({
    name: "",
    phone: searchParams.get("phone") ?? "",
    email: "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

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
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : "Failed to register customer.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-green-200 bg-green-50 p-8 text-center">
        <div className="text-4xl">✓</div>
        <p className="text-lg font-semibold text-green-800">Customer Registered!</p>
        <p className="text-sm text-green-600">
          <span className="font-medium">{form.name}</span> has been added successfully.
        </p>
        <div className="flex gap-3">
          <Button
            onClick={() => router.back()}
            className="bg-amber-500 hover:bg-amber-600 text-white"
          >
            ← Back to POS
          </Button>
          <Button
            variant="outline"
            onClick={() => { setForm({ name: "", phone: "", email: "" }); setSuccess(false); }}
          >
            Register Another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">
          Full Name <span className="text-destructive">*</span>
        </label>
        <Input
          name="name"
          type="text"
          value={form.name}
          onChange={handleChange}
          placeholder="e.g. Sarah Ahmed"
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">
          Phone Number <span className="text-destructive">*</span>
        </label>
        <Input
          name="phone"
          type="tel"
          value={form.phone}
          onChange={handleChange}
          placeholder="e.g. 0501234567"
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">
          Email <span className="text-xs text-muted-foreground">(optional)</span>
        </label>
        <Input
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="e.g. sarah@email.com"
        />
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={loading}
          className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
        >
          {loading ? <><Spinner className="h-4 w-4 mr-2" /> Registering...</> : "Register Customer"}
        </Button>
      </div>
    </form>
  );
}

export default function CustomersPage() {
  return (
    <div className="flex min-h-screen items-start justify-center bg-muted/30 p-8">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Register Customer</CardTitle>
            <CardDescription>Add a new customer to the system</CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
              <RegisterCustomerForm />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
