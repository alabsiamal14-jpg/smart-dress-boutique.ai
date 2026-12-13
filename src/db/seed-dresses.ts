import { db } from "./index";
import { categories, products, reviews } from "./schema";
import { reviewsForProduct, type SeedProduct } from "./seed-data";
import type { ProductOption } from "@/lib/pricing";

// ---------------------------------------------------------------------------
// Demo store #2: a dress boutique. Seeded once (idempotent) alongside the
// default wholesale store. Edit or delete it from the admin panel.
// ---------------------------------------------------------------------------

const pp = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800`;
const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940`;

export const DRESS_STORE = {
  slug: "dresses",
  name: "متجر الفساتين",
  nameEn: "The Dress Boutique",
  tagline: "فساتين لكل مناسبة… بسعر الجملة",
  taglineEn: "Dresses for every occasion… at wholesale prices",
  primaryColor: "#be185d",
  accentColor: "#c9a24d",
  currency: "SAR",
  announcement: "شحن مجاني للطلبات فوق 400 ر.س",
  announcementEn: "Free shipping on orders over SAR 400",
  heroTitle: "فساتين أنيقة لكل مناسبة",
  heroTitleEn: "Elegant dresses for every occasion",
  heroSubtitle:
    "من فساتين السهرة والعرائس إلى الفساتين اليومية والمحجبات — تشكيلة مختارة بعناية بأسعار تجزئة وجملة.",
  heroSubtitleEn:
    "From evening and bridal gowns to everyday and modest dresses — a carefully curated collection at retail and wholesale prices.",
  heroImage: "/images/dresses-hero.jpg",
  collectionImages: {
    economy: pp(34336110),
    mid: pp(36895464),
    premium: pp(24194326),
    deals: px(10689371),
    bestsellers: px(8386652),
    "new-arrivals": px(1148957),
  },
  priceMode: "both",
  freeShippingThreshold: 400,
  shippingFee: 28,
};

export const DRESS_OWNER_EMAIL = "owner@dresses.sa";
export const DRESS_OWNER_PASSWORD = process.env.DRESS_OWNER_PASSWORD || "";

export const DRESS_PROMOS = [
  { code: "DRESS10", type: "percent", value: 10, minSubtotal: 0 },
  { code: "BRIDE200", type: "fixed", value: 200, minSubtotal: 1500 },
];

export const DRESS_CATEGORIES = [
  {
    slug: "evening",
    name: "فساتين السهرة",
    nameEn: "Evening Dresses",
    description: "فساتين سهرة فاخرة للمناسبات والأعراس",
    descriptionEn: "Luxury evening dresses for occasions and weddings",
    image: pp(14801160),
    sortOrder: 1,
  },
  {
    slug: "casual",
    name: "الفساتين اليومية",
    nameEn: "Everyday Dresses",
    description: "فساتين ناعمة ومريحة للاستخدام اليومي",
    descriptionEn: "Soft, comfortable dresses for daily wear",
    image: pp(39363709),
    sortOrder: 2,
  },
  {
    slug: "modest",
    name: "فساتين المحجبات",
    nameEn: "Modest Dresses",
    description: "فساتين طويلة بقصات محتشمة وأقمشة مريحة",
    descriptionEn: "Long dresses with modest cuts and comfortable fabrics",
    image: pp(17290210),
    sortOrder: 3,
  },
  {
    slug: "bridal",
    name: "فساتين العرائس",
    nameEn: "Bridal Dresses",
    description: "فساتين زفاف وخطوبة بتصاميم ملكية",
    descriptionEn: "Wedding and engagement dresses with royal designs",
    image: pp(40720662),
    sortOrder: 4,
  },
  {
    slug: "kids",
    name: "فساتين الأطفال",
    nameEn: "Girls' Dresses",
    description: "فساتين أنيقة ومريحة للبنات",
    descriptionEn: "Elegant, comfortable dresses for girls",
    image: pp(6894914),
    sortOrder: 5,
  },
];

type DressProduct = {
  slug: string;
  sku: string;
  name: string;
  nameEn: string;
  short: string;
  shortEn: string;
  description: string;
  descriptionEn: string;
  category: string;
  brand: string;
  segment: "economy" | "mid" | "premium";
  price: number;
  compareAt: number;
  wholesale: number;
  wholesaleMinQty?: number;
  bulk: number;
  stock: number;
  sold: number;
  featured?: boolean;
  deal?: boolean;
  badge?: string;
  daysAgo: number;
  images: string[];
  options: ProductOption[];
  specs: [string, string][];
};

