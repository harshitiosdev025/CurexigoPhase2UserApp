import React, { useState, useContext } from 'react';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { User, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import AuthLayout from '../components/AuthLayout';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const { register } = useContext(AuthContext);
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const res = await register(name, email, password);
        if (res.success) {
            navigate(redirectTo, { replace: true });
        } else {
            setError(res.error);
        }
    };

    return (
        <AuthLayout
            title="Create Account"
            subtitle="Join Curexigo today for the best healthcare experience"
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

                {authReason && (
                    <div className="bg-amber-50 text-amber-700 p-3 rounded-lg mb-4 text-sm text-center">
                        Create an account to continue with cart and ordering.
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <div className="relative group">
                            <User className="absolute left-4 top-4 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                            <input
                                type="text"
                                required
                                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder-gray-400 font-medium text-gray-700"
                                placeholder="Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                    </div>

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

                    <button
                        type="submit"
                        className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-full shadow-lg shadow-primary/30 flex items-center justify-center space-x-2 transition-transform active:scale-95 mt-4"
                    >
                        <span>Sign Up</span>
                        <ArrowRight size={20} />
                    </button>

                    <div className="mt-6 text-center text-sm text-gray-500">
                        Already have an account?{' '}
                        <Link to="/login" state={routerLocation.state} className="text-primary font-bold hover:underline">
                            Sign In
                        </Link>
                    </div>
                </form>
            </motion.div>
        </AuthLayout>
    );
};

export default Register;
