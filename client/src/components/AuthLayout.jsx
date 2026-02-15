import React from 'react';
import { motion } from 'framer-motion';

const AuthLayout = ({ children, title, subtitle }) => {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="bg-white w-full max-w-6xl rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-full md:min-h-[600px]"
            >
                {/* Left Side - Image/Branding */}
                <div className="w-full md:w-1/2 bg-green-50 relative flex items-center justify-center p-8 md:p-12 lg:p-16 order-last md:order-first">
                    {/* Decorative Circles */}
                    <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
                        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] rounded-full bg-green-100/50 blur-3xl"></div>
                        <div className="absolute bottom-[10%] right-[10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-3xl"></div>
                    </div>

                    <div className="relative z-10 w-full max-w-sm">
                        {/* Image inside circle */}
                        <div className="aspect-square rounded-full flex items-center justify-center mb-8 relative bg-white shadow-2xl overflow-hidden p-6 border-4 border-white/50">
                            <img
                                src="/login_image.png"
                                alt="Delivery Scooter"
                                className="w-full h-full object-contain z-10"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'flex';
                                }}
                            />
                            {/* Fallback Placeholder */}
                            <div className="hidden absolute inset-0 bg-green-100/50 rounded-3xl flex-col items-center justify-center border-2 border-dashed border-green-300 p-8 text-center z-0">
                                <div className="text-6xl mb-4">🛵</div>
                                <span className="text-gray-500 font-medium">
                                    Place <strong>login_image.png</strong> <br /> in <code>client/public</code> folder
                                </span>
                            </div>
                        </div>

                        <div className="text-center space-y-4">
                            <h2 className="text-3xl font-bold text-gray-800">Fastest Delivery for <br /> <span className="text-primary">Medical Supplies</span></h2>
                            <p className="text-gray-500">
                                Order your medicines and health products with Curexigo. Trusted by millions.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Side - Form */}
                <div className="w-full md:w-1/2 p-8 md:p-12 lg:p-16 flex flex-col justify-center bg-green-50/50 relative">
                    <div className="max-w-md mx-auto w-full">
                        <div className="mb-8">
                            <h1 className="text-4xl font-bold text-gray-800 mb-2 font-sans tracking-tight">{title}</h1>
                            <p className="text-gray-500 text-lg">{subtitle}</p>
                        </div>
                        {children}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default AuthLayout;
