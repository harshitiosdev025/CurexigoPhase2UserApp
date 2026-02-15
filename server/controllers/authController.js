const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

function mapAddress(address) {
    return {
        id: address._id.toString(),
        label: address.label,
        recipientName: address.recipientName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        landmark: address.landmark,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
        latitude:
            Number.isFinite(Number(address.latitude)) ? Number(address.latitude) : null,
        longitude:
            Number.isFinite(Number(address.longitude)) ? Number(address.longitude) : null,
        isDefault: Boolean(address.isDefault),
    };
}

function mapLastKnownLocation(location) {
    if (!location) {
        return null;
    }

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return null;
    }

    return {
        latitude,
        longitude,
        address: location.address || '',
        updatedAt: location.updatedAt || null,
    };
}

function mapUserPayload(user) {
    const fallbackLatitude = Number(user?.lastKnownLocation?.latitude);
    const fallbackLongitude = Number(user?.lastKnownLocation?.longitude);
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        latitude:
            Number.isFinite(Number(user.latitude))
                ? Number(user.latitude)
                : Number.isFinite(fallbackLatitude)
                    ? fallbackLatitude
                    : null,
        longitude:
            Number.isFinite(Number(user.longitude))
                ? Number(user.longitude)
                : Number.isFinite(fallbackLongitude)
                    ? fallbackLongitude
                    : null,
        addresses: Array.isArray(user.addresses) ? user.addresses.map(mapAddress) : [],
        lastKnownLocation: mapLastKnownLocation(user.lastKnownLocation),
    };
}

exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check if user exists
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ msg: 'User already exists' });
        }

        // Create new user
        user = new User({
            name,
            email,
            password,
        });

        // Hash password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);

        await user.save();

        // Create token
        const payload = {
            user: {
                id: user.id,
            },
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET || 'secretCurrent', // Fallback for dev
            { expiresIn: 360000 },
            (err, token) => {
                if (err) throw err;
                res.json({ token, user: mapUserPayload(user) });
            }
        );
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if user exists
        let user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ msg: 'Invalid Credentials' });
        }

        // Match password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid Credentials' });
        }

        // Create token
        const payload = {
            user: {
                id: user.id,
            },
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET || 'secretCurrent',
            { expiresIn: 360000 },
            (err, token) => {
                if (err) throw err;
                res.json({ token, user: mapUserPayload(user) });
            }
        );
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};
