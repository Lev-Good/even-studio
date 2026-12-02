import { useState } from "react";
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

export default function Account() {
  const { user, signIn, updateProfile, signOut, orders } = useStore();
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });

  const login = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError("צריך שם ואימייל כדי לפתוח אזור אישי");
      return;
    }
    signIn(form);
    setProfile(form);
    setError("");
  };

  const saveProfile = (event: FormEvent) => {
    event.preventDefault();
    updateProfile(profile);
    setEditing(false);
  };

  if (!user) {
    return (
      <div className="page wrap">
        <div className="auth">
          <div className="auth__intro">
            <p className="eyebrow">אזור אישי</p>
            <h1 className="display page-title">מקום משלכם</h1>
            <p className="muted auth__text">
              כאן מרוכזות ההזמנות והפרטים שלכם. אין סיסמה ואין שרת — כל מה שנשמר
              נמצא בדפדפן הזה בלבד.
            </p>
            <ul className="auth__list">
              <li>היסטוריית הזמנות מלאה</li>
              <li>פרטי משלוח שמורים לפעם הבאה</li>
              <li>שמירת הפריטים בסל</li>
            </ul>
          </div>

          <form className="auth__form" onSubmit={login}>
            <p className="h3">כניסה / הרשמה</p>
            <label className="field">
              <span>שם מלא</span>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="נועה כהן"
                required
              />
            </label>
            <label className="field">
              <span>אימייל</span>
              <input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="field">
              <span>טלפון (רשות)</span>
              <input
                value={form.phone}
                onChange={(event) =>
                  setForm((current) => ({ ...current, phone: event.target.value }))
                }
                placeholder="050-0000000"
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn btn--full">
              כניסה לאזור האישי
            </button>
            <p className="fineprint">
              הפרטים נשמרים מקומית בדפדפן. ניקוי נתוני האתר ימחק אותם.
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
          <h1 className="display page-title">שלום, {user.name.split(" ")[0]}</h1>
        </div>
        <p className="page-head__lede">
          {orders.length > 0
            ? `${orders.length} הזמנות שמורות באזור הזה.`
            : "עוד לא ביצעתם הזמנה — הסדרה הנוכחית מחכה."}
        </p>
      </header>

      <div className="wrap account-grid">
        <aside className="account-card">
          <div className="account-card__avatar">{initials(user.name) || "א"}</div>

          {editing ? (
            <form className="account-card__form" onSubmit={saveProfile}>
              <label className="field">
                <span>שם</span>
                <input
                  value={profile.name}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                />
              </label>
              <label className="field">
                <span>אימייל</span>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, email: event.target.value }))
                  }
                  required
                />
              </label>
              <label className="field">
                <span>טלפון</span>
                <input
                  value={profile.phone}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, phone: event.target.value }))
                  }
                />
              </label>
              <div className="account-card__actions">
                <button type="submit" className="btn btn--small">
                  שמירה
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={() => setEditing(false)}
                >
                  ביטול
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="account-card__name">{user.name}</p>
              <p className="muted small">{user.email}</p>
              <p className="muted small">{user.phone || "ללא טלפון"}</p>
              <p className="account-card__joined">
                חברים מאז {formatDate(user.joinedAt)}
              </p>
              <div className="account-card__actions">
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setProfile({
                      name: user.name,
                      email: user.email,
                      phone: user.phone,
                    });
                    setEditing(true);
                  }}
                >
                  עריכת פרטים
                </button>
                <button type="button" className="link" onClick={signOut}>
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
                        <p className="muted small">{formatDate(order.createdAt)}</p>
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
                      <span className="muted small">{order.customer.address}</span>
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
