"use client";
import { useLang } from "@/lib/i18n";

export default function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <button
      onClick={() => setLang(lang === "en" ? "ar" : "en")}
      className="rounded-full border border-white/60 px-3 py-1 text-sm text-white"
    >
      {lang === "en" ? "العربية" : "English"}
    </button>
  );
}
