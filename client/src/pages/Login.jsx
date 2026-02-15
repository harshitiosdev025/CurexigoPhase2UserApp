import React, { useState, useContext, useEffect } from 'react';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import AuthLayout from '../components/AuthLayout';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState('');
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const routerLocation = useRouterLocation();
    const redirectToRaw = routerLocation.state?.from;
    const redirectTo =
        typeof redirectToRaw === 'string' &&
        redirectToRaw &&
        redirectToRaw !== '/login' &&
        redirectToRaw !== '/register'
            ? redirectToRaw
            : '/';
    const authReason = routerLocation.state?.reason;

    useEffect(() => {
        try {
            const rememberedEmail = localStorage.getItem('rememberedEmail');
            if (rememberedEmail) {
                setEmail(rememberedEmail);
                setRememberMe(true);
            }
        } catch (error) {
            console.error("Failed to load remembered email:", error);
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (rememberMe) {
            localStorage.setItem('rememberedEmail', email);
        } else {
            localStorage.removeItem('rememberedEmail');
        }

        const res = await login(email, password);
        if (res.success) {
            navigate(redirectTo, { replace: true });
        } else {
            setError(res.error);
        }
    };

    return (
        <AuthLayout
            title="Welcome Back :)"
            subtitle="To keep connected with us please login with your personal information by email address and password"
        >
            <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
            >
                {error && (
                    <div className="bg-red-50 text-red-500 p-3 rounded-lg mb-4 text-sm text-center">
                        {error}
                    </div>
                )}

                {authReason === 'cart_action' && (
                    <div className="bg-amber-50 text-amber-700 p-3 rounded-lg mb-4 text-sm text-center">
                        Please login to add products to your cart.
                    </div>
                )}

                {authReason === 'place_order' && (
                    <div className="bg-amber-50 text-amber-700 p-3 rounded-lg mb-4 text-sm text-center">
                        Please login to place your order.
                    </div>
                )}

                {authReason === 'track_order' && (
                    <div className="bg-amber-50 text-amber-700 p-3 rounded-lg mb-4 text-sm text-center">
                        Please login to track your order.
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <div className="relative group">
                            <Mail className="absolute left-4 top-4 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                            <input
                                type="email"
                                required
                                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder-gray-400 font-medium text-gray-700"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <div className="relative group">
                            <Lock className="absolute left-4 top-4 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                className="w-full pl-12 pr-12 py-3.5 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder-gray-400 font-medium text-gray-700"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                        <label className="flex items-center space-x-2 cursor-pointer text-gray-500 hover:text-gray-700">
                            <input
                                type="checkbox"
                                className="rounded border-gray-300 text-primary focus:ring-primary/30"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                            />
                            <span>Remember Me</span>
                        </label>
                        <a href="#" className="text-gray-400 hover:text-gray-600">Forget Password?</a>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 pt-2">
                        <button
                            type="submit"
                            className="flex-1 bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-full shadow-lg shadow-primary/30 flex items-center justify-center space-x-2 transition-all active:scale-95"
                        >
                            <span>Login Now</span>
                        </button>

                        <Link
                            to="/register"
                            state={routerLocation.state}
                            className="flex-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold py-3.5 rounded-full flex items-center justify-center transition-all"
                        >
                            Create Account
                        </Link>
                    </div>
                </form>

                <div className="mt-8">
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-100"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-white text-gray-400">Or you can join with</span>
                        </div>
                    </div>

                    <div className="flex justify-center gap-4 mt-6">
                        {/* Social Login Placeholders */}
                        {['Google', 'Facebook', 'Twitter'].map((social) => (
                            <button key={social} className="w-12 h-12 rounded-full bg-white border border-gray-100 shadow-sm flex items-center justify-center text-gray-500 hover:scale-110 hover:shadow-md transition-all">
                                <span className="sr-only">{social}</span>
                                <div className={`w-6 h-6 rounded-full ${social === 'Google' ? 'bg-red-500' : social === 'Facebook' ? 'bg-blue-600' : 'bg-sky-400'}`}></div>
                            </button>
                        ))}
                    </div>
                </div>
            </motion.div>
        </AuthLayout>
    );
};

export default Login;