const SIZES: ProductOption = { name: "المقاس", values: ["S", "M", "L", "XL"] };
const SIZES_MODEST: ProductOption = { name: "المقاس", values: ["S", "M", "L", "XL", "XXL"] };
const SIZES_KIDS: ProductOption = { name: "المقاس", values: ["2-3", "4-5", "6-7", "8-9"] };
const SIZES_BRIDAL: ProductOption = { name: "المقاس", values: ["S", "M", "L"] };
const colors = (...values: string[]): ProductOption => ({ name: "اللون", values });

export const DRESS_PRODUCTS: DressProduct[] = [
  // ------------------------------------------------------------------ evening
  {
    slug: "beaded-evening-dress",
    sku: "DR-101",
    name: "فستان سهرة مطرز بالخرز",
    nameEn: "Beaded Evening Dress",
    short: "فستان سهرة فاخر بتطريز خرز يدوي وقصة انسيابية",
    shortEn: "Luxury evening dress with hand-beaded embroidery and a flowing cut",
    description:
      "فستان سهرة بتصميم انسيابي يبرز جمال القوام، مطرز بالخرز اللامع يدوياً على الصدر والأكمام.\n\nمصنوع من قماش الكريب الفاخر ببطانة ناعمة، مثالي لحفلات الزفاف والمناسبات الكبرى.",
    descriptionEn:
      "A flowing evening dress that flatters the silhouette, hand-beaded with shimmering beads on the bodice and sleeves.\n\nCrafted from premium crepe with a soft lining — ideal for weddings and grand occasions.",
    category: "evening",
    brand: "لمسة",
    segment: "premium",
    price: 890,
    compareAt: 1190,
    wholesale: 690,
    wholesaleMinQty: 5,
    bulk: 590,
    stock: 24,
    sold: 310,
    featured: true,
    badge: "الأكثر مبيعاً",
    daysAgo: 40,
    images: [pp(14801160), pp(24194326), px(8386652)],
    options: [SIZES, colors("أسود", "ذهبي")],
    specs: [
      ["الخامة", "كريب مطرز"],
      ["القصة", "انسيابية"],
      ["المناسبة", "سهرة"],
      ["العناية", "تنظيف جاف"],
    ],
  },
  {
    slug: "velvet-mermaid-evening-dress",
    sku: "DR-102",
    name: "فستان سهرة مخمل بقصة حورية البحر",
    nameEn: "Velvet Mermaid Evening Dress",
    short: "مخمل فاخر بقصة حورية البحر تبرز القوام",
    shortEn: "Rich velvet with a figure-hugging mermaid cut",
    description:
      "فستان سهرة من المخمل الناعم بقصة حورية البحر التي تحتضن القوام وتتسع من الركبة.\n\nيأتي بألوان ملكية عميقة مع ياقة مطرزة، خيار مثالي لسهرات الشتاء والمناسبات الفاخرة.",
    descriptionEn:
      "A soft velvet evening dress with a mermaid cut that hugs the body and flares from the knee.\n\nDeep royal colours with an embellished neckline — perfect for winter evenings and formal events.",
    category: "evening",
    brand: "رويال",
    segment: "premium",
    price: 1250,
    compareAt: 1590,
    wholesale: 980,
    wholesaleMinQty: 5,
    bulk: 850,
    stock: 14,
    sold: 120,
    daysAgo: 75,
    images: [pp(38899642), pp(34160661), px(1148957)],
    options: [SIZES, colors("عنابي", "كحلي")],
    specs: [
      ["الخامة", "مخمل"],
      ["القصة", "حورية البحر"],
      ["المناسبة", "سهرة"],
      ["العناية", "تنظيف جاف"],
    ],
  },
  {
    slug: "soft-chiffon-evening-dress",
    sku: "DR-103",
    name: "فستان سهرة شيفون ناعم",
    nameEn: "Soft Chiffon Evening Dress",
    short: "شيفون خفيف بطبقات منسدلة وأكمام ناعمة",
    shortEn: "Light chiffon with flowing layers and soft sleeves",
    description:
      "فستان سهرة من الشيفون الخفيف بطبقات منسدلة تمنح إطلالة ناعمة ومريحة طوال السهرة.\n\nمتوفر بعدة ألوان هادئة، مع حزام خصر قابل للتعديل وقصة تناسب مختلف القوام.",
    descriptionEn:
      "A light chiffon evening dress with flowing layers for a soft, comfortable look all night.\n\nAvailable in calm colours, with an adjustable waist tie and a cut that suits different body types.",
    category: "evening",
    brand: "لمسة",
    segment: "mid",
    price: 420,
    compareAt: 560,
    wholesale: 330,
    bulk: 280,
    stock: 40,
    sold: 260,
    daysAgo: 30,
    images: [pp(28115171), pp(6647650), px(10689371)],
    options: [SIZES, colors("أزرق", "وردي", "أسود")],
    specs: [
      ["الخامة", "شيفون مبطن"],
      ["القصة", "A-Line"],
      ["المناسبة", "سهرة"],
      ["العناية", "غسيل يدوي"],
    ],
  },
  {
    slug: "satin-one-shoulder-dress",
    sku: "DR-104",
    name: "فستان سهرة ساتان بكم واحد",
    nameEn: "One-Shoulder Satin Evening Dress",
    short: "ساتان لامع بتصميم كم واحد عصري",
    shortEn: "Glossy satin with a modern one-shoulder design",
    description:
      "فستان سهرة من الساتان اللامع بتصميم كم واحد يضفي لمسة عصرية أنيقة.\n\nقماش ناعم ينسدل بنعومة مع بطانة كاملة، مناسب لحفلات الخطوبة والمناسبات المسائية.",
    descriptionEn:
      "A glossy satin evening dress with a one-shoulder design for a modern, elegant look.\n\nThe soft fabric drapes beautifully and is fully lined — great for engagement parties and evening events.",
    category: "evening",
    brand: "أنيقة",
    segment: "mid",
    price: 520,
    compareAt: 690,
    wholesale: 410,
    bulk: 350,
    stock: 30,
    sold: 190,
    deal: true,
    daysAgo: 18,
    images: [pp(40674753), pp(40728852), px(11435420)],
    options: [SIZES, colors("أسود", "فضي")],
    specs: [
      ["الخامة", "ساتان مبطن"],
      ["القصة", "مستقيمة"],
      ["المناسبة", "سهرة وخطوبة"],
      ["العناية", "تنظيف جاف"],
    ],
  },

  // ------------------------------------------------------------------- casual
  {
    slug: "embroidered-linen-summer-dress",
    sku: "DR-201",
    name: "فستان صيفي كتان مطرز",
    nameEn: "Embroidered Linen Summer Dress",
    short: "كتان طبيعي مطرز بتفاصيل يدوية",
    shortEn: "Natural linen with hand-embroidered details",
    description:
      "فستان صيفي من الكتان الطبيعي بتطريز يدوي على الصدر والأكمام، مريح ومثالي للأجواء الحارة.\n\nقصة واسعة قليلاً مع أزرار أمامية، يناسب الخروجات اليومية والإجازات.",
    descriptionEn:
      "A summer dress in natural linen with hand embroidery on the bodice and sleeves — breathable and ideal for hot weather.\n\nA slightly loose cut with front buttons, perfect for daily outings and holidays.",
    category: "casual",
    brand: "نسمات",
    segment: "economy",
    price: 149,
    compareAt: 199,
    wholesale: 115,
    bulk: 95,
    stock: 120,
    sold: 640,
    featured: true,
    badge: "الأكثر مبيعاً",
    daysAgo: 25,
    images: [pp(39363709), pp(33616957), px(8619007)],
    options: [SIZES, colors("أبيض", "وردي", "أزرق")],
    specs: [
      ["الخامة", "كتان طبيعي"],
      ["القصة", "واسعة"],
      ["المناسبة", "يومي"],
      ["العناية", "غسيل 30°"],
    ],
  },
  {
    slug: "square-neck-cotton-dress",
    sku: "DR-202",
    name: "فستان قطن بياقة مربعة",
    nameEn: "Square-Neck Cotton Dress",
    short: "قطن ناعم بياقة مربعة وقصة مريحة",
    shortEn: "Soft cotton with a square neckline and a relaxed cut",
    description:
      "فستان من القطن الناعم بياقة مربعة وأكمام قصيرة، يجمع بين البساطة والراحة.\n\nقماش يتنفس ولا يتجعد بسرعة، مناسب للعمل والخروجات النهارية.",
    descriptionEn:
      "A soft cotton dress with a square neckline and short sleeves that blends simplicity with comfort.\n\nBreathable, wrinkle-resistant fabric — ideal for work and daytime outings.",
    category: "casual",
    brand: "نسمات",
    segment: "economy",
    price: 119,
    compareAt: 159,
    wholesale: 92,
    bulk: 78,
    stock: 150,
    sold: 520,
    daysAgo: 55,
    images: [pp(34336110), pp(4219913)],
    options: [SIZES, colors("أبيض", "أسود", "بيج")],
    specs: [
      ["الخامة", "قطن 100%"],
      ["القصة", "مريحة"],
      ["المناسبة", "يومي وعمل"],
      ["العناية", "غسيل 30°"],
    ],
  },
  {
    slug: "floral-midi-dress",
    sku: "DR-203",
    name: "فستان ميدي بطبعة زهور",
    nameEn: "Floral Midi Dress",
    short: "طبعة زهور ناعمة بقصة ميدي أنيقة",
    shortEn: "Soft floral print with an elegant midi cut",
    description:
      "فستان ميدي بطبعة زهور ناعمة وقصة انسيابية تمنح إطلالة أنثوية راقية.\n\nمزود بحزام خصر يحدد القوام، مثالي للمناسبات النهارية والزيارات العائلية.",
    descriptionEn:
      "A midi dress with a soft floral print and a flowing cut for a refined feminine look.\n\nFinished with a waist belt — ideal for daytime events and family visits.",
    category: "casual",
    brand: "أنيقة",
    segment: "mid",
    price: 219,
    compareAt: 289,
    wholesale: 170,
    bulk: 145,
    stock: 80,
    sold: 330,
    deal: true,
    daysAgo: 12,
    images: [pp(20228082), pp(31971137)],
    options: [SIZES, colors("وردي", "أخضر")],
    specs: [
      ["الخامة", "فيسكوز"],
      ["الطول", "ميدي"],
      ["المناسبة", "نهار"],
      ["العناية", "غسيل يدوي"],
    ],
  },
  {
    slug: "long-denim-dress",
    sku: "DR-204",
    name: "فستان جينز طويل",
    nameEn: "Long Denim Dress",
    short: "جينز ناعم بقصة طويلة وأزرار أمامية",
    shortEn: "Soft denim with a long cut and front buttons",
    description:
      "فستان طويل من الجينز الناعم بأزرار أمامية وحزام خصر، عملي وأنيق في آن واحد.\n\nيُنسّق مع الأحذية الرياضية أو الصنادل، ويناسب الإطلالات اليومية شبه الرسمية.",
    descriptionEn:
      "A long dress in soft denim with front buttons and a waist belt — practical and stylish.\n\nPairs well with sneakers or sandals for smart-casual everyday looks.",
    category: "casual",
    brand: "نسمات",
    segment: "mid",
    price: 249,
    compareAt: 329,
    wholesale: 195,
    bulk: 165,
    stock: 60,
    sold: 210,
    daysAgo: 48,
    images: [pp(4219913), pp(20228082)],
    options: [SIZES, colors("أزرق", "أسود")],
    specs: [
      ["الخامة", "جينز ناعم"],
      ["الطول", "طويل"],
      ["المناسبة", "يومي"],
      ["العناية", "غسيل 30°"],
    ],
  },

  // ------------------------------------------------------------------- modest
  {
    slug: "long-sleeve-modest-dress",
    sku: "DR-301",
    name: "فستان محجبات طويل بأكمام",
    nameEn: "Long-Sleeve Modest Dress",
    short: "فستان طويل بأكمام كاملة وقصة محتشمة",
    shortEn: "Full-length dress with long sleeves and a modest cut",
    description:
      "فستان طويل بأكمام كاملة وياقة مرتفعة، مصمم بقصة محتشمة ومريحة تناسب المحجبات.\n\nقماش ناعم غير شفاف بألوان هادئة، مثالي للعمل والجامعات والمناسبات العائلية.",
    descriptionEn:
      "A full-length dress with long sleeves and a high neckline, designed for a modest, comfortable fit.\n\nSoft, opaque fabric in calm colours — ideal for work, university and family occasions.",
    category: "modest",
    brand: "ستر",
    segment: "economy",
    price: 179,
    compareAt: 239,
    wholesale: 140,
    bulk: 118,
    stock: 110,
    sold: 480,
    daysAgo: 36,
    images: [pp(9121976), pp(17290210), px(8619007)],
    options: [SIZES_MODEST, colors("أسود", "بيج", "أخضر")],
    specs: [
      ["الخامة", "كريب ناعم غير شفاف"],
      ["الطول", "طويل"],
      ["الأكمام", "طويلة"],
      ["العناية", "غسيل 30°"],
    ],
  },
  {
    slug: "lace-trimmed-modest-dress",
    sku: "DR-302",
    name: "فستان محجبات مطرز بالدانتيل",
    nameEn: "Lace-Trimmed Modest Dress",
    short: "دانتيل ناعم على الأكمام والصدر",
    shortEn: "Delicate lace on the sleeves and bodice",
    description:
      "فستان محجبات مطرز بالدانتيل الناعم على الأكمام والصدر، يجمع بين الحشمة والأناقة.\n\nيأتي مع حجاب متناسق اللون وقصة طويلة منسدلة، مناسب للمناسبات والأعياد.",
    descriptionEn:
      "A modest dress trimmed with delicate lace on the sleeves and bodice — elegant yet covered.\n\nIncludes a matching hijab and a long flowing cut, suitable for occasions and Eid.",
    category: "modest",
    brand: "ستر",
    segment: "mid",
    price: 299,
    compareAt: 399,
    wholesale: 235,
    bulk: 199,
    stock: 55,
    sold: 260,
    featured: true,
    daysAgo: 20,
    images: [pp(31243871), pp(17290211)],
    options: [SIZES_MODEST, colors("بيج", "أسود", "وردي")],
    specs: [
      ["الخامة", "كريب ودانتيل"],
      ["الملحقات", "حجاب متناسق"],
      ["المناسبة", "مناسبات وأعياد"],
      ["العناية", "غسيل يدوي"],
    ],
  },
  {
    slug: "pleated-modest-dress",
    sku: "DR-303",
    name: "فستان محجبات بليسيه",
    nameEn: "Pleated Modest Dress",
    short: "كسرات بليسيه ناعمة وقصة طويلة",
    shortEn: "Soft pleats with a full-length cut",
    description:
      "فستان محجبات بكسرات البليسيه الناعمة التي تمنح حركة أنيقة مع كل خطوة.\n\nقماش خفيف مبطن بالكامل مع أكمام مريحة، مثالي للإطلالات اليومية الراقية.",
    descriptionEn:
      "A modest dress with soft pleats that move beautifully with every step.\n\nLight, fully lined fabric with comfortable sleeves — great for polished everyday wear.",
    category: "modest",
    brand: "ستر",
    segment: "mid",
    price: 259,
    compareAt: 349,
    wholesale: 205,
    bulk: 175,
    stock: 70,
    sold: 230,
    daysAgo: 60,
    images: [pp(41517594), pp(36895464)],
    options: [SIZES_MODEST, colors("فيروزي", "أسود", "بيج")],
    specs: [
      ["الخامة", "بليسيه مبطن"],
      ["الطول", "طويل"],
      ["المناسبة", "يومي ومناسبات"],
      ["العناية", "غسيل يدوي"],
    ],
  },
  {
    slug: "luxury-velvet-modest-dress",
    sku: "DR-304",
    name: "فستان محجبات مخمل فاخر",
    nameEn: "Luxury Velvet Modest Dress",
    short: "مخمل فاخر بقصة طويلة وتطريز ذهبي",
    shortEn: "Rich velvet with gold embroidery and a long cut",
    description:
      "فستان محجبات من المخمل الفاخر بتطريز ذهبي على الأكمام، إطلالة ملكية للمناسبات.\n\nقصة طويلة مريحة مع بطانة ناعمة، مثالي لحفلات الاستقبال والأعياد.",
    descriptionEn:
      "A modest dress in rich velvet with gold embroidery on the sleeves — a regal look for special occasions.\n\nA comfortable long cut with a soft lining, perfect for receptions and Eid.",
    category: "modest",
    brand: "رويال",
    segment: "premium",
    price: 480,
    compareAt: 640,
    wholesale: 380,
    wholesaleMinQty: 5,
    bulk: 320,
    stock: 22,
    sold: 95,
    daysAgo: 90,
    images: [pp(17290211), pp(31243871), px(1148957)],
    options: [SIZES_MODEST, colors("أسود", "عنابي")],
    specs: [
      ["الخامة", "مخمل مطرز"],
      ["الطول", "طويل"],
      ["المناسبة", "مناسبات وأعياد"],
      ["العناية", "تنظيف جاف"],
    ],
  },

  // ------------------------------------------------------------------- bridal
  {
    slug: "royal-hand-embroidered-bridal-gown",
    sku: "DR-401",
    name: "فستان زفاف ملكي بتطريز يدوي",
    nameEn: "Royal Hand-Embroidered Bridal Gown",
    short: "فستان زفاف بتطريز يدوي وتنورة واسعة",
    shortEn: "Hand-embroidered wedding gown with a full skirt",
    description:
      "فستان زفاف ملكي بتطريز يدوي دقيق على الصدر والأكمام، مع تنورة واسعة من التول الفاخر.\n\nيأتي مع طرحة مطرزة وحقيبة حفظ، ويُنفذ بقصة تناسب طول العروس.",
    descriptionEn:
      "A royal wedding gown with fine hand embroidery on the bodice and sleeves and a full skirt in premium tulle.\n\nSupplied with an embellished veil and a garment bag; the length is tailored to the bride.",
    category: "bridal",
    brand: "عروس",
    segment: "premium",
    price: 4200,
    compareAt: 5500,
    wholesale: 3400,
    wholesaleMinQty: 2,
    bulk: 2950,
    stock: 5,
    sold: 28,
    featured: true,
    daysAgo: 100,
    images: [pp(40720662), pp(28863322), pp(36553762)],
    options: [SIZES_BRIDAL, colors("أبيض", "عاجي")],
    specs: [
      ["الخامة", "تول مطرز يدوياً"],
      ["القصة", "A-Line واسعة"],
      ["الملحقات", "طرحة + حقيبة حفظ"],
      ["العناية", "تنظيف جاف"],
    ],
  },
  {
    slug: "white-tulle-engagement-dress",
    sku: "DR-402",
    name: "فستان خطوبة أبيض بتول",
    nameEn: "White Tulle Engagement Dress",
    short: "فستان خطوبة ناعم بطبقات تول",
    shortEn: "Dreamy layered tulle engagement dress",
    description:
      "فستان خطوبة أبيض بطبقات من التول الناعم وقصة انسيابية حالمة.\n\nمطرز بحبيبات اللؤلؤ على الصدر، مثالي لحفلات الخطوبة والعقد.",
    descriptionEn:
      "A white engagement dress with layers of soft tulle and a dreamy flowing cut.\n\nEmbellished with pearls on the bodice — ideal for engagement celebrations.",
    category: "bridal",
    brand: "عروس",
    segment: "premium",
    price: 1850,
    compareAt: 2400,
    wholesale: 1480,
    wholesaleMinQty: 2,
    bulk: 1290,
    stock: 9,
    sold: 46,
    deal: true,
    daysAgo: 14,
    images: [pp(36553761), pp(28863326), pp(28863325)],
    options: [SIZES_BRIDAL, colors("أبيض", "وردي فاتح")],
    specs: [
      ["الخامة", "تول مطرز باللؤلؤ"],
      ["القصة", "انسيابية"],
      ["المناسبة", "خطوبة"],
      ["العناية", "تنظيف جاف"],
    ],
  },

  // --------------------------------------------------------------------- kids
  {
    slug: "girls-floral-embroidered-dress",
    sku: "DR-501",
    name: "فستان بناتي مطرز بالورود",
    nameEn: "Girls' Floral Embroidered Dress",
    short: "فستان بناتي ناعم بتطريز ورود",
    shortEn: "Soft girls' dress with floral embroidery",
    description:
      "فستان بناتي من القطن الناعم مطرز بالورود على الصدر، مريح وآمن على بشرة الأطفال.\n\nيأتي بألوان مبهجة مع حزام خلفي، مثالي للحفلات المدرسية والأعياد.",
    descriptionEn:
      "A girls' dress in soft cotton with floral embroidery on the bodice — gentle and safe on children's skin.\n\nCheerful colours with a back sash, ideal for school parties and Eid.",
    category: "kids",
    brand: "براعم",
    segment: "economy",
    price: 129,
    compareAt: 169,
    wholesale: 98,
    bulk: 82,
    stock: 90,
    sold: 410,
    daysAgo: 22,
    images: [pp(6894914), pp(37638214)],
    options: [SIZES_KIDS, colors("وردي", "أبيض")],
    specs: [
      ["الخامة", "قطن ناعم"],
      ["الأعمار", "2 – 9 سنوات"],
      ["المناسبة", "حفلات وأعياد"],
      ["العناية", "غسيل 30°"],
    ],
  },
  {
    slug: "girls-party-dress",
    sku: "DR-502",
    name: "فستان سهرة للبنات",
    nameEn: "Girls' Party Dress",
    short: "فستان مناسبات للبنات بطبقة تول",
    shortEn: "Girls' occasion dress with a tulle overlay",
    description:
      "فستان مناسبات للبنات بطبقة تول منسدلة وأكمام قصيرة، أنيق ومريح للحركة.\n\nمتوفر بمقاسات مختلفة مع بطانة قطنية ناعمة، مناسب لحفلات أعياد الميلاد والمناسبات العائلية.",
    descriptionEn:
      "A girls' occasion dress with a flowing tulle overlay and short sleeves — elegant and easy to move in.\n\nAvailable in several sizes with a soft cotton lining, great for birthdays and family events.",
    category: "kids",
    brand: "براعم",
    segment: "mid",
    price: 219,
    compareAt: 289,
    wholesale: 170,
    bulk: 145,
    stock: 45,
    sold: 180,
    daysAgo: 8,
    images: [pp(27487155), pp(17386403)],
    options: [SIZES_KIDS, colors("رمادي", "وردي", "أبيض")],
    specs: [
      ["الخامة", "تول ببطانة قطنية"],
      ["الأعمار", "2 – 9 سنوات"],
      ["المناسبة", "مناسبات"],
      ["العناية", "غسيل يدوي"],
    ],
  },
];

