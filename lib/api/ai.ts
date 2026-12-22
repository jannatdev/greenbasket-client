import { apiFetch } from "@/lib/api/http";
import type { Product } from "@/lib/types";

/** One earlier turn echoed back to the server as conversation context. */
export interface AiChatHistoryEntry {
  role: "user" | "assistant";
  content: string;
}

/** `data` payload of `POST /api/v1/ai/chat`. */
export interface AiChatReply {
  /** Plain-text answer from the assistant (marker line already stripped). */
  reply: string;
  /**
   * Catalogue products the server verified against MongoDB before
   * returning them — the same shape as the shop's `Product`, so cards
   * reuse the existing formatting, navigation and cart helpers.
   * Empty when the answer recommends nothing concrete.
   */
  recommendations: Product[];
}

interface AiChatResponse {
  success: boolean;
  message: string;
  data: AiChatReply;
}

/**
 * Sends the customer's message plus recent conversation context to the
 * Express AI endpoint (`/api/v1/ai/chat`, session required). The Gemini
 * key never touches this file — it is read server-side only, and no
 * model call happens from the browser.
 */
export async function askAiChat(
  message: string,
  history: AiChatHistoryEntry[] = [],
): Promise<AiChatReply> {
  const payload = await apiFetch<AiChatResponse>("/api/v1/ai/chat", {
    method: "POST",
    body: { message, history },
  });

  return payload.data;
}
