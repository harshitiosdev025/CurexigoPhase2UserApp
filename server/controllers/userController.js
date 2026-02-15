const User = require('../models/User');

function normalizeCoordinateValue(value, min, max) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue < min || numericValue > max) {
    return Number.NaN;
  }

  return Number(numericValue.toFixed(6));
}

function mapLocationPoint(location) {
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

function sortAddresses(addresses) {
  return [...addresses].sort((first, second) => {
    if (first.isDefault === second.isDefault) {
      return 0;
    }
    return first.isDefault ? -1 : 1;
  });
}

function normalizeAddressPayload(payload) {
  return {
    label: String(payload.label || 'Home').trim() || 'Home',
    recipientName: String(payload.recipientName || '').trim(),
    phone: String(payload.phone || '').trim(),
    line1: String(payload.line1 || '').trim(),
    line2: String(payload.line2 || '').trim(),
    landmark: String(payload.landmark || '').trim(),
    city: String(payload.city || '').trim(),
    state: String(payload.state || '').trim(),
    postalCode: String(payload.postalCode || '').trim(),
    country: String(payload.country || 'India').trim() || 'India',
    latitude: normalizeCoordinateValue(payload.latitude, -90, 90),
    longitude: normalizeCoordinateValue(payload.longitude, -180, 180),
    isDefault: Boolean(payload.isDefault),
  };
}

function validateAddress(address) {
  if (!address.recipientName) {
    return 'Recipient name is required';
  }
  if (!address.phone) {
    return 'Phone number is required';
  }
  if (!address.line1) {
    return 'Address line 1 is required';
  }
  if (!address.city) {
    return 'City is required';
  }
  if (!address.state) {
    return 'State is required';
  }
  if (!address.postalCode) {
    return 'Postal code is required';
  }
  if (Number.isNaN(address.latitude) || Number.isNaN(address.longitude)) {
    return 'Invalid location coordinates for address';
  }
  if (
    (address.latitude === null && address.longitude !== null) ||
    (address.latitude !== null && address.longitude === null)
  ) {
    return 'Both latitude and longitude are required for geolocation';
  }
  return '';
}

exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    return res.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        latitude: Number.isFinite(Number(user.latitude))
          ? Number(user.latitude)
          : Number.isFinite(Number(user.lastKnownLocation?.latitude))
            ? Number(user.lastKnownLocation.latitude)
            : null,
        longitude: Number.isFinite(Number(user.longitude))
          ? Number(user.longitude)
          : Number.isFinite(Number(user.lastKnownLocation?.longitude))
            ? Number(user.lastKnownLocation.longitude)
            : null,
      },
      addresses: sortAddresses(user.addresses.map(mapAddress)),
      lastKnownLocation: mapLocationPoint(user.lastKnownLocation),
    });
  } catch (error) {
    console.error('Failed to load user profile:', error.message);
    return res.status(500).json({ msg: 'Failed to load user profile' });
  }
};

exports.getAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('addresses');
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    return res.json({
      addresses: sortAddresses(user.addresses.map(mapAddress)),
    });
  } catch (error) {
    console.error('Failed to load addresses:', error.message);
    return res.status(500).json({ msg: 'Failed to load addresses' });
  }
};

