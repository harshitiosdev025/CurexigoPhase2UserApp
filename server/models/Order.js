const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    brand: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: '',
      trim: true,
    },
    categorySlug: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    prescriptionRequired: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const AddressSnapshotSchema = new mongoose.Schema(
  {
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    label: {
      type: String,
      default: 'Home',
      trim: true,
    },
    recipientName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    line1: {
      type: String,
      required: true,
      trim: true,
    },
    line2: {
      type: String,
      default: '',
      trim: true,
    },
    landmark: {
      type: String,
      default: '',
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      default: 'India',
      trim: true,
    },
    latitude: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
  },
  { _id: false }
);

const PrescriptionSchema = new mongoose.Schema(
  {
    required: {
      type: Boolean,
      default: false,
    },
    fileName: {
      type: String,
      default: '',
      trim: true,
    },
    mimeType: {
      type: String,
      default: '',
      trim: true,
    },
    dataUrl: {
      type: String,
      default: '',
    },
    uploadedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const RiderLocationSchema = new mongoose.Schema(
  {
    lat: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    lng: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    updatedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const TrackingSchema = new mongoose.Schema(
  {
    riderId: {
      type: String,
      default: '',
      trim: true,
    },
    riderName: {
      type: String,
      default: '',
      trim: true,
    },
    riderPhone: {
      type: String,
      default: '',
      trim: true,
    },
    riderVehicle: {
      type: String,
      default: '',
      trim: true,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    branchId: {
      type: String,
      default: '',
      trim: true,
    },
    branchName: {
      type: String,
      default: '',
      trim: true,
    },
    branchAddress: {
      type: String,
      default: '',
      trim: true,
    },
    branchLatitude: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    branchLongitude: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    branchDistanceKm: {
      type: Number,
      min: 0,
      default: null,
    },
    branchCollectedAt: {
      type: Date,
      default: null,
    },
    etaMinutes: {
      type: Number,
      min: 0,
      default: null,
    },
    riderLocation: {
      type: RiderLocationSchema,
      default: () => ({}),
    },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [OrderItemSchema],
      default: [],
    },
    itemTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFee: {
      type: Number,
      required: true,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['upi', 'card', 'netbanking', 'wallet', 'cod'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    status: {
      type: String,
      enum: [
        'placed',
        'confirmed',
        'packed',
        'out_for_delivery',
        'delivered',
        'cancelled',
      ],
      default: 'placed',
    },
    shippingAddress: {
      type: AddressSnapshotSchema,
      required: true,
    },
    prescription: {
      type: PrescriptionSchema,
      default: () => ({ required: false }),
    },
    tracking: {
      type: TrackingSchema,
      default: () => ({ etaMinutes: 35 }),
    },
    riderLatitude: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    riderLongitude: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    riderLocationUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', OrderSchema);
