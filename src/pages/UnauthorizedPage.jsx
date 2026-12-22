import React from "react";

export default function UnauthorizedPage({ homePath, onGoHome }) {
  return (
    <div className="card" style={{ maxWidth: 520, margin: "28px auto", textAlign: "center" }}>
      <h2 style={{ color: "var(--we-danger)", marginBottom: 8 }}>غير مصرح بالدخول لهذه الصفحة</h2>
      <p style={{ color: "var(--we-muted)", marginBottom: 16 }}>
        حسابك لا يمتلك صلاحية فتح هذا المسار. يمكنك العودة إلى واجهتك المخصصة.
      </p>
      <button type="button" className="btn btn-primary" onClick={onGoHome}>
        الذهاب إلى صفحتي ({homePath})
      </button>
    </div>
  );
}