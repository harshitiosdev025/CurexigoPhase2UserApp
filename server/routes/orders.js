const express = require('express');
const auth = require('../middleware/auth');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderTracking,
} = require('../controllers/orderController');

const router = express.Router();

router.post('/', auth, createOrder);
router.get('/my', auth, getMyOrders);
router.patch('/:orderId/tracking', updateOrderTracking);
router.get('/:orderId', auth, getOrderById);

module.exports = router;
