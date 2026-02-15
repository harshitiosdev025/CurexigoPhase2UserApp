const Category = require('../models/Category');
const Product = require('../models/Product');
const Feature = require('../models/Feature');

const categorySeed = [
  {
    name: 'Pain Relief',
    slug: 'pain-relief',
    description: 'Tablets, gels and sprays for pain and fever management.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-rose-50',
    isFeatured: true,
    displayOrder: 1,
  },
  {
    name: 'Cold & Cough',
    slug: 'cold-cough',
    description: 'Relief for seasonal flu, congestion and sore throat.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-blue-50',
    isFeatured: true,
    displayOrder: 2,
  },
  {
    name: 'Vitamins',
    slug: 'vitamins',
    description: 'Daily vitamins, minerals and immunity boosters.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-amber-50',
    isFeatured: true,
    displayOrder: 3,
  },
  {
    name: 'Diabetes Care',
    slug: 'diabetes-care',
    description: 'Glucose monitors, strips and diabetic essentials.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-indigo-50',
    isFeatured: true,
    displayOrder: 4,
  },
  {
    name: 'Skin Care',
    slug: 'skin-care',
    description: 'Moisturizers, sunscreen and dermatology products.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-orange-50',
    isFeatured: true,
    displayOrder: 5,
  },
  {
    name: 'First Aid',
    slug: 'first-aid',
    description: 'Bandages, antiseptics and emergency care products.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-emerald-50',
    isFeatured: true,
    displayOrder: 6,
  },
  {
    name: 'Mother & Baby',
    slug: 'mother-baby',
    description: 'Baby care, feeding and maternity wellness products.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-pink-50',
    isFeatured: true,
    displayOrder: 7,
  },
  {
    name: 'Health Devices',
    slug: 'health-devices',
    description: 'Thermometers, oximeters and blood pressure monitors.',
    image:
      '/catalog/category-default.jpg',
    color: 'bg-cyan-50',
    isFeatured: true,
    displayOrder: 8,
  },
];

