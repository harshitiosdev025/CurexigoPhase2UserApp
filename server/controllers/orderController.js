const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const DELIVERY_FEE_THRESHOLD = 499;
const DEFAULT_DELIVERY_FEE = 20;
const PLATFORM_FEE = 5;
const ALLOWED_PAYMENT_METHODS = new Set([
  'upi',
  'card',
  'netbanking',
  'wallet',
  'cod',
]);
const ALLOWED_ORDER_STATUSES = new Set([
  'placed',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
]);
const RIDER_APP_KEY = process.env.RIDER_APP_KEY || 'curexigo-rider-key';

function generateOrderNumber() {
  const timestamp = Date.now().toString().slice(-8);
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CX-${timestamp}${randomPart}`;
}

function normalizePositiveNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return null;
  }

  return numericValue;
}

function normalizeCoordinate(value, min, max) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue < min || numericValue > max) {
    return Number.NaN;
  }

  return Number(numericValue.toFixed(6));
}

function buildAddressLabel(address) {
  return [
    address.line1,
    address.line2,
    address.landmark,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ]
    .filter(Boolean)
    .join(', ');
}

function extractRiderCoordinates(payload = {}) {
  const latitude = normalizeCoordinate(
    payload?.riderLocation?.lat ??
      payload?.riderLocation?.latitude ??
      payload?.rider?.lat ??
      payload?.rider?.latitude ??
      payload?.riderLat ??
      payload?.riderLatitude ??
      payload?.lat ??
      payload?.latitude,
    -90,
    90
  );
  const longitude = normalizeCoordinate(
    payload?.riderLocation?.lng ??
      payload?.riderLocation?.longitude ??
      payload?.riderLocation?.long ??
      payload?.rider?.lng ??
      payload?.rider?.longitude ??
      payload?.rider?.long ??
      payload?.riderLng ??
      payload?.riderLong ??
      payload?.riderLongitude ??
      payload?.lng ??
      payload?.long ??
      payload?.longitude,
    -180,
    180
  );

  const latitudeProvided =
    payload?.riderLocation !== undefined ||
    payload?.rider !== undefined ||
    payload?.riderLat !== undefined ||
    payload?.riderLatitude !== undefined ||
    payload?.lat !== undefined ||
    payload?.latitude !== undefined;
  const longitudeProvided =
    payload?.riderLocation !== undefined ||
    payload?.rider !== undefined ||
    payload?.riderLng !== undefined ||
    payload?.riderLong !== undefined ||
    payload?.riderLongitude !== undefined ||
    payload?.lng !== undefined ||
    payload?.long !== undefined ||
    payload?.longitude !== undefined;

  return {
    latitude,
    longitude,
    wasProvided: latitudeProvided || longitudeProvided,
  };
}

function resolveFallbackEta(status, createdAt) {
  const normalizedStatus = String(status || '').toLowerCase();
  if (normalizedStatus === 'cancelled' || normalizedStatus === 'delivered') {
    return 0;
  }

  const baseByStatus = {
    placed: 34,
    confirmed: 28,
    packed: 18,
    out_for_delivery: 12,
  };
  const base = baseByStatus[normalizedStatus] || 25;

  const placedAt = createdAt ? new Date(createdAt).getTime() : null;
  if (!placedAt || Number.isNaN(placedAt)) {
    return base;
  }

  const elapsedMinutes = Math.max(0, (Date.now() - placedAt) / 60000);
  return Math.max(5, Math.round(base - elapsedMinutes * 0.25));
}

async function findOrderByIdentifier(orderId) {
  const normalizedOrderId = String(orderId || '').trim();
  if (!normalizedOrderId) {
    return null;
  }

  if (mongoose.Types.ObjectId.isValid(normalizedOrderId)) {
    const orderById = await Order.findById(normalizedOrderId);
    if (orderById) {
      return orderById;
    }
  }

  return Order.findOne({
    orderNumber: {
      $regex: new RegExp(`^${normalizedOrderId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    },
  });
}

