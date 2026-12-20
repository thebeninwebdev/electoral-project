"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoaderCircle } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  clearDemoVoterCard,
  demoVoterCardIsExpired,
  readDemoVoterCard,
} from "@/lib/demo/voter-card-session";
import {
  clearIssuedVoterCardLocalData,
  getLatestIssuedVoterCardDisplay,
  purgeExpiredLocalVoterCardData,
} from "@/lib/demo/voter-card-local-db";

type VerificationFormValues = {
  voterId: string;
  fullName: string;
  password: string;
  confirmPassword: string;
  claimToken: string;
};

type FormFieldProps = {
  id: keyof VerificationFormValues;
  label: string;
  error?: string;
  helperText?: string;
  children: React.ReactNode;
};

function FormField({ id, label, error, helperText, children }: FormFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {helperText ? (
        <p
          id={`${id}-description`}
          className="text-xs leading-5 text-slate-500"
        >
          {helperText}
        </p>
      ) : null}
      <p
        id={`${id}-error`}
        aria-live="polite"
        className={error ? "text-xs text-red-600" : "sr-only"}
      >
        {error ?? `No ${label.toLowerCase()} error.`}
      </p>
    </div>
  );
}

export function VoterVerificationForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<VerificationFormValues>();

  const password = useWatch({ control, name: "password" });
  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      await purgeExpiredLocalVoterCardData().catch(() => undefined);
      const card = readDemoVoterCard();
      if (card) {
        if (demoVoterCardIsExpired(card)) {
          clearDemoVoterCard(card.voterId);
          await clearIssuedVoterCardLocalData(card.voterId).catch(() => undefined);
          if (!cancelled) setError("root.server", {
            message: "Your saved demonstration card has expired. Generate a new card to activate an account.",
          });
          return;
        }
        if (cancelled) return;
        setValue("voterId", card.voterId);
        setValue("fullName", card.fullName);
        setValue("claimToken", card.claimToken ?? "");
        return;
      }
      const display = await getLatestIssuedVoterCardDisplay().catch(() => null);
      if (!display || cancelled) return;
      setValue("voterId", display.voterId);
      setValue("fullName", display.fullName);
      setError("root.server", {
        message: "Your card details were restored from this browser, but the private activation credential was not stored. Enter it from the private file saved at issuance.",
      });
    };
    void restore();
    return () => { cancelled = true; };
  }, [setError, setValue]);

  const onSubmit = async (values: VerificationFormValues) => {
    const storedCard = readDemoVoterCard();
    if (
      storedCard &&
      values.claimToken === storedCard.claimToken &&
      values.voterId.trim().toUpperCase() !== storedCard.voterId
    ) {
      setError("root.server", {
        message: "The private activation credential belongs to a different voter ID. Restore the issued card details or generate a new card.",
      });
      return;
    }
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError("root.server", {
          message:
            result?.message ?? "Account activation failed. Please try again.",
        });
        return;
      }

      clearDemoVoterCard(values.voterId.trim().toUpperCase());
      await clearIssuedVoterCardLocalData(values.voterId.trim().toUpperCase()).catch(() => undefined);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("root.server", {
        message:
          "The connection failed. Try signing in if activation may have completed.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <FormField
        id="voterId"
        label="Voter Identification Number"
        error={errors.voterId?.message}
      >
        <Input
          id="voterId"
          type="text"
          autoComplete="off"
          placeholder="Enter your Voter ID Number"
          aria-invalid={Boolean(errors.voterId)}
          aria-describedby="voterId-error"
          {...register("voterId", { required: "Voter ID Number is required." })}
        />
      </FormField>

      <FormField
        id="fullName"
        label="Full Name"
        error={errors.fullName?.message}
        helperText="Include your first name, middle name (if registered), and surname. Name order and capitalization do not matter."
      >
        <Input
          id="fullName"
          type="text"
          autoComplete="name"
          placeholder="Enter your full name"
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby="fullName-description fullName-error"
          {...register("fullName", { required: "Full name is required." })}
        />
      </FormField>

      <FormField
        id="claimToken"
        label="Demo Card Activation Code"
        error={errors.claimToken?.message}
        helperText="Required only for a fictional voter card generated here. It is restored privately from this browser tab; keep it secret."
      >
        <Input id="claimToken" type="password" autoComplete="off" placeholder="Private activation credential" {...register("claimToken")} />
      </FormField>
      <FormField
        id="password"
        label="Password"
        error={errors.password?.message}
        helperText="Use at least 8 characters."
      >
        <PasswordInput
          id="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby="password-description password-error"
          {...register("password", {
            required: "Password is required.",
            minLength: {
              value: 8,
              message: "Password must be at least 8 characters.",
            },
          })}
        />
      </FormField>

      <FormField
        id="confirmPassword"
        label="Verify Password"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby="confirmPassword-error"
          {...register("confirmPassword", {
            required: "Confirm your password.",
            validate: (value) =>
              value === password || "Passwords do not match.",
          })}
        />
      </FormField>

      {errors.root?.server ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {errors.root.server.message}
        </div>
      ) : null}

      <div className="space-y-4 pt-2">
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle
                className="size-5 animate-spin"
                aria-hidden="true"
              />
              Verifying and creating account...
            </>
          ) : (
            "Verify Information & Create Account"
          )}
        </Button>
        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#007649] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008753]/30"
          >
            Sign in
          </Link>
        </p>
      </div>
    </form>
  );
}
