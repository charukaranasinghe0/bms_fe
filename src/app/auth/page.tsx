"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";
import { BakeryLogoIcon } from "@/components/icons/NavIcons";

interface LoginForm {
  username: string;
  password: string;
}

export default function AuthPage() {
  const { login, user, ready } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (ready && user) {
      router.replace("/dashboard");
    }
  }, [ready, user, router]);

  const onSubmit = async (data: LoginForm) => {
    try {
      await login(data.username, data.password);
      toast.success("Welcome back!");
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Invalid username or password.";
      toast.error(msg);
    }
  };

  // If already logged in, show nothing while redirect happens
  if (ready && user) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
            <BakeryLogoIcon className="h-10 w-10" />
          </div>
          <CardTitle className="text-xl">Bakery POS</CardTitle>
          <CardDescription>Sign in to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Username</label>
              <Input
                {...register("username", { required: "Username is required" })}
                placeholder="cashier"
                autoComplete="username"
                autoFocus
              />
              {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Password</label>
              <Input
                type="password"
                {...register("password", { required: "Password is required", minLength: { value: 4, message: "Min 4 characters" } })}
                placeholder="••••••••"
                autoComplete="current-password"
              />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white"
            >
              {isSubmitting ? <><Spinner className="h-4 w-4 mr-2" /> Signing in...</> : "Sign In"}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            cashier / cashier123 · admin / admin123
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
