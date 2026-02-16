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
const RIDER_ASSIGNABLE_STATUSES = new Set(['placed', 'confirmed', 'packed']);
const TERMINAL_ORDER_STATUSES = new Set(['delivered', 'cancelled']);
const AUTHORIZED_BRANCHES = [
  {
    id: 'BR-DEL-001',
    name: 'Curexigo Authorized Branch - Connaught Place',
    address: 'Connaught Place, New Delhi',
    latitude: 28.6315,
    longitude: 77.2167,
  },
  {
    id: 'BR-MUM-002',
    name: 'Curexigo Authorized Branch - Andheri East',
    address: 'Andheri East, Mumbai',
    latitude: 19.1136,
    longitude: 72.8697,
  },
  {
    id: 'BR-BLR-003',
    name: 'Curexigo Authorized Branch - Indiranagar',
    address: 'Indiranagar, Bengaluru',
    latitude: 12.9784,
    longitude: 77.6408,
  },
  {
    id: 'BR-HYD-004',
    name: 'Curexigo Authorized Branch - Banjara Hills',
    address: 'Banjara Hills, Hyderabad',
    latitude: 17.4125,
    longitude: 78.4483,
  },
  {
    id: 'BR-PUN-005',
    name: 'Curexigo Authorized Branch - Shivaji Nagar',
    address: 'Shivaji Nagar, Pune',
    latitude: 18.5308,
    longitude: 73.8474,
  },
  {
    id: 'BR-KOL-006',
    name: 'Curexigo Authorized Branch - Salt Lake',
    address: 'Salt Lake, Kolkata',
    latitude: 22.5726,
    longitude: 88.4231,
  },
];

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

function toRadians(value) {
  return (Number(value) * Math.PI) / 180;
}

function calculateDistanceInKm(latA, lngA, latB, lngB) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(latB - latA);
  const dLng = toRadians(lngB - lngA);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const haversine =
    sinLat * sinLat +
    Math.cos(toRadians(latA)) * Math.cos(toRadians(latB)) * sinLng * sinLng;
  const centralAngle = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return earthRadiusKm * centralAngle;
}

function getNearestBranchForOrder(order, riderCoordinates = {}) {
  if (AUTHORIZED_BRANCHES.length === 0) {
    return null;
  }

  const shippingLatitude = normalizeCoordinate(order?.shippingAddress?.latitude, -90, 90);
  const shippingLongitude = normalizeCoordinate(order?.shippingAddress?.longitude, -180, 180);
  const riderLatitude = normalizeCoordinate(riderCoordinates.latitude, -90, 90);
  const riderLongitude = normalizeCoordinate(riderCoordinates.longitude, -180, 180);

  const hasShippingCoords =
    shippingLatitude !== null &&
    shippingLongitude !== null &&
    !Number.isNaN(shippingLatitude) &&
    !Number.isNaN(shippingLongitude);
  const hasRiderCoords =
    riderLatitude !== null &&
    riderLongitude !== null &&
    !Number.isNaN(riderLatitude) &&
    !Number.isNaN(riderLongitude);

  const baseLat = hasShippingCoords ? shippingLatitude : hasRiderCoords ? riderLatitude : null;
  const baseLng = hasShippingCoords ? shippingLongitude : hasRiderCoords ? riderLongitude : null;

  let nearestBranch = AUTHORIZED_BRANCHES[0];
  let nearestDistance = null;

  if (baseLat !== null && baseLng !== null) {
    for (const branch of AUTHORIZED_BRANCHES) {
      const distance = calculateDistanceInKm(baseLat, baseLng, branch.latitude, branch.longitude);
      if (nearestDistance === null || distance < nearestDistance) {
        nearestDistance = distance;
        nearestBranch = branch;
      }
    }
  }

  return {
    ...nearestBranch,
    distanceKm:
      nearestDistance === null || Number.isNaN(nearestDistance)
        ? null
        : Number(nearestDistance.toFixed(2)),
  };
}

function ensureRiderAppAuthorization(req, res) {
  const riderAppKey = String(req.get('x-rider-app-key') || '').trim();
  if (!riderAppKey || riderAppKey !== RIDER_APP_KEY) {
    res.status(401).json({ msg: 'Unauthorized rider app request' });
    return false;
  }

  return true;
}

