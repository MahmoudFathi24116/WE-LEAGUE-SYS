import React from "react";

export default function TopHeader({ account, onSignOut }) {
  return (
    <header className="topbar no-print">
      <div className="brand-title">
        <h1>منصة إدارة عمليات دوري مدارس WE</h1>
        <p>المجموعة (5) — ملعب الغربية</p>
      </div>

      <div className="topbar-controls">
        <span className="status-pill">● متصل الآن</span>
        {account && (
          <>
            <span className="status-pill">
              {account.full_name} ({account.role})
            </span>
            <button type="button" className="btn btn-ghost" onClick={onSignOut}>
              تسجيل الخروج
            </button>
          </>
        )}
      </div>
    </header>
  );
}
