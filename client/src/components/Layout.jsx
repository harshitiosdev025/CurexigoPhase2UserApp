import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Navigation } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { buildApiUrl } from '../config/api';

const terminalStatuses = new Set(['delivered', 'cancelled']);

function formatOrderStatus(status) {
    return String(status || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

const Layout = ({ children }) => {
    const location = useLocation();
    const { user, token } = useContext(AuthContext);
    const [activeOrder, setActiveOrder] = useState(null);

    const shouldHideTrackButton = useMemo(() => {
        const path = location.pathname;
        return path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/track');
    }, [location.pathname]);

    useEffect(() => {
        if (!user || !token) {
            setActiveOrder(null);
            return;
        }

        let isCancelled = false;

        const loadActiveOrder = async () => {
            try {
                const response = await fetch(buildApiUrl('/api/orders/my'), {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!response.ok) {
                    setActiveOrder(null);
                    return;
                }

                const payload = await response.json();
                if (isCancelled) {
                    return;
                }

                const orders = Array.isArray(payload.orders) ? payload.orders : [];
                const nextActiveOrder = orders.find(
                    (order) => !terminalStatuses.has(String(order.status || '').toLowerCase())
                );

                setActiveOrder(nextActiveOrder || null);
            } catch (error) {
                if (!isCancelled) {
                    setActiveOrder(null);
                }
            }
        };

        loadActiveOrder();
        const intervalId = setInterval(loadActiveOrder, 25000);

        return () => {
            isCancelled = true;
            clearInterval(intervalId);
        };
    }, [token, user, location.pathname]);

    return (
        <div className="flex flex-col min-h-screen bg-neutral-light font-sans">
            {!shouldHideTrackButton && activeOrder && (
                <div className="fixed right-4 top-24 z-[75] md:top-20">
                    <Link
                        to={`/track/${activeOrder.id}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-black text-white shadow-xl"
                    >
                        <Navigation size={14} />
                        <span>Track Order</span>
                        <span className="rounded-md bg-cyan-500 px-1.5 py-0.5 text-[10px]">
                            {formatOrderStatus(activeOrder.status)}
                        </span>
                    </Link>
                </div>
            )}
            <main className="flex-grow">
                {children}
            </main>
        </div>
    );
};

export default Layout;