function emitOrderSocketUpdate(req, order, options = {}) {
  const { eventName = 'order:updated' } = options;
  const io = req?.app?.get('io');
  if (!io || !order) {
    return;
  }

  const payload = mapOrder(order, { includePrescriptionDataUrl: false });
  const orderRoom = `order:${payload.id}`;

  io.to(orderRoom).emit('order:updated', payload);
  io.to('riders').emit('order:updated', payload);
  if (payload.tracking?.riderId) {
    io.to(`rider:${payload.tracking.riderId}`).emit('order:updated', payload);
  }

  if (eventName !== 'order:updated') {
    io.to('riders').emit(eventName, payload);
  }
}

async function syncUserLocationFromOrder(order) {
  const userLatitude = normalizeCoordinate(order?.shippingAddress?.latitude, -90, 90);
  const userLongitude = normalizeCoordinate(order?.shippingAddress?.longitude, -180, 180);

  if (
    userLatitude === null ||
    userLongitude === null ||
    Number.isNaN(userLatitude) ||
    Number.isNaN(userLongitude)
  ) {
    return;
  }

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
      riderId: order.tracking?.riderId || '',
      riderName: order.tracking?.riderName || '',
      riderPhone: order.tracking?.riderPhone || '',
      riderVehicle: order.tracking?.riderVehicle || '',
      acceptedAt: order.tracking?.acceptedAt || null,
      branchId: order.tracking?.branchId || '',
      branchName: order.tracking?.branchName || '',
      branchAddress: order.tracking?.branchAddress || '',
      branchLatitude: normalizeCoordinate(order.tracking?.branchLatitude, -90, 90),
      branchLongitude: normalizeCoordinate(order.tracking?.branchLongitude, -180, 180),
      branchDistanceKm:
        normalizePositiveNumber(order.tracking?.branchDistanceKm) ?? null,
      branchCollectedAt: order.tracking?.branchCollectedAt || null,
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

    const mappedOrder = mapOrder(savedOrder, { includePrescriptionDataUrl: true });
    emitOrderSocketUpdate(req, savedOrder, { eventName: 'order:new' });
    return res.status(201).json({ order: mappedOrder });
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
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const order = await findOrderByIdentifier(req.params.orderId);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    const { status, etaMinutes, riderName, riderPhone, riderVehicle, riderId } = req.body || {};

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

    if (riderId !== undefined) {
      order.tracking.riderId = String(riderId || '').trim();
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

      if (status === undefined && !TERMINAL_ORDER_STATUSES.has(order.status)) {
        order.status = 'out_for_delivery';
      }
    }

    await order.save();
    await syncUserLocationFromOrder(order);
    emitOrderSocketUpdate(req, order);

    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: false }) });
  } catch (error) {
    console.error('Failed to update order tracking:', error.message);
    return res.status(500).json({ msg: 'Failed to update order tracking' });
  }
};

exports.getRiderAvailableOrders = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const orders = await Order.find({
      status: { $in: Array.from(RIDER_ASSIGNABLE_STATUSES) },
      $or: [{ 'tracking.riderId': { $exists: false } }, { 'tracking.riderId': '' }],
    })
      .sort({ createdAt: 1 })
      .limit(100);

    return res.json({
      orders: orders.map((order) => mapOrder(order, { includePrescriptionDataUrl: false })),
    });
  } catch (error) {
    console.error('Failed to load rider available orders:', error.message);
    return res.status(500).json({ msg: 'Failed to load available orders' });
  }
};

exports.getRiderAssignedOrders = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const riderId = String(req.query.riderId || '').trim();
    if (!riderId) {
      return res.status(400).json({ msg: 'riderId query is required' });
    }

    const includeCompleted = String(req.query.includeCompleted || '').toLowerCase() === 'true';
    const statusFilter = includeCompleted
      ? {}
      : { status: { $nin: Array.from(TERMINAL_ORDER_STATUSES) } };

    const orders = await Order.find({
      'tracking.riderId': riderId,
      ...statusFilter,
    })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.json({
      orders: orders.map((order) => mapOrder(order, { includePrescriptionDataUrl: false })),
    });
  } catch (error) {
    console.error('Failed to load rider assigned orders:', error.message);
    return res.status(500).json({ msg: 'Failed to load rider assigned orders' });
  }
};