const productSeed = [
  {
    name: 'Paracetamol 650 Tablet',
    slug: 'paracetamol-650-tablet',
    description: 'Fast relief for fever, headache and body pain.',
    brand: 'CureFast',
    categorySlug: 'pain-relief',
    price: 38,
    mrp: 45,
    discountPercent: 16,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 240,
    prescriptionRequired: false,
    rating: 4.6,
    reviewCount: 324,
    deliveryTime: '25 mins',
    tags: ['fever', 'pain'],
    isTrending: true,
    isEssential: true,
    isFeatured: true,
  },
  {
    name: 'Ibuprofen Pain Relief Gel',
    slug: 'ibuprofen-pain-relief-gel',
    description: 'Topical gel for muscle strains and joint pain.',
    brand: 'Reliva',
    categorySlug: 'pain-relief',
    price: 149,
    mrp: 190,
    discountPercent: 22,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 120,
    prescriptionRequired: false,
    rating: 4.4,
    reviewCount: 141,
    deliveryTime: '30 mins',
    tags: ['joint pain', 'muscle'],
    isTrending: true,
    isEssential: false,
    isFeatured: true,
  },
  {
    name: 'Cough Syrup 100ml',
    slug: 'cough-syrup-100ml',
    description: 'Relieves dry cough and throat irritation.',
    brand: 'BreathSure',
    categorySlug: 'cold-cough',
    price: 118,
    mrp: 145,
    discountPercent: 19,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 180,
    prescriptionRequired: false,
    rating: 4.3,
    reviewCount: 207,
    deliveryTime: '28 mins',
    tags: ['cough', 'throat'],
    isTrending: true,
    isEssential: true,
    isFeatured: true,
  },
  {
    name: 'Cold Relief Capsules',
    slug: 'cold-relief-capsules',
    description: 'Helps with blocked nose and mild flu symptoms.',
    brand: 'NasalEase',
    categorySlug: 'cold-cough',
    price: 95,
    mrp: 120,
    discountPercent: 21,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 140,
    prescriptionRequired: false,
    rating: 4.2,
    reviewCount: 83,
    deliveryTime: '30 mins',
    tags: ['cold', 'flu'],
    isTrending: false,
    isEssential: true,
    isFeatured: false,
  },
  {
    name: 'Vitamin C + Zinc Tablets',
    slug: 'vitamin-c-zinc-tablets',
    description: 'Daily immunity support with antioxidant boost.',
    brand: 'NutriLife',
    categorySlug: 'vitamins',
    price: 299,
    mrp: 399,
    discountPercent: 25,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 220,
    prescriptionRequired: false,
    rating: 4.7,
    reviewCount: 412,
    deliveryTime: '22 mins',
    tags: ['immunity', 'vitamin'],
    isTrending: true,
    isEssential: true,
    isFeatured: true,
  },
  {
    name: 'Omega 3 Capsules',
    slug: 'omega-3-capsules',
    description: 'Supports heart, brain and joint health.',
    brand: 'HeartWise',
    categorySlug: 'vitamins',
    price: 459,
    mrp: 560,
    discountPercent: 18,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 160,
    prescriptionRequired: false,
    rating: 4.5,
    reviewCount: 145,
    deliveryTime: '32 mins',
    tags: ['supplement', 'heart'],
    isTrending: false,
    isEssential: false,
    isFeatured: false,
  },
  {
    name: 'Glucometer Starter Kit',
    slug: 'glucometer-starter-kit',
    description: 'Smart glucose meter with strips and lancets.',
    brand: 'GlucoTrack',
    categorySlug: 'diabetes-care',
    price: 999,
    mrp: 1299,
    discountPercent: 23,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 52,
    prescriptionRequired: false,
    rating: 4.6,
    reviewCount: 88,
    deliveryTime: '35 mins',
    tags: ['diabetes', 'device'],
    isTrending: true,
    isEssential: false,
    isFeatured: true,
  },
  {
    name: 'Blood Glucose Test Strips (50)',
    slug: 'blood-glucose-test-strips-50',
    description: 'Accurate strips for daily glucose monitoring.',
    brand: 'GlucoTrack',
    categorySlug: 'diabetes-care',
    price: 649,
    mrp: 740,
    discountPercent: 12,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 96,
    prescriptionRequired: false,
    rating: 4.4,
    reviewCount: 59,
    deliveryTime: '30 mins',
    tags: ['diabetes', 'strips'],
    isTrending: false,
    isEssential: true,
    isFeatured: false,
  },
  {
    name: 'SPF 50 Sunscreen Gel',
    slug: 'spf-50-sunscreen-gel',
    description: 'Broad spectrum UV protection for oily skin.',
    brand: 'DermaLeaf',
    categorySlug: 'skin-care',
    price: 399,
    mrp: 499,
    discountPercent: 20,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 134,
    prescriptionRequired: false,
    rating: 4.5,
    reviewCount: 241,
    deliveryTime: '24 mins',
    tags: ['skin', 'sunscreen'],
    isTrending: true,
    isEssential: false,
    isFeatured: true,
  },
  {
    name: 'Hydrating Face Wash',
    slug: 'hydrating-face-wash',
    description: 'Soap-free cleanser for daily skin hydration.',
    brand: 'DermaLeaf',
    categorySlug: 'skin-care',
    price: 249,
    mrp: 320,
    discountPercent: 22,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 170,
    prescriptionRequired: false,
    rating: 4.3,
    reviewCount: 178,
    deliveryTime: '26 mins',
    tags: ['face wash', 'skin'],
    isTrending: true,
    isEssential: false,
    isFeatured: false,
  },
  {
    name: 'Antiseptic Solution',
    slug: 'antiseptic-solution',
    description: 'For first aid wound cleaning and hygiene.',
    brand: 'SafeCare',
    categorySlug: 'first-aid',
    price: 95,
    mrp: 120,
    discountPercent: 21,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 190,
    prescriptionRequired: false,
    rating: 4.4,
    reviewCount: 266,
    deliveryTime: '20 mins',
    tags: ['first aid', 'wound care'],
    isTrending: false,
    isEssential: true,
    isFeatured: false,
  },
  {
    name: 'Elastic Crepe Bandage',
    slug: 'elastic-crepe-bandage',
    description: 'Stretchable support bandage for sprains and swelling.',
    brand: 'SafeCare',
    categorySlug: 'first-aid',
    price: 79,
    mrp: 99,
    discountPercent: 20,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 210,
    prescriptionRequired: false,
    rating: 4.1,
    reviewCount: 65,
    deliveryTime: '27 mins',
    tags: ['sprain', 'support'],
    isTrending: false,
    isEssential: true,
    isFeatured: false,
  },
  {
    name: 'Baby Diaper Pants (M)',
    slug: 'baby-diaper-pants-m',
    description: 'Soft and absorbent diaper pants for babies.',
    brand: 'TinyNest',
    categorySlug: 'mother-baby',
    price: 599,
    mrp: 699,
    discountPercent: 14,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 100,
    prescriptionRequired: false,
    rating: 4.5,
    reviewCount: 94,
    deliveryTime: '30 mins',
    tags: ['baby', 'diapers'],
    isTrending: false,
    isEssential: false,
    isFeatured: false,
  },
  {
    name: 'Digital Thermometer',
    slug: 'digital-thermometer',
    description: 'Quick temperature checks with clear digital display.',
    brand: 'MedTech',
    categorySlug: 'health-devices',
    price: 349,
    mrp: 420,
    discountPercent: 17,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 86,
    prescriptionRequired: false,
    rating: 4.6,
    reviewCount: 137,
    deliveryTime: '29 mins',
    tags: ['thermometer', 'device'],
    isTrending: true,
    isEssential: true,
    isFeatured: true,
  },
  {
    name: 'Pulse Oximeter',
    slug: 'pulse-oximeter',
    description: 'Monitor blood oxygen and pulse in seconds.',
    brand: 'MedTech',
    categorySlug: 'health-devices',
    price: 899,
    mrp: 1099,
    discountPercent: 18,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 48,
    prescriptionRequired: false,
    rating: 4.7,
    reviewCount: 119,
    deliveryTime: '35 mins',
    tags: ['oximeter', 'device'],
    isTrending: true,
    isEssential: false,
    isFeatured: true,
  },
  {
    name: 'Augmentin 625 Tablet',
    slug: 'augmentin-625-tablet',
    description: 'Antibiotic medicine. Use only with valid prescription.',
    brand: 'MediPrime',
    categorySlug: 'cold-cough',
    price: 178,
    mrp: 220,
    discountPercent: 19,
    image:
      '/catalog/product-default.jpg',
    inStock: true,
    stock: 70,
    prescriptionRequired: true,
    rating: 4.2,
    reviewCount: 47,
    deliveryTime: '40 mins',
    tags: ['antibiotic', 'prescription'],
    isTrending: false,
    isEssential: false,
    isFeatured: false,
  },
];

