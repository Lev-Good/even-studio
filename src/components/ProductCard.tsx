import { Link } from "react-router-dom";
import type { Product } from "../data/products";
import { formatPrice } from "../lib/format";
import { useStore } from "../lib/store";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useStore();
  const soldOut = product.stock <= 0;

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link
          to={`/product/${product.id}`}
          className="product-card__link"
          aria-label={product.name}
        >
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>
        {soldOut && <span className="badge">אזל</span>}
        {!soldOut && product.featured && <span className="badge badge--soft">נבחר</span>}
        <button
          type="button"
          className="quick-add"
          onClick={() => addToCart(product.id)}
          disabled={soldOut}
        >
          {soldOut ? "אזל מהמלאי" : "הוספה מהירה"}
          {!soldOut && <span aria-hidden="true">+</span>}
        </button>
      </div>

      <div className="product-card__body">
        <div className="product-card__row">
          <h3>
            <Link to={`/product/${product.id}`}>{product.name}</Link>
          </h3>
          <span className="price">{formatPrice(product.price)}</span>
        </div>
        <p className="product-card__meta">
          {product.category}
          <span aria-hidden="true"> · </span>
          {product.material}
        </p>
      </div>
    </article>
  );
}