exports.acceptOrderByRider = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const order = await findOrderByIdentifier(req.params.orderId);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    if (TERMINAL_ORDER_STATUSES.has(order.status)) {
      return res.status(400).json({ msg: 'This order is already closed' });
    }

    if (!RIDER_ASSIGNABLE_STATUSES.has(order.status) && order.status !== 'out_for_delivery') {
      return res.status(400).json({ msg: 'This order cannot be accepted right now' });
    }

    const riderId = String(req.body?.riderId || '').trim();
    const riderName = String(req.body?.riderName || '').trim();
    const riderPhone = String(req.body?.riderPhone || '').trim();
    const riderVehicle = String(req.body?.riderVehicle || '').trim();

    if (!riderId || !riderName) {
      return res.status(400).json({ msg: 'riderId and riderName are required' });
    }

    if (order.tracking?.riderId && order.tracking.riderId !== riderId) {
      return res.status(409).json({ msg: 'Order already accepted by another rider' });
    }

    order.tracking.riderId = riderId;
    order.tracking.riderName = riderName;
    order.tracking.riderPhone = riderPhone;
    order.tracking.riderVehicle = riderVehicle;
    if (!order.tracking.acceptedAt) {
      order.tracking.acceptedAt = new Date();
    }

    const riderCoordinates = extractRiderCoordinates(req.body || {});
    if (riderCoordinates.wasProvided) {
      if (
        riderCoordinates.latitude === null ||
        riderCoordinates.longitude === null ||
        Number.isNaN(riderCoordinates.latitude) ||
        Number.isNaN(riderCoordinates.longitude)
      ) {
        return res.status(400).json({ msg: 'Invalid rider location' });
      }

      order.tracking.riderLocation = {
        lat: riderCoordinates.latitude,
        lng: riderCoordinates.longitude,
        updatedAt: new Date(),
      };
      order.riderLatitude = riderCoordinates.latitude;
      order.riderLongitude = riderCoordinates.longitude;
      order.riderLocationUpdatedAt = new Date();
    }

    const nearestBranch = getNearestBranchForOrder(order, riderCoordinates);
    if (nearestBranch) {
      order.tracking.branchId = nearestBranch.id;
      order.tracking.branchName = nearestBranch.name;
      order.tracking.branchAddress = nearestBranch.address;
      order.tracking.branchLatitude = nearestBranch.latitude;
      order.tracking.branchLongitude = nearestBranch.longitude;
      order.tracking.branchDistanceKm = nearestBranch.distanceKm;
    }

    if (order.status === 'placed') {
      order.status = 'confirmed';
    }

    if (!Number.isFinite(Number(order.tracking?.etaMinutes))) {
      order.tracking.etaMinutes = resolveFallbackEta(order.status, order.createdAt);
    }

    await order.save();
    await syncUserLocationFromOrder(order);
    emitOrderSocketUpdate(req, order);

    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: false }) });
  } catch (error) {
    console.error('Failed to accept order by rider:', error.message);
    return res.status(500).json({ msg: 'Failed to accept order' });
  }
};

exports.collectOrderFromBranch = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const order = await findOrderByIdentifier(req.params.orderId);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    if (TERMINAL_ORDER_STATUSES.has(order.status)) {
      return res.status(400).json({ msg: 'This order is already closed' });
    }

    const riderId = String(req.body?.riderId || '').trim();
    if (order.tracking?.riderId && riderId && order.tracking.riderId !== riderId) {
      return res.status(403).json({ msg: 'Order belongs to a different rider' });
    }

    if (!order.tracking?.riderId && riderId) {
      order.tracking.riderId = riderId;
    }

    order.status = 'packed';
    order.tracking.branchCollectedAt = new Date();

    const etaMinutes = req.body?.etaMinutes;
    if (etaMinutes !== undefined) {
      const parsedEta = normalizePositiveNumber(etaMinutes);
      if (parsedEta === null) {
        return res.status(400).json({ msg: 'Invalid ETA value' });
      }
      order.tracking.etaMinutes = parsedEta;
    }

    const riderCoordinates = extractRiderCoordinates(req.body || {});
    if (riderCoordinates.wasProvided) {
      if (
        riderCoordinates.latitude === null ||
        riderCoordinates.longitude === null ||
        Number.isNaN(riderCoordinates.latitude) ||
        Number.isNaN(riderCoordinates.longitude)
      ) {
        return res.status(400).json({ msg: 'Invalid rider location' });
      }

      order.tracking.riderLocation = {
        lat: riderCoordinates.latitude,
        lng: riderCoordinates.longitude,
        updatedAt: new Date(),
      };
      order.riderLatitude = riderCoordinates.latitude;
      order.riderLongitude = riderCoordinates.longitude;
      order.riderLocationUpdatedAt = new Date();
    }

    await order.save();
    emitOrderSocketUpdate(req, order);
    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: false }) });
  } catch (error) {
    console.error('Failed to mark branch pickup:', error.message);
    return res.status(500).json({ msg: 'Failed to update branch pickup status' });
  }
};

