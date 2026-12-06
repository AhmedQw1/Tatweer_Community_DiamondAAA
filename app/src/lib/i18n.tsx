"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "ar";

const dict = {
  en: {
    title: "Al Dhafra",
    tagline: "From visitors to opportunity",
    map: "Map",
    scan: "Scan QR",
    login: "Log in / Sign up",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signUp: "Create account",
    role: "I am a",
    visitor: "Visitor",
    vendor: "Vendor",
    host: "Youth Host",
    scanHint: "Point the camera at a vendor's QR code",
    back: "Back",
  },
  ar: {
    title: "الظفرة",
    tagline: "من زائرين إلى فرص",
    map: "الخريطة",
    scan: "مسح الرمز",
    login: "تسجيل الدخول / إنشاء حساب",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    signIn: "دخول",
    signUp: "إنشاء حساب",
    role: "أنا",
    visitor: "زائر",
    vendor: "بائع",
    host: "مضيف شاب",
    scanHint: "وجّه الكاميرا نحو رمز QR الخاص بالبائع",
    back: "رجوع",
  },
} as const;

type Key = keyof (typeof dict)["en"];
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: "en",
  setLang: () => {},
  t: (k) => k,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem("lang");
    // Read after mount to avoid a server/client hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "ar" || saved === "en") setLang(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("lang", lang);
  }, [lang]);

  return (
    <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k] }}>{children}</Ctx.Provider>
  );
}

export const useLang = () => useContext(Ctx);
