"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type LoginValues = { identifier: string; password: string };

export function LoginForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>();

  const onSubmit = async (values: LoginValues) => {
    try {
      const isEmail = values.identifier.includes("@");
      let failed = false;
      if (isEmail) {
        const { error } = await authClient.signIn.email({ email: values.identifier, password: values.password });
        failed = Boolean(error);
      } else {
        const response = await fetch("/api/voter/sign-in", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ voterId: values.identifier, password: values.password }) });
        failed = !response.ok;
      }
      if (failed) {
        setError("root.server", {
          message: "The voter ID/email or password is incorrect.",
        });
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("root.server", {
        message: "Sign-in is temporarily unavailable. Please try again.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="identifier">Demo Voter ID or Email</Label>
        <Input
          id="identifier"
          type="text"
          autoComplete="username"
          aria-invalid={Boolean(errors.identifier)}
          {...register("identifier", { required: "Enter your voter ID or email." })}
        />
        {errors.identifier ? (
          <p className="text-xs text-red-600">{errors.identifier.message}</p>
        ) : null}
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          <Link href="/forgot-password" className="text-sm font-semibold text-[#007649] hover:underline">
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...register("password", { required: "Password is required." })}
        />
        {errors.password ? (
          <p className="text-xs text-red-600">{errors.password.message}</p>
        ) : null}
      </div>
      {errors.root?.server ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {errors.root.server.message}
        </div>
      ) : null}
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Signing in...
          </>
        ) : (
          "Sign in securely"
        )}
      </Button>
      <p className="text-center text-sm text-slate-600">
        Need to activate your account?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#007649] hover:underline"
        >
          Register
        </Link>
      </p>
    </form>
  );
}
