const express = require('express');
const auth = require('../middleware/auth');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getRiderAvailableOrders,
  getRiderAssignedOrders,
  getRiderBranches,
  acceptOrderByRider,
  collectOrderFromBranch,
  startOrderDelivery,
  completeOrderDelivery,
  updateOrderTracking,
} = require('../controllers/orderController');

const router = express.Router();

router.post('/', auth, createOrder);
router.get('/my', auth, getMyOrders);
router.get('/rider/available', getRiderAvailableOrders);
router.get('/rider/assigned', getRiderAssignedOrders);
router.get('/rider/branches', getRiderBranches);
router.post('/:orderId/rider/accept', acceptOrderByRider);
router.post('/:orderId/rider/collect', collectOrderFromBranch);
router.post('/:orderId/rider/start', startOrderDelivery);
router.post('/:orderId/rider/complete', completeOrderDelivery);
router.patch('/:orderId/tracking', updateOrderTracking);
router.get('/:orderId', auth, getOrderById);

module.exports = router;
