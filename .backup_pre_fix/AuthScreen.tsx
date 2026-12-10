"use client";

import { useState } from "react";
import { Eye, EyeOff, Languages, Moon, Sun, Volleyball } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface AuthScreenProps {
  isAr: boolean;
  theme: string;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onAuthenticated: () => void;
  onNotify: (msg: string) => void;
}

export default function AuthScreen({
  isAr,
  theme,
  onToggleLang,
  onToggleTheme,
  onAuthenticated,
  onNotify,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const sb = getSupabase();
    if (!sb) {
      setErrorMsg(isAr ? "بيانات الاتصال بـ Supabase غير مكتملة." : "Supabase not configured.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const cleanName = fullName.trim() || email.split("@")[0];
        const { data, error } = await sb.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: cleanName },
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        // إذا لم يرجع session فهذا يعني أن Confirm email ما زال مفعلاً في Supabase
        if (!data.session) {
          setErrorMsg(
            isAr
              ? "تم إنشاء الحساب، لكن تفعيل البريد الإلكتروني ما زال مفعلاً في Supabase. أوقف Confirm email من إعدادات Authentication أو فعّل حسابك من بريدك."
              : "Account created, please disable Confirm Email in Supabase Auth settings or verify your email."
          );
          return;
        }

        // التأكد من إنشاء صف البروفايل فورًا
        await sb.from("profiles").upsert({
          id: data.session.user.id,
          display_name: cleanName,
        });

        onNotify(isAr ? `أهلاً بك يا ${cleanName}!` : `Welcome, ${cleanName}!`);
        onAuthenticated();
      } else {
        const { data, error } = await sb.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMsg(
            isAr
              ? "بيانات الدخول غير صحيحة أو الحساب غير موجود."
              : error.message
          );
          return;
        }

        if (data.session) {
          onNotify(isAr ? "تم تسجيل الدخول بنجاح" : "Signed in successfully");
          onAuthenticated();
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="jk-auth-wrap">
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "18px" }}>
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onToggleLang}>
          <Languages size={15} /> {isAr ? "English" : "العربية"}
        </button>
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onToggleTheme}>
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>

      <div style={{ textAlign: "center", marginBottom: "22px" }}>
        <div className="jk-auth-logo">
          <Volleyball size={34} />
        </div>
        <h1 style={{ margin: "0 0 6px", fontSize: "26px", fontWeight: 900 }}>
          JOKR <span style={{ color: "var(--accent-bright)" }}>KORA</span>
        </h1>
        <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
          {isAr
            ? "منصة تنظيم مباريات الأصدقاء وإدارة الفرق"
            : "Private Football Match & Squad Manager"}
        </p>
      </div>

      <div className="jk-card">
        <div className="jk-tabs">
          <button
            type="button"
            className={`jk-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setErrorMsg("");
            }}
          >
            {isAr ? "تسجيل الدخول" : "Sign In"}
          </button>
          <button
            type="button"
            className={`jk-tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => {
              setMode("signup");
              setErrorMsg("");
            }}
          >
            {isAr ? "حساب جديد" : "Create Account"}
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <div className="jk-field">
              <label className="jk-label">{isAr ? "الاسم بالكامل" : "Full Name"}</label>
              <input
                className="jk-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={isAr ? "مثال: إبراهيم صبحي" : "e.g. Ibrahim Sobhy"}
                required
              />
            </div>
          )}

          <div className="jk-field">
            <label className="jk-label">{isAr ? "البريد الإلكتروني" : "Email Address"}</label>
            <input
              className="jk-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          <div className="jk-field">
            <label className="jk-label">{isAr ? "كلمة المرور" : "Password"}</label>
            <div style={{ position: "relative" }}>
              <input
                className="jk-input"
                type={showPass ? "text" : "password"}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: "absolute",
                  top: "50%",
                  transform: "translateY(-50%)",
                  [isAr ? "left" : "right"]: "12px",
                  background: "none",
                  border: "none",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                }}
              >
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                background: "rgba(239,68,68,0.14)",
                border: "1px solid rgba(239,68,68,0.35)",
                color: "var(--danger)",
                padding: "10px 12px",
                borderRadius: "10px",
                fontSize: "12px",
                marginBottom: "12px",
                lineHeight: 1.5,
              }}
            >
              {errorMsg}
            </div>
          )}

          <button type="submit" className="jk-btn jk-btn-primary jk-btn-full" disabled={loading}>
            {loading
              ? isAr
                ? "جاري التنفيذ..."
                : "Please wait..."
              : mode === "login"
              ? isAr
                ? "دخول إلى حسابي"
                : "Sign In"
              : isAr
              ? "إنشاء الحساب والدخول"
              : "Register & Enter"}
          </button>
        </form>
      </div>

      <div className="jk-founder-card" style={{ marginTop: "10px" }}>
        <img src="/founder-ibrahim.jpg" alt="Ibrahim Sobhy" className="jk-founder-avatar" />
        <div>
          <div style={{ fontSize: "13px", fontWeight: 800 }}>Ibrahim Sobhy · إبراهيم صبحي</div>
          <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
            {isAr ? "مؤسس ومالك منصة JOKR KORA © 2026" : "Founder & Owner of JOKR KORA © 2026"}
          </div>
        </div>
      </div>
    </div>
  );
}
