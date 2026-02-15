const mongoose = require('mongoose');

const LocationPointSchema = new mongoose.Schema(
    {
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
        address: {
            type: String,
            default: '',
            trim: true,
        },
        updatedAt: {
            type: Date,
            default: null,
        },
    },
    { _id: false }
);

const AddressSchema = new mongoose.Schema(
    {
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
        isDefault: {
            type: Boolean,
            default: false,
        },
    },
    { _id: true, timestamps: true }
);

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ['user', 'admin', 'delivery'],
        default: 'user',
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
    addresses: {
        type: [AddressSchema],
        default: [],
    },
    lastKnownLocation: {
        type: LocationPointSchema,
        default: () => ({
            latitude: null,
            longitude: null,
            address: '',
            updatedAt: null,
        }),
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('User', UserSchema);
