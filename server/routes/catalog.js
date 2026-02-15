const express = require('express');
const {
  getHomeFeed,
  getCategories,
  getProducts,
  getProductBySlug,
} = require('../controllers/catalogController');

const router = express.Router();

router.get('/home', getHomeFeed);
router.get('/categories', getCategories);
router.get('/products', getProducts);
router.get('/products/:slug', getProductBySlug);

module.exports = router;
