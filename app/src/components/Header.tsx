"use client";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import LangToggle from "./LangToggle";

export default function Header() {
  const { t } = useLang();
  return (
    <header className="flex items-center justify-between bg-[#3f6e4f] px-4 py-3 text-white">
      <Link href="/" className="text-lg font-bold">
        {t("title")}
      </Link>
      <LangToggle />
    </header>
  );
}
