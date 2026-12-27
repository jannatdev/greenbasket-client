"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  X,
} from "lucide-react";

import { authClient } from "@/lib/auth.client";
import { logout, register } from "@/lib/api/auth";
import { loginUrlFor, readRedirectParam } from "@/lib/auth-redirect";
import { toast } from "@/components/ui/toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { GoogleIcon } from "@/components/auth/google-icon";
import { describeSocialError } from "@/components/auth/auth-errors";

type RegisterRole = "normal-user" | "store-manager";
type FieldName = "name" | "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

/** Role values must match the backend schema in `lib/auth.ts`. */
const ROLE_ITEMS: Record<string, string> = {
  "normal-user": "Normal User",
  "store-manager": "Store Manager",
};

/** Live password rules (validated while the user types). */
const PASSWORD_RULES: { id: string; label: string; test: (value: string) => boolean }[] = [
  { id: "uppercase", label: "At least one uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { id: "lowercase", label: "At least one lowercase letter", test: (value) => /[a-z]/.test(value) },
  { id: "length", label: "Minimum 6 characters", test: (value) => value.length >= 6 },
];

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
console.log("API BASE URL:", API_BASE_URL);

function validate(values: {
  name: string;
  email: string;
  password: string;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.name.trim()) {
    errors.name = "Full name is required.";
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = "Email address is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  } else if (!PASSWORD_RULES.every((rule) => rule.test(values.password))) {
    errors.password = "Password does not meet all requirements below.";
  }

  return errors;
}

export function RegisterForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const uploadIdRef = useRef(0);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RegisterRole>("normal-user");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Profile photo state (preview → upload → hosted URL).
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [googleLoading, setGoogleLoading] = useState(false);

  // Revoke object URLs on unmount.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const setPreview = (url: string | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPhotoPreview(url);
  };

  const clearFieldError = (field: FieldName) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const handlePhotoSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.add({
        type: "error",
        title: "Unsupported file type",
        description: "Please choose a JPG, JPEG, PNG or WEBP image.",
      });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.add({
        type: "error",
        title: "Image too large",
        description: "Please choose an image smaller than 2 MB.",
      });
      return;
    }

    const uploadId = ++uploadIdRef.current;
    setPreview(URL.createObjectURL(file));
    setPhotoUrl(null);
    setUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(
        `${API_BASE_URL}/api/v1/upload/profile`,
        { method: "POST", body: formData },
      );
      console.log(
  "Upload endpoint:",
  `${API_BASE_URL}/api/v1/upload/profile`
);
      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        url?: string;
        message?: string;
      } | null;

      if (uploadId !== uploadIdRef.current) return; // a newer file was selected
      if (!response.ok || !payload?.url) {
        throw new Error(payload?.message ?? "The image could not be uploaded.");
      }

      setPhotoUrl(payload.url);
    } catch (error) {
      if (uploadId !== uploadIdRef.current) return;
      setPreview(null);
      setPhotoUrl(null);
      toast.add({
        type: "error",
        title: "Photo upload failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      if (uploadId === uploadIdRef.current) setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    uploadIdRef.current += 1; // ignore any in-flight upload
    setPreview(null);
    setPhotoUrl(null);
    setUploadingPhoto(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || uploadingPhoto) return;

    const nextErrors = validate({ name, email, password });
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      // JWT sign-up — creates a normal-user / store-manager account.
      // The form keeps its "log in to continue" flow, so no session is
      // established here (the server does not set the cookie).
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        ...(photoUrl ? { image: photoUrl } : {}),
      });

      toast.add({
        type: "success",
        title: "Account created",
        description: "Welcome to GreenBasket! Log in to continue.",
      });
      // Keep the original destination (e.g. a product page) across login.
      const redirect = readRedirectParam();
      router.push(redirect ? loginUrlFor(redirect) : "/");
    } catch (error) {

      toast.add({
        type: "error",
        title: "Registration failed",
        description:
          error instanceof Error && error.message
            ? error.message
            : "Registration failed. Please try again.",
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
        title: "Google sign-up unavailable",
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
        callbackURL: "/",
      });

      if (error) {
         const result = describeSocialError(error);
        toast.add({
          type: "error",
          title: "Google sign-up",
          description: "key" in result ? result.key : result.message,
        });
        return;
      }

      if (data?.url) window.location.href = data.url;
    } catch (error) {
       const result = describeSocialError(error);
      toast.add({
        type: "error",
        title: "Google sign-up",
        description: "key" in result ? result.key : result.message,
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Join GreenBasket and start shopping fresh groceries today.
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
            or sign up with email
          </span>
          <Separator className="flex-1" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {/* Full Name */}
          <div className="grid gap-2">
            <Label htmlFor="register-name">Full Name</Label>
            <div className="relative">
              <User
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                className="h-11 pl-9"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearFieldError("name");
                }}
                aria-invalid={Boolean(errors.name)}
              />
            </div>
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name}</p>
            )}
          </div>

          {/* Email */}
          <div className="grid gap-2">
            <Label htmlFor="register-email">Email Address</Label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="register-email"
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

          {/* Profile Photo (optional) */}
          <div className="grid gap-2">
            <Label htmlFor="register-photo">
              Profile Photo{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar size="lg" className="size-16 ring-2 ring-border">
                  {photoPreview && (
                    <AvatarImage
                      src={photoPreview}
                      alt="Profile photo preview"
                    />
                  )}
                  <AvatarFallback className="bg-primary/10 text-primary">
                    <User aria-hidden="true" className="size-6" />
                  </AvatarFallback>
                </Avatar>

                {uploadingPhoto && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center rounded-full bg-background/70"
                  >
                    <Loader2 className="size-5 animate-spin text-primary" />
                  </span>
                )}

                {!uploadingPhoto && photoUrl && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background"
                  >
                    <Check className="size-3" />
                  </span>
                )}

                {photoPreview && !uploadingPhoto && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    aria-label="Remove profile photo"
                    className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground ring-2 ring-background"
                  >
                    <X aria-hidden="true" className="size-3" />
                  </button>
                )}
              </div>

              <div className="grid gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                >
                  <Camera aria-hidden="true" />
                  {photoPreview ? "Change Photo" : "Upload Profile Photo"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  JPG, JPEG, PNG or WEBP · max 2 MB
                </p>
                {uploadingPhoto && (
                  <p className="text-xs text-primary">Uploading photo…</p>
                )}
              </div>
            </div>
            <input
              ref={fileInputRef}
              id="register-photo"
              type="file"
              accept={ALLOWED_IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={handlePhotoSelect}
              aria-label="Upload profile photo"
            />
          </div>

          {/* Password */}
          <div className="grid gap-2">
            <Label htmlFor="register-password">Password</Label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a password"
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
            <ul className="grid gap-1" aria-label="Password requirements">
              {PASSWORD_RULES.map((rule) => {
                const met = rule.test(password);
                return (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1.5 text-xs ${
                      met ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-3.5 shrink-0 items-center justify-center rounded-full ${
                        met
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {met ? (
                        <Check className="size-2.5" />
                      ) : (
                        <X className="size-2.5" />
                      )}
                    </span>
                    {rule.label}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Role */}
          <div className="grid gap-2">
            <Label id="register-role-label">Role</Label>
            <Select
              value={role}
              items={ROLE_ITEMS}
              onValueChange={(value) => setRole(value as RegisterRole)}
            >
              <SelectTrigger
                className="h-11 w-full"
                aria-labelledby="register-role-label"
              >
                <SelectValue placeholder="Select your role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal-user">Normal User</SelectItem>
                <SelectItem value="store-manager">Store Manager</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Normal users can shop; store managers can manage their store.
            </p>
          </div>

          <Button
            type="submit"
            disabled={submitting || uploadingPhoto}
            className="h-11 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {submitting ? (
              <>
                <Loader2 aria-hidden="true" className="animate-spin" />
                Creating account…
              </>
            ) : (
              "Create Account"
            )}
          </Button>

          {uploadingPhoto && (
            <p className="text-center text-xs text-muted-foreground">
              Waiting for the photo upload to finish…
            </p>
          )}
        </form>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Login
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
