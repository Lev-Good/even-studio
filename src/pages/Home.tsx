import { Link } from "react-router-dom";
import { ProductCard } from "../components/ProductCard";
import { categories } from "../data/products";
import { formatPrice } from "../lib/format";
import { Counter, Reveal, ScrollMarquee, useParallax } from "../lib/scroll";
import { useStore } from "../lib/store";

const collectionCopy: Record<string, string> = {
  כלים: "לשולחן היומיומי",
  פיסול: "למדף ולחלל",
  אור: "לשעות השקטות",
};

export default function Home() {
  const { products } = useStore();
  const heroRef = useParallax<HTMLDivElement>(0.16);
  const storyRef = useParallax<HTMLDivElement>(0.12);

  const visible = products.filter((product) => product.visible);
  const featured = visible.filter((product) => product.featured).slice(0, 4);
  const collections = categories.map((category) => {
    const items = visible.filter((product) => product.category === category);
    return {
      name: category,
      copy: collectionCopy[category] ?? "",
      count: items.length,
      from: items.length ? Math.min(...items.map((item) => item.price)) : 0,
      image: items[0]?.image ?? "/images/hero.jpg",
    };
  });

  return (
    <>
      <section className="hero">
        <div className="wrap hero__top">
          <div className="hero__copy">
            <p className="eyebrow">סטודיו קרמיקה · ירושלים</p>
            <h1 className="display hero__title">
              <span>חפצים שקטים</span>
              <span>לחיים יומיומיים</span>
            </h1>
          </div>
          <div className="hero__aside">
            <p className="hero__lede">
              כלי קרמיקה בעבודת יד, בסדרות קטנות. כל פריט נולד על האבניים, נשרף
              פעמיים ומגיע אליכם עטוף בנייר.
            </p>
            <div className="hero__actions">
              <Link className="btn" to="/store">
                לחנות
                <span className="btn__arrow" aria-hidden="true">
                  ←
                </span>
              </Link>
              <a className="link" href="#story">
                הסיפור שלנו
              </a>
            </div>
          </div>
        </div>

        <div className="wrap">
          <div className="hero__media">
            <div className="hero__media-inner" ref={heroRef}>
              <img
                src="/images/hero.jpg"
                alt="פינת סטודיו מוארת עם כלי קרמיקה בגוון שנהב"
              />
            </div>
            <div className="hero__caption">
              <span>סדרת חורף 2026</span>
              <span>24 פריטים · זיגוג מט</span>
            </div>
          </div>
        </div>
      </section>

      <ScrollMarquee
        items={["עבודת יד", "סדרות קטנות", "חומרים טבעיים", "ירושלים", "נארז בנייר"]}
      />

      <section className="section" id="featured">
        <div className="wrap">
          <Reveal className="section-head">
            <p className="eyebrow">הקטלוג</p>
            <div className="section-head__row">
              <h2 className="h2">פריטים נבחרים</h2>
              <Link className="link" to="/store">
                לכל המוצרים
              </Link>
            </div>
          </Reveal>

          <div className="product-grid">
            {featured.map((product, index) => (
              <Reveal key={product.id} delay={index * 90}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section story" id="story">
        <div className="wrap story__grid">
          <div className="story__media">
            <div className="story__media-inner" ref={storyRef}>
              <img src="/images/p6.jpg" alt="כד קרמיקה בזיגוג פחם על משטח בהיר" />
            </div>
            <p className="story__caption">שריפה 1240° · זיגוג פחם</p>
          </div>

          <div className="story__copy">
            <Reveal>
              <p className="eyebrow">הסטודיו</p>
              <h2 className="display story__title">
                אנחנו מייצרים לאט,
                <br />
                בכוונה.
              </h2>
            </Reveal>
            <Reveal delay={100}>
              <p className="story__text">
                אֶבֶן הוא סטודיו של שני אנשים ושלוש אבניים, בעמק מול הרי ירושלים.
                אנחנו עובדים בחומר מקומי, שורפים פעמיים, ומשאירים על הפריטים סימנים
                של יד — טבעת אצבע בשוליים, קו דק של כלי העבודה.
              </p>
            </Reveal>

            <div className="story__list">
              {[
                ["01", "חומר מקומי", "חימר מגבעות השפלה, זיגוגים שמוכנים אצלנו בסטודיו."],
                ["02", "שריפה איטית", "שתי שריפות לכל פריט, קירור של עשרים שעות."],
                ["03", "סדרות קטנות", "עד 40 פריטים בסדרה. כשנגמר — נגמר."],
              ].map(([index, title, text], itemIndex) => (
                <Reveal key={index} delay={160 + itemIndex * 90}>
                  <div className="story__item">
                    <span className="story__index">{index}</span>
                    <div>
                      <p className="story__item-title">{title}</p>
                      <p className="muted small">{text}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="stats">
        <div className="wrap stats__grid">
          {[
            { value: 12, label: "שנות עבודה בסטודיו" },
            { value: 3, label: "טמפרטורות שריפה" },
            { value: 480, label: "פריטים שיצאו מכאן" },
            { value: 6, label: "סדרות בשנה" },
          ].map((stat, index) => (
            <Reveal key={stat.label} delay={index * 80}>
              <div className="stat">
                <p className="stat__value">
                  <Counter to={stat.value} />
                </p>
                <p className="stat__label">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section collections">
        <div className="wrap">
          <Reveal className="section-head">
            <p className="eyebrow">שלוש מחברות</p>
            <div className="section-head__row">
              <h2 className="h2">אפשר להתחיל מכאן</h2>
            </div>
          </Reveal>

          <div className="collection-list">
            {collections.map((collection, index) => (
              <Reveal key={collection.name} delay={index * 80}>
                <Link to="/store" className="collection">
                  <span className="collection__index">0{index + 1}</span>
                  <span className="collection__name">{collection.name}</span>
                  <span className="collection__copy">{collection.copy}</span>
                  <span className="collection__price">
                    {collection.from ? `החל מ־${formatPrice(collection.from)}` : "בקרוב"}
                  </span>
                  <span className="collection__count">{collection.count} פריטים</span>
                  <span className="collection__arrow" aria-hidden="true">
                    ←
                  </span>
                  <span className="collection__peek">
                    <img src={collection.image} alt="" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section quote">
        <div className="wrap quote__inner">
          <Reveal>
            <p className="eyebrow">האני מאמין</p>
          </Reveal>
          <Reveal delay={80}>
            <p className="display quote__text">
              פחות חפצים.
              <br />
              חפצים טובים יותר.
            </p>
          </Reveal>
          <Reveal delay={160}>
            <p className="quote__by">נעה ואיתי · מייסדי אֶבֶן</p>
          </Reveal>
        </div>
      </section>

      <section className="section closing">
        <div className="wrap closing__box">
          <Reveal>
            <h2 className="h2">הסדרה הבאה יוצאת בקרוב</h2>
            <p className="muted closing__text">
              סדרת חורף שנייה בתנור. בינתיים, כל מה שמוכן נמצא בחנות.
            </p>
          </Reveal>
          <Reveal delay={100}>
            <Link className="btn btn--ghost" to="/store">
              לכל הפריטים
              <span className="btn__arrow" aria-hidden="true">
                ←
              </span>
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
