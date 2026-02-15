import React, { createContext, useState, useContext } from 'react';

export const LocationContext = createContext();

const STORAGE_KEY = 'curexigo_location';
const defaultLocation = {
    address: 'Select your location',
    coordinates: null,
    deliveryTime: null
};

function readStoredLocation() {
    if (typeof window === 'undefined') {
        return defaultLocation;
    }

    try {
        const rawLocation = window.localStorage.getItem(STORAGE_KEY);
        if (!rawLocation) {
            return defaultLocation;
        }

        const parsedLocation = JSON.parse(rawLocation);
        return {
            ...defaultLocation,
            ...parsedLocation,
        };
    } catch (error) {
        return defaultLocation;
    }
}

export const LocationProvider = ({ children }) => {
    const [location, setLocation] = useState(readStoredLocation);

    const updateLocation = (newLocation) => {
        setLocation((prevLocation) => {
            const nextLocation = {
                ...prevLocation,
                ...newLocation,
            };

            try {
                if (typeof window !== 'undefined') {
                    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLocation));
                }
            } catch (error) {
                // Ignore persistence errors and continue with in-memory state.
            }

            return nextLocation;
        });
    };

    return (
        <LocationContext.Provider value={{ location, updateLocation }}>
            {children}
        </LocationContext.Provider>
    );
};

export const useLocation = () => {
    const context = useContext(LocationContext);
    if (!context) {
        throw new Error('useLocation must be used within LocationProvider');
    }
    return context;
};
