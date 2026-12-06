"use client";
import Link from "next/link";
import Header from "@/components/Header";
import { useLang } from "@/lib/i18n";

export default function Home() {
  const { t } = useLang();
  const links = [
    { href: "/map", label: t("map") },
    { href: "/scan", label: t("scan") },
    { href: "/login", label: t("login") },
  ];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-md p-6">
        <h1 className="mb-6 text-2xl font-bold text-[#3f6e4f]">{t("tagline")}</h1>
        <div className="flex flex-col gap-3">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-xl bg-[#c6963f] px-4 py-4 text-center font-semibold text-white shadow"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