const featureSeed = [
  {
    title: '30 Min Delivery',
    subtitle: 'Express medicine delivery in your area.',
    iconKey: 'Zap',
    color: 'bg-emerald-50 text-emerald-700',
    displayOrder: 1,
    isActive: true,
  },
  {
    title: 'Licensed Pharmacies',
    subtitle: 'Sourced only from verified pharmacy partners.',
    iconKey: 'ShieldCheck',
    color: 'bg-blue-50 text-blue-700',
    displayOrder: 2,
    isActive: true,
  },
  {
    title: 'Best Price Promise',
    subtitle: 'Competitive prices with regular discounts.',
    iconKey: 'BadgePercent',
    color: 'bg-amber-50 text-amber-700',
    displayOrder: 3,
    isActive: true,
  },
  {
    title: '24x7 Pharmacist Help',
    subtitle: 'Chat with experts for medicine guidance.',
    iconKey: 'MessageSquareHeart',
    color: 'bg-violet-50 text-violet-700',
    displayOrder: 4,
    isActive: true,
  },
];

function isDefaultCatalogImage(image) {
  return (
    !image ||
    image === '/catalog/category-default.jpg' ||
    image === '/catalog/product-default.jpg'
  );
}

function resolveCategorySeedImage(category) {
  if (!isDefaultCatalogImage(category.image)) {
    return category.image;
  }

  return `https://picsum.photos/seed/curexigo-category-${category.slug}/720/720`;
}

function resolveProductSeedImage(product) {
  if (!isDefaultCatalogImage(product.image)) {
    return product.image;
  }

  return `https://picsum.photos/seed/curexigo-product-${product.slug}/960/720`;
}

async function upsertCategories() {
  const categoryIdsBySlug = {};

  for (const category of categorySeed) {
    const resolvedImage = resolveCategorySeedImage(category);

    const doc = await Category.findOneAndUpdate(
      { slug: category.slug },
      { $set: { ...category, image: resolvedImage } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    categoryIdsBySlug[category.slug] = doc._id;
  }

  return categoryIdsBySlug;
}

async function upsertProducts(categoryIdsBySlug) {
  for (const product of productSeed) {
    const categoryId = categoryIdsBySlug[product.categorySlug];
    if (!categoryId) {
      continue;
    }

    const resolvedImage = resolveProductSeedImage(product);

    const doc = {
      ...product,
      category: categoryId,
      image: resolvedImage,
    };

    delete doc.categorySlug;

    await Product.findOneAndUpdate(
      { slug: product.slug },
      { $set: doc },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  }
}

async function upsertFeatures() {
  for (const feature of featureSeed) {
    await Feature.findOneAndUpdate(
      { title: feature.title },
      { $set: feature },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  }
}

async function seedCatalogData() {
  const categoryIdsBySlug = await upsertCategories();
  await upsertProducts(categoryIdsBySlug);
  await upsertFeatures();
}

module.exports = {
  seedCatalogData,
};
