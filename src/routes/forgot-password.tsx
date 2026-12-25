import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { buildPageMeta } from "@/lib/seo/buildMeta";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
  head: () =>
    buildPageMeta({
      title: "Reset password",
      description: "Reset your Luxury Bus Rental account password.",
      path: "/forgot-password",
      noindex: true,
    }),
});

const MIN_PASSWORD = 8;

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const sendMut = useMutation({
    mutationFn: () => api("/api/auth/password/forgot", { method: "POST", body: JSON.stringify({ email }) }),
    onSuccess: () => {
      setStep("reset");
      toast.success("If this email has an account, a code is on its way.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetMut = useMutation({
    mutationFn: () =>
      api("/api/auth/password/reset", { method: "POST", body: JSON.stringify({ email, code, password }) }),
    onSuccess: () => {
      toast.success("Password updated. Please log in.");
      navigate({ to: "/login", search: { role: "customer" } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const submitReset = () => {
    if (password.length < MIN_PASSWORD) return toast.error(`Use at least ${MIN_PASSWORD} characters`);
    if (password !== confirm) return toast.error("Passwords do not match");
    resetMut.mutate();
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="flex min-h-[80vh] items-center justify-center pb-16 pt-24">
        <div className="mx-4 w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-lg sm:p-8">
          <h1 className="font-display text-2xl font-bold text-foreground">Reset your password</h1>
          {step === "email" ? (
            <form
              className="mt-5 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                sendMut.mutate();
              }}
            >
              <p className="text-sm text-muted-foreground">
                Enter your account email and we will send you a 6-digit code.
              </p>
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.trim())}
                  required
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={sendMut.isPending} loading={sendMut.isPending}>
                {sendMut.isPending ? "Sending…" : "Send code"}
              </Button>
            </form>
          ) : (
            <form
              className="mt-5 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                submitReset();
              }}
            >
              <p className="text-sm text-muted-foreground">
                Enter the code sent to <strong className="text-foreground">{email}</strong>. It is valid for 10 minutes.
              </p>
              <div className="space-y-2">
                <Label htmlFor="reset-code">6-digit code</Label>
                <Input
                  id="reset-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-password">New password</Label>
                <Input
                  id="reset-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-confirm">Confirm new password</Label>
                <Input
                  id="reset-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={resetMut.isPending} loading={resetMut.isPending}>
                {resetMut.isPending ? "Updating…" : "Update password"}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setStep("email")}>
                Use another email or get a new code
              </Button>
            </form>
          )}
          <p className="mt-6 text-center text-sm">
            <Link to="/login" search={{ role: "customer" }} className="text-primary hover:underline">
              Back to login
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
