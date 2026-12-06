"use client";
import { useEffect, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import Header from "@/components/Header";
import { useLang } from "@/lib/i18n";

export default function Scan() {
  const { t } = useLang();
  const [result, setResult] = useState("");

  useEffect(() => {
    const scanner = new Html5Qrcode("reader");
    let started = false;
    scanner
      .start({ facingMode: "environment" }, { fps: 10, qrbox: 250 }, (text) => setResult(text), () => {})
      .then(() => (started = true))
      .catch(() => {});
    return () => {
      if (started) scanner.stop().catch(() => {});
    };
  }, []);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-md p-6">
        <p className="mb-3">{t("scanHint")}</p>
        <div id="reader" />
        {/* TODO: verify the signed token server-side and award points */}
        {result && <p className="mt-4 break-all rounded bg-white p-3 text-sm">{result}</p>}
      </main>
    </>
  );
}
