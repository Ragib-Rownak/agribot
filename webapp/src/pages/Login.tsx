import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { BiLeaf } from 'react-icons/bi';
import { FiLock, FiMail } from 'react-icons/fi';

export const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setError('');
            setLoading(true);
            await signInWithEmailAndPassword(auth, email, password);
            navigate('/');
        } catch (err: any) {
            setError('Failed to log in: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full h-screen flex items-center justify-center p-4">
            <div className="glass-panel w-full max-w-md p-8 relative overflow-hidden">
                {/* Decorative background blobs for the glassmorphism effect */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-agri-primary/20 rounded-full blur-3xl -z-10 transform translate-x-10 -translate-y-10"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-agri-accent/20 rounded-full blur-3xl -z-10 transform -translate-x-10 translate-y-10"></div>

                <div className="flex flex-col items-center mb-8">
                    <div className="bg-agri-primary/20 p-4 rounded-full mb-4 ring-1 ring-agri-primary/50">
                        <BiLeaf className="text-4xl text-agri-primary drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                    </div>
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">Agribot</h2>
                    <p className="text-emerald-700 text-sm mt-1">Farm Management System</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg mb-6 text-sm text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-emerald-800 ml-1">Email</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiMail className="text-emerald-500" />
                            </div>
                            <input
                                type="email"
                                required
                                className="bg-white/80 border border-emerald-200 outline-none focus:border-agri-primary focus:ring-1 focus:ring-agri-primary rounded-xl w-full pl-10 pr-4 py-3 text-emerald-900 placeholder-emerald-400 transition-all duration-300"
                                placeholder="admin@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-emerald-800 ml-1">Password</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiLock className="text-emerald-500" />
                            </div>
                            <input
                                type="password"
                                required
                                className="bg-white/80 border border-emerald-200 outline-none focus:border-agri-primary focus:ring-1 focus:ring-agri-primary rounded-xl w-full pl-10 pr-4 py-3 text-emerald-900 placeholder-emerald-400 transition-all duration-300"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        disabled={loading}
                        className="btn-primary w-full py-3 mt-4 flex justify-center items-center gap-2 text-lg"
                        type="submit"
                    >
                        {loading ? 'Authenticating...' : 'Sign In'}
                    </button>
                </form>
            </div>
        </div>
    );
};
