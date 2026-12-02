import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useStore } from "../lib/store";

export default function AdminGate({ children }: { children: ReactNode }) {
  const { admin } = useStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!admin.ready) {
    return (
      <div className="page wrap">
        <div className="empty-panel empty-panel--tall">
          <p className="eyebrow">ניהול</p>
          <h1 className="display page-title">בודקים הרשאה…</h1>
          <p className="muted">רגע אחד.</p>
        </div>
      </div>
    );
  }

  if (admin.signedIn) return <>{children}</>;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const message = await admin.signIn(form.email, form.password);
    setBusy(false);
    setError(message ?? "");
    if (!message) setForm({ email: "", password: "" });
  };

  return (
    <div className="page wrap">
      <div className="auth">
        <div className="auth__intro">
          <p className="eyebrow">ניהול החנות</p>
          <h1 className="display page-title">כניסה למנהלים</h1>
          <p className="muted auth__text">
            ניהול המוצרים וההזמנות פתוח רק למי שנכנס עם חשבון הסטודיו. הקטלוג
            עצמו פתוח לכולם — הנה רק הדלת האחורית.
          </p>
          <ul className="auth__list">
            <li>הוספה ועריכה של פריטים</li>
            <li>הסתרה מהחנות בלי למחוק</li>
            <li>צפייה בהזמנות שהתקבלו</li>
          </ul>
        </div>

        <form className="auth__form" onSubmit={submit}>
          <p className="h3">כניסת מנהל</p>
          <label className="field">
            <span>אימייל</span>
            <input
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="studio@even-studio.co.il"
              required
            />
          </label>
          <label className="field">
            <span>סיסמה</span>
            <input
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  password: event.target.value,
                }))
              }
              placeholder="••••••••"
              required
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn--full" disabled={busy}>
            {busy ? "בודקים…" : "כניסה לניהול"}
          </button>
          <p className="fineprint">
            הכניסה מאומתת בשרת מול Supabase, וההרשאה נבדקת שוב בכל שמירה של
            מוצר.
          </p>
        </form>
      </div>
    </div>
  );
}
