"use client";

import { useRouter } from "next/navigation";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";

import { defaultLocale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";

interface GlobalErrorProps {
  error: unknown;
  /** Re-renders the app from the root layout (Next 16 `retry`). */
  retry: () => void;
}

/**
 * Last-resort error UI for failures inside the root layout itself — it
 * replaces the layout, so it renders its own `<html>/<body>` and cannot
 * rely on `globals.css`. Theme colors are applied inline using the
 * AGENT.md palette (primary #176B45, background #FFF8EB).
 */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  // This boundary replaces the root layout, so the app's
  // NextIntlClientProvider (contexts/language-context.tsx) is not mounted
  // here. Mount a local provider with the default-locale messages so
  // `useTranslations` works inside the boundary.
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          padding: "1.5rem",
          textAlign: "center",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          backgroundColor: "#FFF8EB",
          color: "#252B25",
        }}
      >
        <NextIntlClientProvider
          locale={defaultLocale}
          messages={messages[defaultLocale]}
        >
          <GlobalErrorContent error={error} retry={retry} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

function GlobalErrorContent({ error, retry }: GlobalErrorProps) {
  const router = useRouter();
  const t = useTranslations("errors");

  const message =
    error instanceof Error && error.message
      ? error.message
      : t("global.fallback");

  return (
    <>
      {/* React hoists <title> into <head> automatically. */}
      <title>{t("global.documentTitle")}</title>
      <span
        aria-hidden="true"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "3.5rem",
          height: "3.5rem",
          borderRadius: "1rem",
          backgroundColor: "#176B45",
          color: "#FFFFFF",
        }}
      >
        <TriangleAlert size={28} />
      </span>
      <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800 }}>
        {t("title")}
      </h1>
      <p
        style={{
          margin: 0,
          maxWidth: "30rem",
          fontSize: "0.95rem",
          lineHeight: 1.6,
          opacity: 0.75,
        }}
      >
        {t("global.description")}
      </p>
      <p
        style={{
          margin: 0,
          maxWidth: "30rem",
          fontFamily: "ui-monospace, SFMono-Regular, monospace",
          fontSize: "0.8rem",
          opacity: 0.6,
          overflowWrap: "anywhere",
        }}
      >
        {message}
      </p>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          justifyContent: "center",
        }}
      >
        <button
          type="button"
          onClick={() => retry()}
          style={{
            padding: "0.625rem 1.25rem",
            borderRadius: "0.5rem",
            border: "none",
            backgroundColor: "#176B45",
            color: "#FFFFFF",
            fontSize: "0.95rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {t("tryAgain")}
        </button>
        {/* Client-side jump home: `router` is provided above this
            boundary, and re-rendering the root layout may recover from a
            transient failure without a full reload. */}
        <button
          type="button"
          onClick={() => router.push("/")}
          style={{
            padding: "0.625rem 1.25rem",
            borderRadius: "0.5rem",
            border: "1px solid #252B25",
            backgroundColor: "transparent",
            color: "#252B25",
            fontSize: "0.95rem",
            fontWeight: 600,
            cursor: "pointer",
            textDecoration: "none",
          }}
        >
          {t("goHome")}
        </button>
      </div>
    </>
  );
}
