"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  Bot,
  ClipboardList,
  HeartPulse,
  PiggyBank,
  RotateCcw,
  Scale,
  Send,
  Sparkles,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from "lucide-react";

import { AiProductCard } from "@/components/ai/ai-product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/contexts/auth-context";
import { askAiChat, type AiChatHistoryEntry } from "@/lib/api/ai";
import { ApiError } from "@/lib/api/http";
import { loginUrlFor } from "@/lib/auth-redirect";
import type { Product } from "@/lib/types";
import { cn } from "cn";

/** One row of the conversation (a failed turn carries its retry data). */
interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Product cards the server verified against MongoDB. */
  recommendations?: Product[];
  /** Set when this turn could not be delivered — shows Retry. */
  failed?: boolean;
  /** Original customer text of a failed turn, re-sent on Retry. */
  retryText?: string;
  /** Context used for the failed turn, replayed verbatim on Retry. */
  retryHistory?: AiChatHistoryEntry[];
  /** Set on 401 — offers a sign-in link instead of a blind retry. */
  signInHref?: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  // Rendered from `messages/<locale>/ai.json` (`welcome`) on mount.
  content: "",
};

/** Chip-label keys of the starter prompts (`suggestions.*`). */
type SuggestionLabel =
  | "weeklyList"
  | "healthyRecommendations"
  | "budgetFriendly"
  | "mealBased"
  | "alternatives"
  | "unitsAndQuantities";

/** One clickable starter prompt on the welcome screen. */
interface Suggestion {
  /** Translation key of the short label shown on the chip. */
  label: SuggestionLabel;
  /** Lucide icon rendered next to the label. */
  icon: LucideIcon;
  /** The predefined question sent to the Gemini backend on click. */
  prompt: string;
}

/**
 * Quick questions shown while there are still unused ones. A chip whose
 * prompt has already been sent is hidden, but the rest keep showing after
 * every answer so the customer always has follow-up questions to tap.
 * They are question prompts only — every answer is generated live by the
 * backend from the real MongoDB catalogue; nothing here is canned.
 */
const SUGGESTIONS: Suggestion[] = [
  {
    label: "weeklyList",
    icon: ClipboardList,
    prompt:
      "Create a weekly grocery shopping list for a family of four, grouped by category, using only products from your catalogue.",
  },
  {
    label: "healthyRecommendations",
    icon: HeartPulse,
    prompt:
      "Recommend healthy grocery products from your catalogue for a balanced diet and explain why each one is a good choice.",
  },
  {
    label: "budgetFriendly",
    icon: PiggyBank,
    prompt:
      "I am on a tight budget. Recommend the best-value products in your catalogue with their prices.",
  },
  {
    label: "mealBased",
    icon: UtensilsCrossed,
    prompt:
      "Suggest the groceries I need for breakfast, lunch, dinner and snacks, using available products from your catalogue.",
  },
  {
    label: "alternatives",
    icon: ArrowLeftRight,
    prompt:
      "Suggest suitable alternatives from your catalogue when a product is unavailable or out of stock, and explain why each alternative fits.",
  },
  {
    label: "unitsAndQuantities",
    icon: Scale,
    prompt:
      "Help me understand grocery units and quantities — when should I buy in grams, kilograms, liters or pieces, and how much is enough?",
  },
];

/** Local message id generator (no server round-trip needed). */
let messageSeq = 0;
const nextId = (): string => `msg-${++messageSeq}-${Date.now()}`;

/**
 * Short, customer-safe failure texts. `ApiError` already carries the
 * server's friendly message; only the raw network failure (status 0)
 * gets its own wording — no stack traces or API details, ever. The two
 * fallbacks are translated texts supplied by the caller.
 */
const friendlyError = (
  error: unknown,
  serverUnreachable: string,
  genericFailure: string,
): string => {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return serverUnreachable;
    }
    return error.message;
  }
  return genericFailure;
};

/**
 * Floating AI grocery assistant for the whole site.
 *
 * Mounted once in `app/layout.tsx` (inside the auth + cart providers, so
 * product cards can add to the shared cart) and hidden on the login and
 * registration pages. All model calls go through the Express endpoint —
 * the Gemini key stays on the server.
 */
