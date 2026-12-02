import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { categories, productImages, type Product } from "../data/products";
import { formatDate, formatPrice } from "../lib/format";
import { Reveal } from "../lib/scroll";
import { useStore } from "../lib/store";

function blankProduct(): Product {
  return {
    id: "",
    name: "",
    price: 0,
    category: categories[0],
    image: productImages[0],
    description: "",
    material: "",
    dimensions: "",
    stock: 10,
    visible: true,
    featured: false,
  };
}

function ProductEditor({
  initial,
  onSave,
  onClose,
}: {
  initial: Product | null;
  onSave: (draft: Product) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Product>(initial ?? blankProduct());
  const [error, setError] = useState("");
  const { uploadProductImage } = useStore();
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const patch = (next: Partial<Product>) =>
    setDraft((current) => ({ ...current, ...next }));

  const uploadFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setUploading(true);
    const result = await uploadProductImage(file);
    setUploading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.url) patch({ image: result.url });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError("למוצר צריך שם");
      return;
    }
    if (!Number.isFinite(draft.price) || draft.price <= 0) {
      setError("המחיר צריך להיות גדול מאפס");
      return;
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      material: draft.material.trim() || "קרמיקה בעבודת יד",
      dimensions: draft.dimensions.trim() || "מידות משתנות",
    });
  };

  return (
    <div className="editor">
      <button
        type="button"
        className="editor__backdrop"
        aria-label="סגירת עריכה"
        onClick={onClose}
      />
      <form className="editor__panel" onSubmit={submit}>
        <div className="editor__head">
          <div>
            <p className="eyebrow">{initial ? "עריכת מוצר" : "מוצר חדש"}</p>
            <h2 className="h3">{initial ? initial.name : "הוספה לקטלוג"}</h2>
          </div>
          <button type="button" className="editor__close" onClick={onClose} aria-label="סגירה">
            ✕
          </button>
        </div>

        <div className="editor__body">
          <label className="field">
            <span>שם המוצר</span>
            <input
              value={draft.name}
              onChange={(event) => patch({ name: event.target.value })}
              placeholder="אגרטל אוויר"
              required
            />
          </label>

          <div className="field-grid">
            <label className="field">
              <span>מחיר (₪)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={draft.price || ""}
                onChange={(event) => patch({ price: Number(event.target.value) })}
                required
              />
            </label>
            <label className="field">
              <span>מלאי</span>
              <input
                type="number"
                min={0}
                step={1}
                value={draft.stock}
                onChange={(event) => patch({ stock: Number(event.target.value) })}
              />
            </label>
          </div>

          <label className="field">
            <span>קטגוריה</span>
            <select
              value={draft.category}
              onChange={(event) => patch({ category: event.target.value })}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>תיאור</span>
            <textarea
              rows={4}
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
              placeholder="שתי שורות על הפריט, החומר והייצור"
            />
          </label>

          <div className="field-grid">
            <label className="field">
              <span>חומר</span>
              <input
                value={draft.material}
                onChange={(event) => patch({ material: event.target.value })}
                placeholder="סטונאוור, זיגוג מט"
              />
            </label>
            <label className="field">
              <span>מידות</span>
              <input
                value={draft.dimensions}
                onChange={(event) => patch({ dimensions: event.target.value })}
                placeholder="גובה 28 ס״מ"
              />
            </label>
          </div>

          <div className="field">
            <span>תמונה</span>

            <label className={`upload${uploading ? " is-busy" : ""}`}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploading}
                onChange={(event) => {
                  void uploadFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <span className="upload__icon" aria-hidden="true">
                ↑
              </span>
              <span className="upload__text">
                <span className="upload__title">
                  {uploading ? "מעלים תמונה…" : "העלאת תמונה חדשה"}
                </span>
                <span className="upload__note">
                  JPEG, PNG או WebP · נדחסת אוטומטית ונשמרת בחנות
                </span>
              </span>
            </label>

            {draft.image && (
              <div className="upload-preview">
                <img src={draft.image} alt="תצוגה מקדימה של תמונת המוצר" />
              </div>
            )}

            <div className="image-picker">
              {productImages.map((image) => (
                <button
                  key={image}
                  type="button"
                  className={`image-picker__item${
                    draft.image === image ? " is-selected" : ""
                  }`}
                  onClick={() => patch({ image })}
                  aria-label={`בחירת תמונה ${image}`}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
            <input
              value={draft.image}
              onChange={(event) => patch({ image: event.target.value })}
              placeholder="/images/p1.jpg"
            />
          </div>

          <div className="check-row">
            <label className="check">
              <input
                type="checkbox"
                checked={draft.visible}
                onChange={(event) => patch({ visible: event.target.checked })}
              />
              <span>מוצג בחנות</span>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(event) => patch({ featured: event.target.checked })}
              />
              <span>פריט נבחר</span>
            </label>
          </div>

          {error && <p className="form-error">{error}</p>}
        </div>

        <div className="editor__foot">
          <button type="submit" className="btn">
            {initial ? "שמירת שינויים" : "הוספה לחנות"}
          </button>
          <button type="button" className="link" onClick={onClose}>
            ביטול
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Admin() {
  const { products, addProduct, updateProduct, deleteProduct, notify, admin } =
    useStore();
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const stats = useMemo(
    () => ({
      total: products.length,
      visible: products.filter((product) => product.visible).length,
      stock: products.reduce((sum, product) => sum + product.stock, 0),
      value: products.reduce((sum, product) => sum + product.stock * product.price, 0),
    }),
    [products],
  );

  const filtered = products.filter((product) =>
    product.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const openCreate = () => {
    setEditingProduct(null);
    setEditorOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setEditorOpen(true);
  };

  const save = async (draft: Product) => {
    const saved = editingProduct
      ? await updateProduct(editingProduct.id, draft)
      : await addProduct({
          name: draft.name,
          price: draft.price,
          category: draft.category,
          image: draft.image,
          description: draft.description,
          material: draft.material,
          dimensions: draft.dimensions,
          stock: draft.stock,
          visible: draft.visible,
          featured: draft.featured,
        });

    if (!saved) return;

    notify(editingProduct ? "המוצר עודכן" : "מוצר חדש נוסף לחנות");
    setEditorOpen(false);
  };

  return (
    <div className="page">
      <header className="wrap page-head admin-head">
        <div>
          <p className="eyebrow">ניהול</p>
          <h1 className="display page-title">החנות שלכם</h1>
          <p className="muted admin-head__note">
            הוספה, עריכה והסתרה של מוצרים. כל שינוי נשמר בבסיס הנתונים של
            החנות ומופיע מיד אצל הגולשים.
          </p>
        </div>
        <button type="button" className="btn" onClick={openCreate}>
          מוצר חדש
          <span className="btn__arrow" aria-hidden="true">
            +
          </span>
        </button>
      </header>

      <div className="wrap">
        <div className="admin-stats">
          {[
            { label: "מוצרים בקטלוג", value: stats.total },
            { label: "מוצגים בחנות", value: stats.visible },
            { label: "יחידות במלאי", value: stats.stock },
            { label: "שווי מלאי", value: stats.value, money: true },
          ].map((stat, index) => (
            <Reveal key={stat.label} delay={index * 60}>
              <div className="admin-stat">
                <p className="admin-stat__value">
                  {stat.money ? formatPrice(stat.value) : stat.value}
                </p>
                <p className="admin-stat__label">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="admin-panel">
          <div className="admin-toolbar">
            <input
              className="admin-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="חיפוש מוצר…"
              aria-label="חיפוש מוצר"
            />
            <span className="muted small">{filtered.length} מוצרים</span>
          </div>

          <div className="admin-list">
            <div className="admin-list__head" aria-hidden="true">
              <span>מוצר</span>
              <span>קטגוריה</span>
              <span>מחיר</span>
              <span>מלאי</span>
              <span>מוצג</span>
              <span />
            </div>

            {filtered.map((product) => (
              <div
                key={product.id}
                className={`admin-row${product.visible ? "" : " is-hidden"}`}
              >
                <div className="admin-row__product">
                  <img src={product.image} alt="" />
                  <div>
                    <strong>{product.name}</strong>
                    <span className="muted small">{product.material}</span>
                  </div>
                </div>
                <span className="admin-row__cat">{product.category}</span>
                <span>{formatPrice(product.price)}</span>
                <span>{product.stock}</span>
                <span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={product.visible}
                    aria-label={`הצגת ${product.name}`}
                    className={`switch${product.visible ? " is-on" : ""}`}
                    onClick={() =>
                      updateProduct(product.id, { visible: !product.visible })
                    }
                  >
                    <span />
                  </button>
                </span>
                <div className="admin-row__actions">
                  <button type="button" onClick={() => openEdit(product)}>
                    עריכה
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() =>
                      setConfirmId(confirmId === product.id ? null : product.id)
                    }
                  >
                    מחיקה
                  </button>
                </div>

                {confirmId === product.id && (
                  <div className="admin-confirm">
                    <span>למחוק את «{product.name}»?</span>
                    <button
                      type="button"
                      className="danger"
                      onClick={async () => {
                        const removed = await deleteProduct(product.id);
                        setConfirmId(null);
                        if (removed) notify("המוצר נמחק");
                      }}
                    >
                      מחיקה
                    </button>
                    <button type="button" onClick={() => setConfirmId(null)}>
                      ביטול
                    </button>
                  </div>
                )}
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="admin-empty">
                <p className="muted">לא נמצא מוצר בשם הזה.</p>
                <button type="button" className="btn btn--ghost" onClick={openCreate}>
                  הוספת מוצר חדש
                </button>
              </div>
            )}
          </div>
        </div>

        <section className="admin-panel admin-orders">
          <div className="orders__head">
            <h2 className="h3">הזמנות מהחנות</h2>
            <span className="muted small">{admin.orders.length} סה״כ</span>
          </div>

          {!admin.ordersReady ? (
            <p className="muted small admin-orders__empty">טוען הזמנות…</p>
          ) : admin.orders.length === 0 ? (
            <p className="muted small admin-orders__empty">
              עוד לא התקבלו הזמנות. הזמנה חדשה תופיע כאן מיד.
            </p>
          ) : (
            <div className="order-list">
              {admin.orders.map((order) => (
                <article className="order" key={order.id}>
                  <div className="order__head">
                    <div>
                      <p className="order__id">{order.id}</p>
                      <p className="muted small">
                        {formatDate(order.createdAt)} · {order.customer.name}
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
                      {order.customer.email} · {order.customer.address}
                    </span>
                    <strong>{formatPrice(order.total)}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="fineprint admin-footnote">
          הכניסה לניהול מאומתת מול Supabase, וכל שמירה נבדקת מחדש מול בסיס
          הנתונים. תמונות חדשות נדחסות ונשמרות ב-Supabase Storage, ומשם הן
          מוגשות לכל גולש ולכל מכשיר. הקריאה בקטלוג פתוחה לכולם.
        </p>
      </div>

      {editorOpen && (
        <ProductEditor
          initial={editingProduct}
          onSave={save}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
