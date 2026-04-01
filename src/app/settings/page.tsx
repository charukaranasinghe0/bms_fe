"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/services/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/Spinner";

interface PasswordForm {
  current: string;
  next: string;
  confirm: string;
}

export default function SettingsPage() {
  const { user, ready, logout } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>();

  useEffect(() => {
    if (ready && !user) router.replace("/auth");
  }, [ready, user, router]);

  if (!ready || !user) return null;

  const onPasswordSubmit = async (data: PasswordForm) => {
    try {
      await api.patch("/users/me/password", {
        currentPassword: data.current,
        newPassword: data.next,
      });
      toast.success("Password changed successfully");
      reset();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Failed to change password");
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
          <CardDescription>Your account information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-xl font-bold text-amber-700">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-lg">{user.name}</p>
              {user.email && <p className="text-sm text-muted-foreground">{user.email}</p>}
              <Badge variant="outline">{user.role ?? "USER"}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change Password</CardTitle>
          <CardDescription>Update your account password</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Current Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                {...register("current", { required: "Current password is required" })}
              />
              {errors.current && <p className="text-xs text-destructive">{errors.current.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">New Password</label>
              <Input
                type="password"
                placeholder="Min. 6 characters"
                {...register("next", {
                  required: "New password is required",
                  minLength: { value: 6, message: "Must be at least 6 characters" },
                })}
              />
              {errors.next && <p className="text-xs text-destructive">{errors.next.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Confirm New Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                {...register("confirm", {
                  required: "Please confirm your password",
                  validate: (val) => val === watch("next") || "Passwords do not match",
                })}
              />
              {errors.confirm && <p className="text-xs text-destructive">{errors.confirm.message}</p>}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-500 hover:bg-amber-600 text-white"
            >
              {isSubmitting ? <><Spinner className="h-4 w-4 mr-2" />Updating...</> : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danger zone */}
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Sign out of your account</p>
              <p className="text-xs text-muted-foreground">You will be redirected to the login page</p>
            </div>
            <Button variant="destructive" onClick={() => logout()}>Sign Out</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
