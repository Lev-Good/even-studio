import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { formatDate, formatPrice } from "../lib/format";
import { Reveal } from "../lib/scroll";
import { useStore } from "../lib/store";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

const EMPTY_FORM = { name: "", email: "", password: "" };

export default function Account() {
  const { account } = useStore();
  const { profile, orders, signedIn, ready } = account;

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    name: profile?.name ?? "",
    phone: profile?.phone ?? "",
  });
  const [editError, setEditError] = useState("");

  useEffect(() => {
    if (!profile) return;
    setDraft({ name: profile.name, phone: profile.phone });
  }, [profile]);

  const patch = (next: Partial<typeof EMPTY_FORM>) =>
    setForm((current) => ({ ...current, ...next }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (mode === "signup" && !form.name.trim()) {
      setError("צריך שם כדי לפתוח חשבון");
      return;
    }
    if (form.password.length < 6) {
      setError("הסיסמה צריכה להיות באורך 6 תווים לפחות");
      return;
    }

    setBusy(true);
    const message =
      mode === "signup"
        ? await account.signUp(form)
        : await account.signIn({
            email: form.email,
            password: form.password,
          });
    setBusy(false);

    if (message) {
      setError(message);
      return;
    }

    setForm(EMPTY_FORM);
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    const message = await account.updateProfile({
      name: draft.name.trim(),
      phone: draft.phone.trim(),
    });
    setEditError(message ?? "");
    if (!message) setEditing(false);
  };

  if (!ready) {
    return (
      <div className="page wrap">
        <div className="empty-panel">
          <p className="eyebrow">אזור אישי</p>
          <h1 className="display page-title">טוען את החשבון…</h1>
          <p className="muted">רגע אחד.</p>
        </div>
      </div>
    );
  }

  if (!signedIn || !profile) {
    return (
      <div className="page wrap">
        <div className="auth">
          <div className="auth__intro">
            <p className="eyebrow">אזור אישי</p>
            <h1 className="display page-title">מקום משלכם</h1>
            <p className="muted auth__text">
              חשבון אחד לכל המכשירים. הסל וההזמנות עוברים איתכם לטלפון, למחשב
              ולטאבלט — ונשארים גם אם תנקו את הדפדפן.
            </p>
            <ul className="auth__list">
              <li>הסל נשמר בחשבון ומחכה בכל מכשיר</li>
              <li>היסטוריית הזמנות מלאה</li>
              <li>פרטי משלוח שמורים לפעם הבאה</li>
            </ul>
          </div>

          <form className="auth__form" onSubmit={submit}>
            <div className="auth-tabs" role="tablist" aria-label="כניסה או הרשמה">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                className={`auth-tab${mode === "signin" ? " is-active" : ""}`}
                onClick={() => {
                  setMode("signin");
                  setError("");
                }}
              >
                יש לי חשבון
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={`auth-tab${mode === "signup" ? " is-active" : ""}`}
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
              >
                חשבון חדש
              </button>
            </div>

            {mode === "signup" && (
              <label className="field">
                <span>שם מלא</span>
                <input
                  value={form.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  placeholder="נועה כהן"
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label className="field">
              <span>אימייל</span>
              <input
                type="email"
                value={form.email}
                onChange={(event) => patch({ email: event.target.value })}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label className="field">
              <span>סיסמה</span>
              <input
                type="password"
                value={form.password}
                onChange={(event) => patch({ password: event.target.value })}
                placeholder="••••••••"
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                minLength={6}
                required
              />
            </label>

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="btn btn--full" disabled={busy}>
              {busy
                ? "בודקים…"
                : mode === "signup"
                  ? "פתיחת חשבון"
                  : "כניסה לאזור האישי"}
            </button>
            <p className="fineprint">
              החשבון מאומת מול Supabase. אם נדרש אישור אימייל, נשלח אליכם קישור
              ללחיצה.
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="wrap page-head">
        <div>
          <p className="eyebrow">אזור אישי</p>
          <h1 className="display page-title">שלום, {profile.name.split(" ")[0]}</h1>
        </div>
        <p className="page-head__lede">
          {orders.length > 0
            ? `${orders.length} הזמנות שמורות בחשבון.`
            : "עוד לא ביצעתם הזמנה — הסדרה הנוכחית מחכה."}
        </p>
      </header>

      <div className="wrap account-grid">
        <aside className="account-card">
          <div className="account-card__avatar">
            {initials(profile.name) || "א"}
          </div>

          {editing ? (
            <form className="account-card__form" onSubmit={saveProfile}>
              <label className="field">
                <span>שם</span>
                <input
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label className="field">
                <span>טלפון</span>
                <input
                  value={draft.phone}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      phone: event.target.value,
                    }))
                  }
                />
              </label>
              <p className="muted small">{profile.email}</p>
              {editError && <p className="form-error">{editError}</p>}
              <div className="account-card__actions">
                <button type="submit" className="btn btn--small">
                  שמירה
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setDraft({ name: profile.name, phone: profile.phone });
                    setEditError("");
                    setEditing(false);
                  }}
                >
                  ביטול
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="account-card__name">{profile.name}</p>
              <p className="muted small">{profile.email}</p>
              <p className="muted small">{profile.phone || "ללא טלפון"}</p>
              <p className="account-card__joined">
                חברים מאז {formatDate(profile.joinedAt)}
              </p>
              <div className="account-card__actions">
                <button
                  type="button"
                  className="link"
                  onClick={() => setEditing(true)}
                >
                  עריכת פרטים
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={() => void account.signOut()}
                >
                  התנתקות
                </button>
              </div>
            </>
          )}

          <div className="account-card__admin">
            <Link to="/admin" className="link">
              מעבר לניהול החנות ←
            </Link>
          </div>
        </aside>

        <section className="orders">
          <div className="orders__head">
            <h2 className="h3">ההזמנות שלי</h2>
            <span className="muted small">{orders.length} סה״כ</span>
          </div>

          {orders.length === 0 ? (
            <div className="empty-panel">
              <p className="muted">אין הזמנות עדיין.</p>
              <Link className="btn btn--ghost" to="/store">
                להתחיל מהחנות
              </Link>
            </div>
          ) : (
            <div className="order-list">
              {orders.map((order, index) => (
                <Reveal key={order.id} delay={index * 60}>
                  <article className="order">
                    <div className="order__head">
                      <div>
                        <p className="order__id">{order.id}</p>
                        <p className="muted small">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <span className="status">{order.status}</span>
                    </div>
                    <div className="order__items">
                      {order.items.map((item) => (
                        <div key={item.productId} className="order__item">
                          <img src={item.image} alt={item.name} />
                          <div>
                            <p>{item.name}</p>
                            <p className="muted small">
                              {item.qty} × {formatPrice(item.price)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="order__foot">
                      <span className="muted small">
                        {order.customer.address}
                      </span>
                      <strong>{formatPrice(order.total)}</strong>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
