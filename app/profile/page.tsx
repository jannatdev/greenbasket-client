"use client";

import { useTranslations } from "next-intl";

import { PagePlaceholder } from "@/components/shared/page-placeholder";

export default function ProfilePage() {
  const t = useTranslations("profile");

  return (
    <PagePlaceholder
      title={t("page.title")}
      description={t("page.description")}
    />
  );
}
