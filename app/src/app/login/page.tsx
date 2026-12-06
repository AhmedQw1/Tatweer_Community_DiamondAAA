"use client";
import { useState } from "react";
import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";

export default function Login() {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("visitor");
  const [msg, setMsg] = useState("");

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMsg(error ? error.message : "OK");
  }

  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { role } } });
    setMsg(error ? error.message : "OK");
  }

  const input = "w-full rounded-lg border border-zinc-300 bg-white p-3";
  return (
    <>
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-3 p-6">
        <input className={input} placeholder={t("email")} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" placeholder={t("password")} value={password} onChange={(e) => setPassword(e.target.value)} />
        <label className="text-sm">{t("role")}</label>
        <select className={input} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="visitor">{t("visitor")}</option>
          <option value="vendor">{t("vendor")}</option>
          <option value="host">{t("host")}</option>
        </select>
        <button onClick={signIn} className="rounded-lg bg-[#3f6e4f] p-3 text-white">{t("signIn")}</button>
        <button onClick={signUp} className="rounded-lg bg-[#c6963f] p-3 text-white">{t("signUp")}</button>
        {msg && <p className="text-sm">{msg}</p>}
      </main>
    </>
  );
}
