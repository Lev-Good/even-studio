export type Product = {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
  material: string;
  dimensions: string;
  stock: number;
  visible: boolean;
  featured: boolean;
};

export const categories = ["כלים", "פיסול", "אור"];

export const productImages = [
  "/images/p1.jpg",
  "/images/p2.jpg",
  "/images/p3.jpg",
  "/images/p4.jpg",
  "/images/p5.jpg",
  "/images/p6.jpg",
  "/images/hero.jpg",
];

export const seedProducts: Product[] = [
  {
    id: "air-vase",
    name: "אגרטל אוויר",
    price: 320,
    category: "פיסול",
    image: "/images/p1.jpg",
    description:
      "אגרטל בעל צוואר צר וגוף גבוה, שמחזיק ענף בודד או מספר גבעולים. הזיגוג המט מחזיר אור רך, והשפה נשארת גולמית ביד.",
    material: "אבן חולית, זיגוג מט",
    dimensions: "גובה 28 ס״מ · קוטר 11 ס״מ",
    stock: 7,
    visible: true,
    featured: true,
  },
  {
    id: "field-bowl",
    name: "קערת שדה",
    price: 260,
    category: "כלים",
    image: "/images/p2.jpg",
    description:
      "קערה רחבה ורדודה לסלט, פירות או שולחן מרכזי. השפה אינה אחידה בכוונה — כל קערה יוצאת מהאבניים קצת אחרת.",
    material: "חימר אפור, זיגוג שקוף",
    dimensions: "קוטר 26 ס״מ · גובה 7 ס״מ",
    stock: 12,
    visible: true,
    featured: true,
  },
  {
    id: "morning-mug",
    name: "ספל בוקר",
    price: 120,
    category: "כלים",
    image: "/images/p3.jpg",
    description:
      "ספל כבד במידה נעימה ליד, עם פסי דריכה עדינים. מתאים לקפה של בוקר ולגמרי גם לתה של אחר הצהריים.",
    material: "סטונאוור, זיגוג שיבולת שועל",
    dimensions: "נפח 300 מ״ל · גובה 9 ס״מ",
    stock: 24,
    visible: true,
    featured: true,
  },
  {
    id: "oak-candle",
    name: "פמוט עץ",
    price: 180,
    category: "אור",
    image: "/images/p4.jpg",
    description:
      "פמוט אלון מלא, מפוסל ביד ומשומן בשמן פשתן. מחזיק נר דק אחד ומשאיר הילה שקטה על השולחן.",
    material: "אלון מלא, שמן פשתן",
    dimensions: "גובה 14 ס״מ · בסיס 6 ס״מ",
    stock: 9,
    visible: true,
    featured: true,
  },
  {
    id: "bread-plate",
    name: "צלחת לחם",
    price: 210,
    category: "כלים",
    image: "/images/p5.jpg",
    description:
      "צלחת גדולה עם זיגוג מנומר בגוון שמנת. נבנתה לשימוש יומיומי — מדיח כלים ידידותי, שריטה כאן היא חלק מהסיפור.",
    material: "סטונאוור, זיגוג מנומר",
    dimensions: "קוטר 30 ס״מ",
    stock: 5,
    visible: true,
    featured: false,
  },
  {
    id: "oil-jug",
    name: "כד שמן",
    price: 380,
    category: "פיסול",
    image: "/images/p6.jpg",
    description:
      "כד בעל ידית קטנה וזיגוג פחם כהה. עומד יפה בפני עצמו, אבל נועד גם לשמן, לחומץ או לענף מיובש.",
    material: "סטונאוור, זיגוג פחם",
    dimensions: "גובה 22 ס״מ · נפח 750 מ״ל",
    stock: 3,
    visible: true,
    featured: false,
  },
];