function mapOrder(order, options = {}) {
  const { includePrescriptionDataUrl = false } = options;
  const trackingRiderLat = normalizeCoordinate(order.tracking?.riderLocation?.lat, -90, 90);
  const trackingRiderLng = normalizeCoordinate(order.tracking?.riderLocation?.lng, -180, 180);
  const rootRiderLat = normalizeCoordinate(order.riderLatitude, -90, 90);
  const rootRiderLng = normalizeCoordinate(order.riderLongitude, -180, 180);

  const resolvedRiderLat =
    !Number.isNaN(trackingRiderLat) && trackingRiderLat !== null
      ? trackingRiderLat
      : !Number.isNaN(rootRiderLat) && rootRiderLat !== null
        ? rootRiderLat
        : null;
  const resolvedRiderLng =
    !Number.isNaN(trackingRiderLng) && trackingRiderLng !== null
      ? trackingRiderLng
      : !Number.isNaN(rootRiderLng) && rootRiderLng !== null
        ? rootRiderLng
        : null;
  const riderLocation =
    resolvedRiderLat !== null && resolvedRiderLng !== null
      ? {
          lat: resolvedRiderLat,
          lng: resolvedRiderLng,
          updatedAt:
            order.tracking?.riderLocation?.updatedAt ||
            order.riderLocationUpdatedAt ||
            null,
        }
      : null;

  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    userId: order.user.toString(),
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    itemTotal: order.itemTotal,
    deliveryFee: order.deliveryFee,
    platformFee: order.platformFee,
    grandTotal: order.grandTotal,
    items: order.items.map((item) => ({
      productId: item.product.toString(),
      name: item.name,
      slug: item.slug,
      brand: item.brand,
      image: item.image,
      category: item.category,
      categorySlug: item.categorySlug,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      prescriptionRequired: Boolean(item.prescriptionRequired),
    })),
    shippingAddress: order.shippingAddress,
    prescription: {
      required: Boolean(order.prescription?.required),
      fileName: order.prescription?.fileName || '',
      mimeType: order.prescription?.mimeType || '',
      dataUrl: includePrescriptionDataUrl ? order.prescription?.dataUrl || '' : '',
      uploadedAt: order.prescription?.uploadedAt || null,
    },
    tracking: {
      riderName: order.tracking?.riderName || '',
      riderPhone: order.tracking?.riderPhone || '',
      riderVehicle: order.tracking?.riderVehicle || '',
      etaMinutes:
        normalizePositiveNumber(order.tracking?.etaMinutes) ??
        resolveFallbackEta(order.status, order.createdAt),
      riderLocation,
    },
    riderLatitude: resolvedRiderLat,
    riderLongitude: resolvedRiderLng,
    riderLocationUpdatedAt:
      order.tracking?.riderLocation?.updatedAt ||
      order.riderLocationUpdatedAt ||
      null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

exports.createOrder = async (req, res) => {
  try {
    const {
      items = [],
      addressId,
      paymentMethod,
      prescription,
      userLocation,
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ msg: 'At least one item is required to place order' });
    }

    if (!ALLOWED_PAYMENT_METHODS.has(String(paymentMethod || '').toLowerCase())) {
      return res.status(400).json({ msg: 'Please select a valid payment method' });
    }

    if (!addressId || !mongoose.Types.ObjectId.isValid(addressId)) {
      return res.status(400).json({ msg: 'Please select a valid delivery address' });
    }

    const user = await User.findById(req.user.id).select(
      'addresses lastKnownLocation latitude longitude'
    );
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const selectedAddress = user.addresses.id(addressId);
    if (!selectedAddress) {
      return res.status(400).json({ msg: 'Selected address does not exist' });
    }

    const payloadLatitude = normalizeCoordinate(
      userLocation?.latitude ?? userLocation?.lat,
      -90,
      90
    );
    const payloadLongitude = normalizeCoordinate(
      userLocation?.longitude ?? userLocation?.lng,
      -180,
      180
    );

    if (Number.isNaN(payloadLatitude) || Number.isNaN(payloadLongitude)) {
      return res.status(400).json({ msg: 'Invalid user location coordinates' });
    }

    const hasPayloadCoords =
      payloadLatitude !== null && payloadLongitude !== null;
    const selectedAddressLatitude = normalizeCoordinate(
      selectedAddress.latitude,
      -90,
      90
    );
    const selectedAddressLongitude = normalizeCoordinate(
      selectedAddress.longitude,
      -180,
      180
    );
    const hasAddressCoords =
      selectedAddressLatitude !== null && selectedAddressLongitude !== null;
    const lastKnownLatitude = normalizeCoordinate(user.lastKnownLocation?.latitude, -90, 90);
    const lastKnownLongitude = normalizeCoordinate(user.lastKnownLocation?.longitude, -180, 180);
    const hasLastKnownCoords =
      lastKnownLatitude !== null &&
      lastKnownLongitude !== null &&
      !Number.isNaN(lastKnownLatitude) &&
      !Number.isNaN(lastKnownLongitude);

    const shippingLatitude = hasAddressCoords
      ? selectedAddressLatitude
      : hasPayloadCoords
        ? payloadLatitude
        : hasLastKnownCoords
          ? lastKnownLatitude
        : null;
    const shippingLongitude = hasAddressCoords
      ? selectedAddressLongitude
      : hasPayloadCoords
        ? payloadLongitude
        : hasLastKnownCoords
          ? lastKnownLongitude
        : null;

    if (!hasAddressCoords && hasPayloadCoords) {
      selectedAddress.latitude = payloadLatitude;
      selectedAddress.longitude = payloadLongitude;
    }

    if (shippingLatitude !== null && shippingLongitude !== null) {
      user.lastKnownLocation = {
        latitude: shippingLatitude,
        longitude: shippingLongitude,
        address:
          String(userLocation?.address || '').trim() ||
          buildAddressLabel(selectedAddress),
        updatedAt: new Date(),
      };
      user.latitude = shippingLatitude;
      user.longitude = shippingLongitude;
    }

    const normalizedItems = items.map((item) => ({
      productId: String(item.productId || item.id || '').trim(),
      quantity: Number.parseInt(item.quantity, 10),
    }));

    const invalidItem = normalizedItems.find(
      (item) =>
        !item.productId ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        Number.isNaN(item.quantity) ||
        item.quantity < 1
    );

    if (invalidItem) {
      return res.status(400).json({ msg: 'Invalid product items in order request' });
    }

    const productIds = [...new Set(normalizedItems.map((item) => item.productId))];
    const products = await Product.find({ _id: { $in: productIds } }).populate(
      'category',
      'name slug'
    );

    if (products.length !== productIds.length) {
      return res.status(400).json({ msg: 'One or more products are no longer available' });
    }

    const productsById = new Map(products.map((product) => [product._id.toString(), product]));

    let itemTotal = 0;
    let requiresPrescription = false;

    const orderItems = normalizedItems.map((item) => {
      const product = productsById.get(item.productId);
      if (!product) {
        throw new Error('Product not found while building order');
      }

      if (!product.inStock || product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      const unitPrice = Number(product.price);
      const lineTotal = unitPrice * item.quantity;
      itemTotal += lineTotal;
      if (product.prescriptionRequired) {
        requiresPrescription = true;
      }

      return {
        product: product._id,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        image: product.image,
        category: product.category?.name || '',
        categorySlug: product.category?.slug || '',
        quantity: item.quantity,
        unitPrice,
        lineTotal,
        prescriptionRequired: Boolean(product.prescriptionRequired),
      };
    });

    if (requiresPrescription) {
      if (!prescription || !prescription.dataUrl) {
        return res.status(400).json({
          msg: 'Prescription upload is required for one or more items',
        });
      }
    }

    const deliveryFee = itemTotal > DELIVERY_FEE_THRESHOLD ? 0 : DEFAULT_DELIVERY_FEE;
    const grandTotal = itemTotal + deliveryFee + PLATFORM_FEE;

    const orderDoc = new Order({
      orderNumber: generateOrderNumber(),
      user: req.user.id,
      items: orderItems,
      itemTotal,
      deliveryFee,
      platformFee: PLATFORM_FEE,
      grandTotal,
      paymentMethod: String(paymentMethod).toLowerCase(),
      shippingAddress: {
        addressId: selectedAddress._id,
        label: selectedAddress.label,
        recipientName: selectedAddress.recipientName,
        phone: selectedAddress.phone,
        line1: selectedAddress.line1,
        line2: selectedAddress.line2,
        landmark: selectedAddress.landmark,
        city: selectedAddress.city,
        state: selectedAddress.state,
        postalCode: selectedAddress.postalCode,
        country: selectedAddress.country,
        latitude: shippingLatitude,
        longitude: shippingLongitude,
      },
      prescription: {
        required: requiresPrescription,
        fileName: prescription?.fileName || '',
        mimeType: prescription?.mimeType || '',
        dataUrl: requiresPrescription ? prescription?.dataUrl || '' : '',
        uploadedAt: requiresPrescription ? new Date() : null,
      },
      tracking: {
        etaMinutes: 34,
        riderLocation: {
          lat: null,
          lng: null,
          updatedAt: null,
        },
      },
      riderLatitude: null,
      riderLongitude: null,
      riderLocationUpdatedAt: null,
    });

    await user.save();
    const savedOrder = await orderDoc.save();

    for (const item of normalizedItems) {
      const product = productsById.get(item.productId);
      const updatedStock = Math.max(0, product.stock - item.quantity);

      await Product.updateOne(
        { _id: product._id },
        {
          $set: {
            stock: updatedStock,
            inStock: updatedStock > 0,
          },
        }
      );
    }

    return res.status(201).json({ order: mapOrder(savedOrder, { includePrescriptionDataUrl: true }) });
  } catch (error) {
    console.error('Failed to create order:', error.message);

    if (String(error.message || '').startsWith('Insufficient stock')) {
      return res.status(400).json({ msg: error.message });
    }

    return res.status(500).json({ msg: 'Failed to place order' });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({ orders: orders.map(mapOrder) });
  } catch (error) {
    console.error('Failed to load orders:', error.message);
    return res.status(500).json({ msg: 'Failed to load orders' });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const normalizedOrderId = String(orderId || '').trim();
    if (!normalizedOrderId) {
      return res.status(400).json({ msg: 'Invalid order id' });
    }

    const order = await findOrderByIdentifier(normalizedOrderId);

    if (!order || order.user.toString() !== req.user.id) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: true }) });
  } catch (error) {
    console.error('Failed to load order:', error.message);
    return res.status(500).json({ msg: 'Failed to load order' });
  }
};