export default function AIAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isPending } = useAuth();
  const reduceMotion = useReducedMotion();
  const t = useTranslations("ai");

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { ...WELCOME_MESSAGE, content: t("welcome") },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Never show the assistant on the auth pages.
  const hiddenOnAuthPage = pathname === "/login" || pathname === "/register";

  // Keep the newest message (and the typing indicator) in view.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, isOpen]);

  /** Conversation turns sent as context (welcome + failed rows excluded). */
  const buildHistory = (list: ChatMessage[]): AiChatHistoryEntry[] =>
    list
      .filter((message) => message.id !== WELCOME_MESSAGE.id && !message.failed)
      .map((message) => ({
        role: message.role,
        content: message.content,
      }));

  /**
   * Suggestion prompts the customer has already sent — derived from the
   * conversation, so the matching chip hides while every other quick
   * question keeps showing after each answer.
   */
  const usedPrompts = new Set(
    messages
      .filter((message) => message.role === "user")
      .map((message) => message.content),
  );
  const unusedSuggestions = SUGGESTIONS.filter(
    ({ prompt }) => !usedPrompts.has(prompt),
  );

  /** Delivers one message and appends the assistant's reply (or a retry row). */
  const deliver = async (
    text: string,
    history: AiChatHistoryEntry[],
  ): Promise<void> => {
    setLoading(true);

    try {
      const data = await askAiChat(text, history);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: "assistant",
          content: data.reply,
          ...(data.recommendations.length > 0
            ? { recommendations: data.recommendations }
            : {}),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: "assistant",
          content: friendlyError(
            error,
            t("errors.serverUnreachable"),
            t("errors.generic"),
          ),
          failed: true,
          retryText: text,
          retryHistory: history,
          ...(error instanceof ApiError && error.status === 401
            ? { signInHref: loginUrlFor(pathname) }
            : {}),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  /** Sends a new customer message (from the input or a suggestion chip). */
  const send = (rawText: string): void => {
    const text = rawText.trim();
    if (!text || loading) return;

    // Signed-out visitors get the app's standard sign-in flow instead
    // of a silent no-op (same pattern as the shop's Add to Cart).
    if (!user) {
      if (isPending) return;
      toast.add({
        type: "info",
        title: t("signIn.required"),
        description: t("signIn.toChat"),
      });
      router.push(loginUrlFor(pathname));
      return;
    }

    // Snapshot the context before the optimistic user row lands.
    const history = buildHistory(messages);

    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", content: text },
    ]);
    setInput("");
    void deliver(text, history);
  };

  /** Re-sends a failed turn with its original context. */
  const retry = (text: string, history: AiChatHistoryEntry[]): void => {
    if (loading) return;
    setMessages((prev) => prev.filter((message) => !message.failed));
    void deliver(text, history);
  };

  if (hiddenOnAuthPage) return null;

  return (
    <>
      {/* Floating trigger — hidden while the window is open. */}
      <AnimatePresence>
        {!isOpen ? (
          <motion.div
            key="ai-fab"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6"
          >
            <Button
              onClick={() => setIsOpen(true)}
              aria-label={t("assistant.openLabel")}
              className="size-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90"
            >
              <Sparkles aria-hidden="true" className="size-6" />
            </Button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Chat window — full width on phones, anchored card on desktop. */}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="ai-window"
            role="dialog"
            aria-label={t("assistant.title")}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.97 }
            }
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.97 }
            }
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed bottom-4 left-4 right-4 z-50 flex h-[min(36rem,calc(100dvh-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 sm:w-[23rem]"
          >
            {/* Header: icon, title, online status, close. */}
            <div className="flex shrink-0 items-center gap-3 border-b border-border bg-primary px-4 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
                <Bot aria-hidden="true" className="size-5 text-primary-foreground" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-primary-foreground">
                  {t("assistant.title")}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-primary-foreground/85">
                  <span
                    aria-hidden="true"
                    className="size-1.5 animate-pulse rounded-full bg-emerald-400"
                  />
                  {t("assistant.status")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("assistant.closeLabel")}
                onClick={() => setIsOpen(false)}
                className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            </div>

            {/* Conversation: welcome, turns, product cards, retries. */}
            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              <div className="flex flex-col gap-3">
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="flex flex-col gap-2"
                  >
                    {message.role === "user" ? (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm leading-relaxed text-primary-foreground">
                          {message.content}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start gap-2">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted">
                            <Bot aria-hidden="true" className="size-4 text-primary" />
                          </span>
                          <div
                            className={cn(
                              "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm px-3.5 py-2 text-sm leading-relaxed",
                              message.failed
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-foreground",
                            )}
                          >
                            {message.content}
                          </div>
                        </div>

                        {/* DB-verified product cards for this answer. */}
                        {message.recommendations &&
                        message.recommendations.length > 0 ? (
                          <div className="flex flex-col gap-2 pl-9">
                            {message.recommendations.map((product) => (
                              <AiProductCard
                                key={product._id}
                                product={product}
                              />
                            ))}
                          </div>
                        ) : null}

                        {/* Failed turn → retry (or sign in on 401). */}
                        {message.failed ? (
                          <div className="flex items-center gap-2 pl-9">
                            <Button
                              onClick={() =>
                                message.retryText !== undefined &&
                                retry(
                                  message.retryText,
                                  message.retryHistory ?? [],
                                )
                              }
                              variant="outline"
                              size="sm"
                              className="gap-1.5"
                            >
                              <RotateCcw aria-hidden="true" className="size-3.5" />
                              {t("chat.retry")}
                            </Button>
                            {message.signInHref ? (
                              <Button
                                render={<Link href={message.signInHref} />}
                                variant="ghost"
                                size="sm"
                              >
                                {t("signIn.button")}
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </>
                    )}
                  </motion.div>
                ))}

                {/* Animated typing indicator while Gemini answers. */}
                {loading ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-start gap-2"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted">
                      <Bot aria-hidden="true" className="size-4 text-primary" />
                    </span>
                    <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-muted px-3.5 py-3">
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          className="size-1.5 rounded-full bg-muted-foreground"
                          animate={
                            reduceMotion
                              ? { opacity: 0.6 }
                              : { opacity: [0.3, 1, 0.3] }
                          }
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                            delay: dot * 0.15,
                            ease: "easeInOut",
                          }}
                        />
                      ))}
                    </div>
                  </motion.div>
                ) : null}

                {/* Quick questions — every prompt that has not been
                    sent yet keeps showing after each answer. */}
                {!loading && unusedSuggestions.length > 0 ? (
                  <div className="flex flex-col gap-2 pl-9">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("chat.quickQuestions")}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {unusedSuggestions.map(({ label, icon: Icon, prompt }) => (
                        <Button
                          key={label}
                          onClick={() => send(prompt)}
                          variant="outline"
                          size="sm"
                          className="h-auto justify-start gap-2 rounded-xl px-2.5 py-2 text-left whitespace-normal"
                        >
                          <Icon
                            aria-hidden="true"
                            className="size-4 shrink-0 text-primary"
                          />
                          <span className="text-xs font-medium leading-snug">
                            {t(`suggestions.${label}`)}
                          </span>
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Composer: Enter or the send button; sign-in CTA for guests. */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
              className="shrink-0 border-t border-border bg-background px-3 py-3"
            >
              {user || isPending ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        !event.nativeEvent.isComposing
                      ) {
                        event.preventDefault();
                        send(input);
                      }
                    }}
                    placeholder={t("chat.inputPlaceholder")}
                    disabled={loading || isPending}
                    maxLength={1000}
                    aria-label={t("chat.inputLabel")}
                    className="h-10 rounded-xl"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={loading || !input.trim()}
                    aria-label={t("chat.sendLabel")}
                    className="size-10 shrink-0 rounded-xl"
                  >
                    <Send aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  render={<Link href={loginUrlFor(pathname)} />}
                  className="w-full rounded-xl"
                >
                  {t("signIn.chatButton")}
                </Button>
              )}
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
