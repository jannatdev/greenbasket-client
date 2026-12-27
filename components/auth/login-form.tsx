"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

import { authClient } from "@/lib/auth.client";
import { login, logout } from "@/lib/api/auth";
import { useAuth } from "@/contexts/auth-context";
import { readRedirectParam } from "@/lib/auth-redirect";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { GoogleIcon } from "@/components/auth/google-icon";
import { describeSocialError } from "@/components/auth/auth-errors";

type FieldName = "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

export function LoginForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const { refreshSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const clearFieldError = (field: FieldName) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: FieldErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!password) {
      nextErrors.password = "Password is required.";
    }
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      // JWT sign-in — sets the httpOnly session cookie on the API host.
      await login(trimmedEmail, password);

      // Pull the fresh profile into the auth context so the navbar
      // flips to its signed-in state without a full reload.
      await refreshSession();

      toast.add({
        type: "success",
        title: "Welcome back!",
        description: "You are now signed in.",
      });
      // Continue shopping: return to the page that triggered the login
      // (e.g. checkout), otherwise land on the home page.
      router.push(readRedirectParam() ?? "/");
    } catch (error) {
      toast.add({
        type: "error",
        title: "Sign in failed",
        description:
          error instanceof Error && error.message
            ? error.message
            : "Sign in failed. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (googleLoading || submitting) return;

    if (!googleEnabled) {
      toast.add({
        type: "error",
        title: "Google sign-in unavailable",
        description:
          "Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the environment, then restart.",
      });
      return;
    }

    setGoogleLoading(true);
    try {
      // Drop any stale JWT session first, so the Google account that
      // comes back is the one signed in after the exchange.
      await logout();

      const { data, error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: readRedirectParam() ?? "/",
      });

      if (error) {
        const result = describeSocialError(error);
        toast.add({
          type: "error",
          title: "Google sign-in",
          description: "key" in result ? result.key : result.message,
        });
        return;
      }

      if (data?.url) window.location.href = data.url;
    } catch (error) {
      const result = describeSocialError(error);
      toast.add({
        type: "error",
        title: "Google sign-in",
        description: "key" in result ? result.key : result.message,
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Welcome back</CardTitle>
        <CardDescription>
          Log in to continue shopping at GreenBasket.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full gap-2"
          onClick={handleGoogle}
          disabled={googleLoading || submitting}
        >
          {googleLoading ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <GoogleIcon className="size-4" />
          )}
          Continue with Google
        </Button>

        <div className="flex items-center gap-3" aria-hidden="true">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">
            or log in with email
          </span>
          <Separator className="flex-1" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {/* Email */}
          <div className="grid gap-2">
            <Label htmlFor="login-email">Email Address</Label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="h-11 pl-9"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearFieldError("email");
                }}
                aria-invalid={Boolean(errors.email)}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div className="grid gap-2">
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Your password"
                className="h-11 pr-10 pl-9"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearFieldError("password");
                }}
                aria-invalid={Boolean(errors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="h-11 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {submitting ? (
              <>
                <Loader2 aria-hidden="true" className="animate-spin" />
                Signing in…
              </>
            ) : (
              "Log in"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            onClick={(event) => {
              // Keep the post-auth redirect when moving between auth pages.
              const redirect = readRedirectParam();
              if (!redirect) return;
              event.preventDefault();
              router.push(`/register?redirect=${encodeURIComponent(redirect)}`);
            }}
            className="font-medium text-primary hover:underline"
          >
            Register
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
