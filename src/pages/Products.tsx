import { useMemo, useState } from "react";
import { ProductCard } from "../components/ProductCard";
import { categories } from "../data/products";
import { Reveal } from "../lib/scroll";
import { useStore } from "../lib/store";

const sortOptions = [
  { value: "recommended", label: "מומלץ" },
  { value: "price-asc", label: "מחיר: מהנמוך לגבוה" },
  { value: "price-desc", label: "מחיר: מהגבוה לנמוך" },
  { value: "new", label: "הנוספים לאחרונה" },
];

export default function Products() {
  const { products } = useStore();
  const [active, setActive] = useState("הכל");
  const [sort, setSort] = useState("recommended");

  const list = useMemo(() => {
    const filtered = products.filter(
      (product) =>
        product.visible && (active === "הכל" || product.category === active),
    );
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "new") sorted.reverse();
    if (sort === "recommended")
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    return sorted;
  }, [products, active, sort]);

  return (
    <div className="page">
      <header className="wrap page-head">
        <div>
          <p className="eyebrow">הקטלוג</p>
          <h1 className="display page-title">החנות</h1>
        </div>
        <p className="page-head__lede">
          כל פריט מיוצר ביד, בסדרה קטנה. הצבע והמידה עשויים להשתנות במעט — זה
          החלק שאנחנו אוהבים.
        </p>
      </header>

      <div className="wrap">
        <div className="catalog-bar">
          <div className="chips" role="group" aria-label="סינון לפי קטגוריה">
            {["הכל", ...categories].map((category) => (
              <button
                key={category}
                type="button"
                className={`chip${active === category ? " is-active" : ""}`}
                onClick={() => setActive(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="catalog-bar__right">
            <span className="muted small">{list.length} פריטים</span>
            <label className="select-wrap">
              <span className="sr-only">מיון</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="empty-panel">
            <p className="h3">אין פריטים בקטגוריה הזו עדיין</p>
            <p className="muted">נסו קטגוריה אחרת, או חזרו לסדרה הנוכחית.</p>
            <button type="button" className="btn btn--ghost" onClick={() => setActive("הכל")}>
              כל הפריטים
            </button>
          </div>
        ) : (
          <div className="product-grid product-grid--catalog">
            {list.map((product, index) => (
              <Reveal key={product.id} delay={Math.min(index, 6) * 60}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
