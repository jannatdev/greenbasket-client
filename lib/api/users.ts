import { ApiError, apiFetch } from "@/lib/api/http";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isActive: boolean;
  phone: string | null;
  storeId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  image?: string | null;
  phone?: string | null;
}

/** GET /api/v1/users/me — fetches the signed-in user's profile. */
export async function fetchMyProfile(): Promise<UserProfile> {
  const payload = await apiFetch<{ data?: UserProfile }>("/api/v1/users/me", {
    cache: "no-store",
  });
  if (!payload.data) {
    throw new ApiError("Profile could not be loaded.", 500);
  }
  return payload.data;
}

/** PATCH /api/v1/users/me — updates the signed-in user's safe profile fields. */
export async function updateMyProfile(
  input: UpdateProfileInput,
): Promise<UserProfile> {
  const payload = await apiFetch<{ data?: UserProfile }>("/api/v1/users/me", {
    method: "PATCH",
    body: input,
  });
  if (!payload.data) {
    throw new ApiError("Profile could not be updated.", 500);
  }
  return payload.data;
}
