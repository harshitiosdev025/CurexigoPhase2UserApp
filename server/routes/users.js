const express = require('express');
const auth = require('../middleware/auth');
const {
  getCurrentUser,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  updateMyLocation,
} = require('../controllers/userController');

const router = express.Router();

router.get('/me', auth, getCurrentUser);
router.patch('/me/location', auth, updateMyLocation);
router.get('/addresses', auth, getAddresses);
router.post('/addresses', auth, addAddress);
router.patch('/addresses/:addressId', auth, updateAddress);
router.delete('/addresses/:addressId', auth, deleteAddress);
router.patch('/addresses/:addressId/default', auth, setDefaultAddress);

module.exports = router;