exports.addAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const nextAddress = normalizeAddressPayload(req.body || {});
    const validationMessage = validateAddress(nextAddress);

    if (validationMessage) {
      return res.status(400).json({ msg: validationMessage });
    }

    const noAddresses = user.addresses.length === 0;
    if (nextAddress.isDefault || noAddresses) {
      user.addresses.forEach((address) => {
        address.isDefault = false;
      });
      nextAddress.isDefault = true;
    }

    user.addresses.push(nextAddress);

    if (
      nextAddress.isDefault &&
      nextAddress.latitude !== null &&
      nextAddress.longitude !== null
    ) {
      user.lastKnownLocation = {
        latitude: nextAddress.latitude,
        longitude: nextAddress.longitude,
        address: buildAddressLabel(nextAddress),
        updatedAt: new Date(),
      };
      user.latitude = nextAddress.latitude;
      user.longitude = nextAddress.longitude;
    }

    await user.save();

    return res.status(201).json({
      addresses: sortAddresses(user.addresses.map(mapAddress)),
    });
  } catch (error) {
    console.error('Failed to add address:', error.message);
    return res.status(500).json({ msg: 'Failed to add address' });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const targetAddress = user.addresses.id(addressId);
    if (!targetAddress) {
      return res.status(404).json({ msg: 'Address not found' });
    }

    const nextAddress = normalizeAddressPayload({
      ...targetAddress.toObject(),
      ...(req.body || {}),
    });

    const validationMessage = validateAddress(nextAddress);
    if (validationMessage) {
      return res.status(400).json({ msg: validationMessage });
    }

    if (nextAddress.isDefault) {
      user.addresses.forEach((address) => {
        address.isDefault = false;
      });
    }

    targetAddress.label = nextAddress.label;
    targetAddress.recipientName = nextAddress.recipientName;
    targetAddress.phone = nextAddress.phone;
    targetAddress.line1 = nextAddress.line1;
    targetAddress.line2 = nextAddress.line2;
    targetAddress.landmark = nextAddress.landmark;
    targetAddress.city = nextAddress.city;
    targetAddress.state = nextAddress.state;
    targetAddress.postalCode = nextAddress.postalCode;
    targetAddress.country = nextAddress.country;
    targetAddress.latitude = nextAddress.latitude;
    targetAddress.longitude = nextAddress.longitude;
    targetAddress.isDefault = nextAddress.isDefault;

    const hasDefault = user.addresses.some((address) => address.isDefault);
    if (!hasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    if (
      targetAddress.isDefault &&
      nextAddress.latitude !== null &&
      nextAddress.longitude !== null
    ) {
      user.lastKnownLocation = {
        latitude: nextAddress.latitude,
        longitude: nextAddress.longitude,
        address: buildAddressLabel(nextAddress),
        updatedAt: new Date(),
      };
      user.latitude = nextAddress.latitude;
      user.longitude = nextAddress.longitude;
    }

    await user.save();

    return res.json({
      addresses: sortAddresses(user.addresses.map(mapAddress)),
    });
  } catch (error) {
    console.error('Failed to update address:', error.message);
    return res.status(500).json({ msg: 'Failed to update address' });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const targetAddress = user.addresses.id(addressId);
    if (!targetAddress) {
      return res.status(404).json({ msg: 'Address not found' });
    }

    const removedWasDefault = Boolean(targetAddress.isDefault);
    targetAddress.deleteOne();

    if (removedWasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    return res.json({
      addresses: sortAddresses(user.addresses.map(mapAddress)),
    });
  } catch (error) {
    console.error('Failed to delete address:', error.message);
    return res.status(500).json({ msg: 'Failed to delete address' });
  }
};

exports.setDefaultAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const targetAddress = user.addresses.id(addressId);
    if (!targetAddress) {
      return res.status(404).json({ msg: 'Address not found' });
    }

    user.addresses.forEach((address) => {
      address.isDefault = address._id.toString() === addressId;
    });

    if (
      Number.isFinite(Number(targetAddress.latitude)) &&
      Number.isFinite(Number(targetAddress.longitude))
    ) {
      user.lastKnownLocation = {
        latitude: Number(targetAddress.latitude),
        longitude: Number(targetAddress.longitude),
        address: buildAddressLabel(targetAddress),
        updatedAt: new Date(),
      };
      user.latitude = Number(targetAddress.latitude);
      user.longitude = Number(targetAddress.longitude);
    }

    await user.save();

    return res.json({
      addresses: sortAddresses(user.addresses.map(mapAddress)),
    });
  } catch (error) {
    console.error('Failed to set default address:', error.message);
    return res.status(500).json({ msg: 'Failed to set default address' });
  }
};

exports.updateMyLocation = async (req, res) => {
  try {
    const latitude = normalizeCoordinateValue(req.body?.latitude, -90, 90);
    const longitude = normalizeCoordinateValue(req.body?.longitude, -180, 180);
    const address = String(req.body?.address || '').trim();

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return res.status(400).json({ msg: 'Invalid location coordinates' });
    }

    if (latitude === null || longitude === null) {
      return res.status(400).json({ msg: 'Latitude and longitude are required' });
    }

    const user = await User.findById(req.user.id).select(
      'lastKnownLocation addresses latitude longitude'
    );
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    user.lastKnownLocation = {
      latitude,
      longitude,
      address,
      updatedAt: new Date(),
    };
    user.latitude = latitude;
    user.longitude = longitude;

    const defaultAddress = user.addresses.find((entry) => entry.isDefault);
    if (defaultAddress) {
      defaultAddress.latitude = latitude;
      defaultAddress.longitude = longitude;
    }

    await user.save();

    return res.json({
      lastKnownLocation: mapLocationPoint(user.lastKnownLocation),
    });
  } catch (error) {
    console.error('Failed to update user location:', error.message);
    return res.status(500).json({ msg: 'Failed to update user location' });
  }
};
