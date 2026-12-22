import React, { useState } from "react";
import BrandLogo from "../components/BrandLogo";

export default function LoginPage({
  onSignIn,
  loading,
  authError,
  notice,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    await onSignIn(email.trim(), password);
  }

  return (
    <div className="login-shell">
      <div className="card">
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <BrandLogo
            src="/logos/we-league-sports.jpg"
            alt="شعار دوري مدارس WE ودوري الكرة الطائرة"
            fallbackLabel="دوري مدارس WE — كرة القدم والكرة الطائرة"
            className="brand-logo-img sports-hero"
          />
          <h2 style={{ color: "var(--we-purple-dark)", marginTop: 12, fontSize: "1.25rem" }}>
            بوابة تسجيل الدخول — دوري مدارس WE
          </h2>
          <p style={{ color: "var(--we-muted)", fontSize: "0.86rem" }}>
            الدخول المباشر للنظام أو عبر الروابط اليدوية المرسلة للمنظمين والمشرفين
          </p>
        </div>

        {notice && <div className="alert-box alert-success">{notice}</div>}
        {authError && <div className="alert-box alert-error">{authError}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="loginEmail">البريد الإلكتروني للحساب</label>
            <input
              id="loginEmail"
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="loginPassword">كلمة المرور</label>
            <input
              id="loginPassword"
              type="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", padding: "11px 16px" }}
            disabled={loading}
          >
            {loading ? "جاري التحقق..." : "دخول إلى النظام"}
          </button>
        </form>

        <p style={{ marginTop: 14, fontSize: "0.8rem", color: "var(--we-muted)", textAlign: "center" }}>
          تعديل بيانات الحسابات والصلاحيات متاح لرئيس العمليات فقط.
        </p>
      </div>
    </div>
  );
}
