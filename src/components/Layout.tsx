import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useStore } from "../lib/store";
import { ScrollProgress } from "../lib/scroll";

const navItems = [
  { to: "/store", label: "החנות" },
  { to: "/#story", label: "הסטודיו" },
  { to: "/account", label: "אזור אישי" },
];

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M5 8h14l-1.2 11.1a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4L5 8Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M9 8V6.4a3 3 0 1 1 6 0V8" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function SiteHeader() {
  const { cartCount } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <>
      <ScrollProgress />
      <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="wrap site-header__inner">
          <Link to="/" className="logo" aria-label="אֶבֶן — לדף הבית">
            <span className="logo__word">אֶבֶן</span>
            <span className="logo__caption">סטודיו</span>
          </Link>

          <nav className="site-nav" aria-label="ניווט ראשי">
            {navItems.map((item) =>
              item.to.startsWith("/#") ? (
                <Link key={item.to} to={item.to} className="site-nav__link">
                  {item.label}
                </Link>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `site-nav__link${isActive ? " is-active" : ""}`
                  }
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="site-actions">
            <Link to="/admin" className="site-actions__admin">
              ניהול
            </Link>
            <Link to="/cart" className="site-actions__cart" aria-label="סל קניות">
              <BagIcon />
              <span>סל</span>
              {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </Link>
            <button
              type="button"
              className={`burger${menuOpen ? " is-open" : ""}`}
              aria-label={menuOpen ? "סגירת תפריט" : "פתיחת תפריט"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu${menuOpen ? " is-open" : ""}`}>
        <nav aria-label="ניווט למובייל">
          {navItems.map((item, index) => (
            <Link key={item.to} to={item.to} style={{ transitionDelay: `${index * 40}ms` }}>
              {item.label}
            </Link>
          ))}
          <Link to="/admin" style={{ transitionDelay: "120ms" }} className="mobile-menu__small">
            ניהול החנות
          </Link>
        </nav>
        <p className="mobile-menu__foot">אֶבֶן · חפצים שקטים · ירושלים</p>
      </div>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <p className="footer__logo">אֶבֶן</p>
          <p className="footer__blurb">
            סטודיו קטן לכלי קרמיקה בעבודת יד. מייצרים בסדרות קטנות, לאט, מחומרים
            מקומיים.
          </p>
          <a className="footer__mail" href="mailto:hello@even-studio.co.il">
            hello@even-studio.co.il
          </a>
        </div>

        <div className="footer__col">
          <p className="footer__title">החנות</p>
          <Link to="/store">כל המוצרים</Link>
          <Link to="/store">כלים</Link>
          <Link to="/store">פיסול</Link>
          <Link to="/store">אור</Link>
        </div>

        <div className="footer__col">
          <p className="footer__title">אזור אישי</p>
          <Link to="/account">החשבון שלי</Link>
          <Link to="/account">ההזמנות שלי</Link>
          <Link to="/cart">סל קניות</Link>
          <Link to="/admin">ניהול החנות</Link>
        </div>

        <div className="footer__col">
          <p className="footer__title">מידע</p>
          <span>משלוחים והחזרות</span>
          <span>טיפול בפריט</span>
          <span>שאלות נפוצות</span>
          <span>ימי שישי 10–14</span>
        </div>
      </div>
      <div className="wrap footer__bottom">
        <span>© 2026 אֶבֶן סטודיו</span>
        <span>עשוי ביד. נארז בנייר. נשלח מהר.</span>
      </div>
    </footer>
  );
}

export function Toast() {
  const { toast } = useStore();
  return (
    <div className={`toast${toast ? " is-on" : ""}`} role="status" aria-live="polite">
      {toast ?? ""}
    </div>
  );
}