/** Inserts the dress catalogue (categories, products, reviews) for a store. */
export async function seedDressCatalog(storeId: number): Promise<void> {
  const categoryIds = new Map<string, number>();
  for (const category of DRESS_CATEGORIES) {
    const [row] = await db
      .insert(categories)
      .values({ storeId, ...category, icon: "Shirt" })
      .onConflictDoNothing()
      .returning({ id: categories.id });
    if (row) categoryIds.set(category.slug, row.id);
  }

  const now = Date.now();
  for (const [index, item] of DRESS_PRODUCTS.entries()) {
    const categoryId = categoryIds.get(item.category);
    if (!categoryId) continue;

    const productReviews = reviewsForProduct(index + 3, item as unknown as SeedProduct);
    const rating =
      productReviews.reduce((sum, review) => sum + review.rating, 0) /
      Math.max(1, productReviews.length);

    const [inserted] = await db
      .insert(products)
      .values({
        storeId,
        slug: item.slug,
        sku: item.sku,
        name: item.name,
        nameEn: item.nameEn,
        shortDescription: item.short,
        shortDescriptionEn: item.shortEn,
        description: item.description,
        descriptionEn: item.descriptionEn,
        categoryId,
        brand: item.brand,
        segment: item.segment,
        price: item.price,
        compareAtPrice: item.compareAt,
        wholesalePrice: item.wholesale,
        wholesaleMinQty: item.wholesaleMinQty ?? 10,
        bulkPrice: item.bulk,
        bulkMinQty: 50,
        moq: 1,
        stock: item.stock,
        images: item.images,
        options: item.options,
        specs: item.specs.map(([label, value]) => ({ label, value })),
        rating: Math.round(rating * 10) / 10,
        reviewCount: productReviews.length,
        soldCount: item.sold,
        isFeatured: Boolean(item.featured),
        isDeal: Boolean(item.deal),
        isActive: true,
        badge: item.badge ?? null,
        createdAt: new Date(now - item.daysAgo * 86_400_000),
      })
      .onConflictDoNothing()
      .returning({ id: products.id });

    if (!inserted) continue;

    await db.insert(reviews).values(
      productReviews.map((review) => ({
        storeId,
        productId: inserted.id,
        authorName: review.name,
        authorCity: review.city,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        verified: true,
        helpfulCount: (index * 3 + review.daysAgo) % 9,
        createdAt: new Date(now - review.daysAgo * 86_400_000),
      })),
    );
  }
}