exports.startOrderDelivery = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const order = await findOrderByIdentifier(req.params.orderId);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    if (TERMINAL_ORDER_STATUSES.has(order.status)) {
      return res.status(400).json({ msg: 'This order is already closed' });
    }

    const riderId = String(req.body?.riderId || '').trim();
    if (order.tracking?.riderId && riderId && order.tracking.riderId !== riderId) {
      return res.status(403).json({ msg: 'Order belongs to a different rider' });
    }
    if (!order.tracking?.riderId && riderId) {
      order.tracking.riderId = riderId;
    }

    order.status = 'out_for_delivery';

    const etaMinutes = req.body?.etaMinutes;
    if (etaMinutes !== undefined) {
      const parsedEta = normalizePositiveNumber(etaMinutes);
      if (parsedEta === null) {
        return res.status(400).json({ msg: 'Invalid ETA value' });
      }
      order.tracking.etaMinutes = parsedEta;
    }

    const riderCoordinates = extractRiderCoordinates(req.body || {});
    if (riderCoordinates.wasProvided) {
      if (
        riderCoordinates.latitude === null ||
        riderCoordinates.longitude === null ||
        Number.isNaN(riderCoordinates.latitude) ||
        Number.isNaN(riderCoordinates.longitude)
      ) {
        return res.status(400).json({ msg: 'Invalid rider location' });
      }

      order.tracking.riderLocation = {
        lat: riderCoordinates.latitude,
        lng: riderCoordinates.longitude,
        updatedAt: new Date(),
      };
      order.riderLatitude = riderCoordinates.latitude;
      order.riderLongitude = riderCoordinates.longitude;
      order.riderLocationUpdatedAt = new Date();
    }

    await order.save();
    emitOrderSocketUpdate(req, order);
    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: false }) });
  } catch (error) {
    console.error('Failed to start order delivery:', error.message);
    return res.status(500).json({ msg: 'Failed to start delivery' });
  }
};

exports.completeOrderDelivery = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    const order = await findOrderByIdentifier(req.params.orderId);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({ msg: 'This order has been cancelled' });
    }

    const riderId = String(req.body?.riderId || '').trim();
    if (order.tracking?.riderId && riderId && order.tracking.riderId !== riderId) {
      return res.status(403).json({ msg: 'Order belongs to a different rider' });
    }

    order.status = 'delivered';
    order.tracking.etaMinutes = 0;
    if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
    }

    const riderCoordinates = extractRiderCoordinates(req.body || {});
    if (riderCoordinates.wasProvided) {
      if (
        riderCoordinates.latitude === null ||
        riderCoordinates.longitude === null ||
        Number.isNaN(riderCoordinates.latitude) ||
        Number.isNaN(riderCoordinates.longitude)
      ) {
        return res.status(400).json({ msg: 'Invalid rider location' });
      }

      order.tracking.riderLocation = {
        lat: riderCoordinates.latitude,
        lng: riderCoordinates.longitude,
        updatedAt: new Date(),
      };
      order.riderLatitude = riderCoordinates.latitude;
      order.riderLongitude = riderCoordinates.longitude;
      order.riderLocationUpdatedAt = new Date();
    }

    await order.save();
    emitOrderSocketUpdate(req, order);
    return res.json({ order: mapOrder(order, { includePrescriptionDataUrl: false }) });
  } catch (error) {
    console.error('Failed to complete delivery:', error.message);
    return res.status(500).json({ msg: 'Failed to complete delivery' });
  }
};

exports.getRiderBranches = async (req, res) => {
  try {
    if (!ensureRiderAppAuthorization(req, res)) {
      return undefined;
    }

    return res.json({ branches: AUTHORIZED_BRANCHES });
  } catch (error) {
    console.error('Failed to load authorized branches:', error.message);
    return res.status(500).json({ msg: 'Failed to load branches' });
  }
};
