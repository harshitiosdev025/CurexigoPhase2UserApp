const Category = require('../models/Category');
const Product = require('../models/Product');
const Feature = require('../models/Feature');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapCategory(category) {
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    color: category.color,
    isFeatured: category.isFeatured,
    displayOrder: category.displayOrder,
  };
}

function mapProduct(product) {
  const stockAvailable = Boolean(product.inStock && product.stock > 0);

  return {
    id: product._id.toString(),
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand: product.brand,
    category: product.category?.name || null,
    categorySlug: product.category?.slug || null,
    price: product.price,
    mrp: product.mrp,
    discountPercent: product.discountPercent,
    image: product.image,
    rating: product.rating,
    reviewCount: product.reviewCount,
    inStock: stockAvailable,
    stock: product.stock,
    prescriptionRequired: product.prescriptionRequired,
    deliveryTime: product.deliveryTime,
    tags: product.tags,
    isTrending: product.isTrending,
    isEssential: product.isEssential,
    isFeatured: product.isFeatured,
  };
}

function mapFeature(feature) {
  return {
    id: feature._id.toString(),
    title: feature.title,
    subtitle: feature.subtitle,
    iconKey: feature.iconKey,
    color: feature.color,
    displayOrder: feature.displayOrder,
  };
}

exports.getHomeFeed = async (req, res) => {
  try {
    const [categories, trendingProducts, essentialProducts, features] = await Promise.all([
      Category.find({ isFeatured: true }).sort({ displayOrder: 1 }).limit(8),
      Product.find({ isTrending: true })
        .sort({ updatedAt: -1 })
        .limit(8)
        .populate('category', 'name slug'),
      Product.find({ isEssential: true })
        .sort({ updatedAt: -1 })
        .limit(8)
        .populate('category', 'name slug'),
      Feature.find({ isActive: true }).sort({ displayOrder: 1 }),
    ]);

    res.json({
      categories: categories.map(mapCategory),
      trendingProducts: trendingProducts.map(mapProduct),
      essentialProducts: essentialProducts.map(mapProduct),
      features: features.map(mapFeature),
    });
  } catch (error) {
    console.error('Failed to load home feed:', error.message);
    res.status(500).json({ msg: 'Failed to load home feed' });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 });
    res.json({ categories: categories.map(mapCategory) });
  } catch (error) {
    console.error('Failed to load categories:', error.message);
    res.status(500).json({ msg: 'Failed to load categories' });
  }
};

exports.getProducts = async (req, res) => {
  try {
    const { search, category = 'all', trending, essential, featured, prescription, limit } = req.query;
    const filters = {};

    if (category && category !== 'all') {
      const value = String(category).trim();
      const categoryDoc = await Category.findOne({
        $or: [
          { slug: value.toLowerCase() },
          { name: { $regex: new RegExp(`^${escapeRegex(value)}$`, 'i') } },
        ],
      });

      if (!categoryDoc) {
        return res.json({ products: [] });
      }

      filters.category = categoryDoc._id;
    }

    if (search) {
      const pattern = { $regex: new RegExp(escapeRegex(String(search).trim()), 'i') };
      filters.$or = [{ name: pattern }, { brand: pattern }, { tags: pattern }];
    }

    if (trending === 'true') {
      filters.isTrending = true;
    }

    if (essential === 'true') {
      filters.isEssential = true;
    }

    if (featured === 'true') {
      filters.isFeatured = true;
    }

    if (prescription === 'true') {
      filters.prescriptionRequired = true;
    } else if (prescription === 'false') {
      filters.prescriptionRequired = false;
    }

    let query = Product.find(filters).sort({ updatedAt: -1 }).populate('category', 'name slug');

    if (limit) {
      const parsedLimit = Number.parseInt(limit, 10);
      if (!Number.isNaN(parsedLimit) && parsedLimit > 0) {
        query = query.limit(parsedLimit);
      }
    }

    const products = await query;
    res.json({ products: products.map(mapProduct) });
  } catch (error) {
    console.error('Failed to load products:', error.message);
    res.status(500).json({ msg: 'Failed to load products' });
  }
};

exports.getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const normalizedSlug = String(slug || '').trim().toLowerCase();

    if (!normalizedSlug) {
      return res.status(400).json({ msg: 'Product slug is required' });
    }

    const product = await Product.findOne({ slug: normalizedSlug }).populate(
      'category',
      'name slug'
    );

    if (!product) {
      return res.status(404).json({ msg: 'Product not found' });
    }

    const relatedProducts = await Product.find({
      category: product.category?._id,
      _id: { $ne: product._id },
    })
      .sort({ updatedAt: -1 })
      .limit(6)
      .populate('category', 'name slug');

    return res.json({
      product: mapProduct(product),
      relatedProducts: relatedProducts.map(mapProduct),
    });
  } catch (error) {
    console.error('Failed to load product detail:', error.message);
    res.status(500).json({ msg: 'Failed to load product detail' });
  }
};
