import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ProductCard } from "../components/ProductCard";
import { formatPrice } from "../lib/format";
import { Reveal } from "../lib/scroll";
import { useStore } from "../lib/store";

export default function ProductPage() {
  const { id } = useParams();
  const { products, addToCart } = useStore();
  const [qty, setQty] = useState(1);
  const product = products.find((item) => item.id === id);

  if (!product) {
    return (
      <div className="page wrap">
        <div className="empty-panel empty-panel--tall">
          <p className="eyebrow">404</p>
          <h1 className="display page-title">הפריט הזה כבר לא כאן</h1>
          <p className="muted">ייתכן שנמכר, או שהקישור השתנה.</p>
          <Link className="btn" to="/store">
            חזרה לחנות
          </Link>
        </div>
      </div>
    );
  }

  const soldOut = product.stock <= 0;
  const related = products
    .filter(
      (item) =>
        item.visible && item.id !== product.id && item.category === product.category,
    )
    .slice(0, 3);

  return (
    <div className="page">
      <div className="wrap">
        <nav className="crumbs" aria-label="מסלול ניווט">
          <Link to="/">בית</Link>
          <span aria-hidden="true">/</span>
          <Link to="/store">החנות</Link>
          <span aria-hidden="true">/</span>
          <span>{product.name}</span>
        </nav>

        <div className="pdp">
          <Reveal className="pdp__media">
            <img src={product.image} alt={product.name} />
            <div className="pdp__note">צולם בסטודיו · פריט מהסדרה הנוכחית</div>
          </Reveal>

          <div className="pdp__info">
            <Reveal>
              <p className="eyebrow">{product.category}</p>
              <h1 className="display pdp__title">{product.name}</h1>
              <p className="pdp__price">{formatPrice(product.price)}</p>
              <p className="pdp__desc">{product.description}</p>
            </Reveal>

            <Reveal delay={80}>
              <dl className="specs">
                <div>
                  <dt>חומר</dt>
                  <dd>{product.material}</dd>
                </div>
                <div>
                  <dt>מידות</dt>
                  <dd>{product.dimensions}</dd>
                </div>
                <div>
                  <dt>מלאי</dt>
                  <dd>{soldOut ? "אזל — הסדרה הבאה בדרך" : `${product.stock} יחידות`}</dd>
                </div>
                <div>
                  <dt>משלוח</dt>
                  <dd>חינם מעל ₪250 · 3–5 ימי עסקים</dd>
                </div>
              </dl>
            </Reveal>

            <Reveal delay={140}>
              <div className="pdp__buy">
                <div className="stepper" aria-label="כמות">
                  <button
                    type="button"
                    onClick={() => setQty((value) => Math.max(1, value - 1))}
                    aria-label="הפחתת כמות"
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((value) => Math.min(product.stock || 1, value + 1))}
                    aria-label="הוספת כמות"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="btn pdp__add"
                  disabled={soldOut}
                  onClick={() => addToCart(product.id, qty)}
                >
                  {soldOut ? "אזל מהמלאי" : "הוספה לסל"}
                </button>
              </div>
              <p className="pdp__fineprint">
                אריזה ידידותית, ללא פלסטיק. אפשר לבחור איסוף עצמי מהסטודיו בשלב
                התשלום.
              </p>
            </Reveal>
          </div>
        </div>

        {related.length > 0 && (
          <section className="section related">
            <Reveal className="section-head">
              <p className="eyebrow">מאותה סדרה</p>
              <div className="section-head__row">
                <h2 className="h2">עוד פריטים</h2>
                <Link className="link" to="/store">
                  לחנות
                </Link>
              </div>
            </Reveal>
            <div className="product-grid product-grid--three">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 80}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