exports.updateOrderTracking = async (req, res) => {
  try {
    const riderAppKey = String(req.get('x-rider-app-key') || '').trim();
    if (!riderAppKey || riderAppKey !== RIDER_APP_KEY) {
      return res.status(401).json({ msg: 'Unauthorized rider app request' });
    }

    const order = await findOrderByIdentifier(req.params.orderId);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    const { status, etaMinutes, riderName, riderPhone, riderVehicle } = req.body || {};

    if (status !== undefined) {
      const normalizedStatus = String(status || '').toLowerCase();
      if (!ALLOWED_ORDER_STATUSES.has(normalizedStatus)) {
        return res.status(400).json({ msg: 'Invalid order status update' });
      }
      order.status = normalizedStatus;
    }

    if (etaMinutes !== undefined) {
      const parsedEta = normalizePositiveNumber(etaMinutes);
      if (parsedEta === null) {
        return res.status(400).json({ msg: 'Invalid ETA value' });
      }
      order.tracking.etaMinutes = parsedEta;
    }

    if (riderName !== undefined) {
      order.tracking.riderName = String(riderName || '').trim();
    }

    if (riderPhone !== undefined) {
      order.tracking.riderPhone = String(riderPhone || '').trim();
    }

    if (riderVehicle !== undefined) {
      order.tracking.riderVehicle = String(riderVehicle || '').trim();
    }

    const riderCoordinates = extractRiderCoordinates(req.body || {});
    if (riderCoordinates.wasProvided) {
      const lat = riderCoordinates.latitude;
      const lng = riderCoordinates.longitude;
      if (
        Number.isNaN(lat) ||
        Number.isNaN(lng) ||
        lat === null ||
        lng === null
      ) {
        return res.status(400).json({ msg: 'Invalid rider location' });
      }

      order.tracking.riderLocation = {
        lat,
        lng,
        updatedAt: new Date(),
      };
      order.riderLatitude = lat;
      order.riderLongitude = lng;
      order.riderLocationUpdatedAt = new Date();

      if (status === undefined && !['delivered', 'cancelled'].includes(order.status)) {
        order.status = 'out_for_delivery';
      }
    }

    await order.save();

    const userLatitude = normalizeCoordinate(order.shippingAddress?.latitude, -90, 90);
    const userLongitude = normalizeCoordinate(order.shippingAddress?.longitude, -180, 180);
    if (
      userLatitude !== null &&
      userLongitude !== null &&
      !Number.isNaN(userLatitude) &&
      !Number.isNaN(userLongitude)
    ) {
      await User.updateOne(
        { _id: order.user },
        {
          $set: {
            lastKnownLocation: {
              latitude: userLatitude,
              longitude: userLongitude,
              address: buildAddressLabel(order.shippingAddress || {}),
              updatedAt: new Date(),
            },
            latitude: userLatitude,
            longitude: userLongitude,
          },
        }
      );
    }

    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: false }) });
  } catch (error) {
    console.error('Failed to update order tracking:', error.message);
    return res.status(500).json({ msg: 'Failed to update order tracking' });
  }
};
