import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../lib/format";
import { Reveal } from "../lib/scroll";
import { useStore } from "../lib/store";
import type { Customer, Order } from "../lib/store";

const FREE_SHIPPING = 250;
const SHIPPING_FEE = 29;

export default function Cart() {
  const {
    cart,
    products,
    subtotal,
    setQty,
    removeFromCart,
    placeOrder,
    account,
    notify,
  } = useStore();

  const [stage, setStage] = useState<"cart" | "checkout">("cart");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Customer>({
    name: account.profile?.name ?? "",
    email: account.profile?.email ?? "",
    phone: account.profile?.phone ?? "",
    address: "",
  });

  useEffect(() => {
    const profile = account.profile;
    if (!profile) return;
    setForm((current) => ({
      ...current,
      name: current.name || profile.name,
      email: current.email || profile.email,
      phone: current.phone || profile.phone,
    }));
  }, [account.profile]);

  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    return product ? [{ ...line, product }] : [];
  });

  const shipping = subtotal >= FREE_SHIPPING || subtotal === 0 ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const remaining = Math.max(0, FREE_SHIPPING - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING) * 100);

  const patch = (next: Partial<Customer>) =>
    setForm((current) => ({ ...current, ...next }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await placeOrder(form);
    setBusy(false);

    if (result.order) {
      setOrder(result.order);
      notify("ההזמנה נקלטה, תודה");
      return;
    }

    setError(result.error ?? "לא הצלחנו לקלוט את ההזמנה.");
  };

  if (order) {
    return (
      <div className="page wrap">
        <div className="success">
          <span className="success__mark" aria-hidden="true">
            ✓
          </span>
          <p className="eyebrow">תודה</p>
          <h1 className="display page-title">ההזמנה בדרך</h1>
          <p className="muted success__text">
            קיבלנו את ההזמנה {order.id}. נשלח אישור לכתובת {order.customer.email},
            ונארז אותה בימים הקרובים.
          </p>
          <dl className="success__facts">
            <div>
              <dt>מספר הזמנה</dt>
              <dd>{order.id}</dd>
            </div>
            <div>
              <dt>סה״כ</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
            <div>
              <dt>פריטים</dt>
              <dd>{order.items.reduce((sum, item) => sum + item.qty, 0)}</dd>
            </div>
          </dl>
          <div className="success__actions">
            <Link className="btn" to="/account">
              לאזור האישי
            </Link>
            <Link className="link" to="/store">
              להמשיך לחנות
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="page wrap">
        <div className="empty-panel empty-panel--tall">
          <p className="eyebrow">סל הקניות</p>
          <h1 className="display page-title">הסל ריק</h1>
          <p className="muted">עוד אין כאן כלום. הסדרה הנוכחית מחכה בחנות.</p>
          <Link className="btn" to="/store">
            לחנות
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="wrap page-head">
        <div>
          <p className="eyebrow">{stage === "cart" ? "סל הקניות" : "תשלום"}</p>
          <h1 className="display page-title">
            {stage === "cart" ? "הסל שלכם" : "פרטי משלוח"}
          </h1>
        </div>
        <p className="page-head__lede">
          {stage === "cart"
            ? `${lines.length} סוגי פריטים בסל.`
            : "אין צורך בכרטיס אשראי — זו הזמנת דמו מקומית."}
        </p>
      </header>

      <div className="wrap cart-grid">
        <div className="cart-lines">
          {stage === "cart" ? (
            <>
              {lines.map((line, index) => (
                <Reveal key={line.productId} delay={index * 60}>
                  <div className="cart-line">
                    <Link to={`/product/${line.product.id}`} className="cart-line__media">
                      <img src={line.product.image} alt={line.product.name} />
                    </Link>
                    <div className="cart-line__info">
                      <div className="cart-line__top">
                        <div>
                          <h3>
                            <Link to={`/product/${line.product.id}`}>
                              {line.product.name}
                            </Link>
                          </h3>
                          <p className="muted small">
                            {line.product.category} · {line.product.material}
                          </p>
                        </div>
                        <span className="price">
                          {formatPrice(line.product.price * line.qty)}
                        </span>
                      </div>
                      <div className="cart-line__bottom">
                        <div className="stepper stepper--small">
                          <button
                            type="button"
                            onClick={() => setQty(line.productId, line.qty - 1)}
                            aria-label="הפחתת כמות"
                          >
                            −
                          </button>
                          <span>{line.qty}</span>
                          <button
                            type="button"
                            disabled={line.qty >= line.product.stock}
                            onClick={() => setQty(line.productId, line.qty + 1)}
                            aria-label="הוספת כמות"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="cart-line__remove"
                          onClick={() => removeFromCart(line.productId)}
                        >
                          הסרה
                        </button>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
              <Link to="/store" className="link cart-lines__back">
                ← המשך בקניות
              </Link>
            </>
          ) : (
            <Reveal>
              <form className="checkout-form" onSubmit={submit} id="checkout-form">
                <div className="field-grid">
                  <label className="field">
                    <span>שם מלא</span>
                    <input
                      required
                      value={form.name}
                      onChange={(event) => patch({ name: event.target.value })}
                      placeholder="נועה כהן"
                    />
                  </label>
                  <label className="field">
                    <span>טלפון</span>
                    <input
                      required
                      value={form.phone}
                      onChange={(event) => patch({ phone: event.target.value })}
                      placeholder="050-0000000"
                    />
                  </label>
                </div>
                <label className="field">
                  <span>אימייל</span>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) => patch({ email: event.target.value })}
                    placeholder="you@example.com"
                  />
                </label>
                <label className="field">
                  <span>כתובת למשלוח</span>
                  <input
                    required
                    value={form.address}
                    onChange={(event) => patch({ address: event.target.value })}
                    placeholder="רחוב, מספר, עיר"
                  />
                </label>
                <label className="field">
                  <span>הערה להזמנה (רשות)</span>
                  <textarea rows={3} placeholder="איסוף עצמי, הוראות לשליח…" />
                </label>
                {error && <p className="form-error">{error}</p>}
                <p className="checkout-form__note">
                  ההזמנה נשלחת לסטודיו. מחוברים — היא תופיע באזור האישי בכל
                  מכשיר; אחרת היא נשמרת בדפדפן הזה. אין סליקה אמיתית.
                </p>
                <button type="button" className="link" onClick={() => setStage("cart")}>
                  חזרה לסל
                </button>
              </form>
            </Reveal>
          )}
        </div>

        <aside className="cart-summary">
          <h2 className="h3">סיכום</h2>

          {remaining > 0 ? (
            <div className="ship-meter">
              <p className="small muted">
                עוד {formatPrice(remaining)} למשלוח חינם
              </p>
              <div className="ship-meter__bar">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <p className="ship-meter ship-meter--done small">משלוח חינם ✓</p>
          )}

          <dl className="summary-rows">
            <div>
              <dt>סה״כ פריטים</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div>
              <dt>משלוח</dt>
              <dd>{shipping === 0 ? "חינם" : formatPrice(shipping)}</dd>
            </div>
          </dl>
          <div className="summary-total">
            <span>לתשלום</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          {stage === "cart" ? (
            <button type="button" className="btn btn--full" onClick={() => setStage("checkout")}>
              מעבר לתשלום
            </button>
          ) : (
            <button
              type="submit"
              form="checkout-form"
              className="btn btn--full"
              disabled={busy}
            >
              {busy ? "שולח…" : "אישור הזמנה"}
            </button>
          )}

          <ul className="summary-list">
            <li>משלוח 3–5 ימי עסקים</li>
            <li>אריזה ללא פלסטיק</li>
            <li>אפשרות לאיסוף מהסטודיו</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
