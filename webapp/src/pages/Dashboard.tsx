import React from 'react';
import { useAuth } from '../AuthContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { FiLogOut } from 'react-icons/fi';

export const Dashboard: React.FC = () => {
    const { currentUser } = useAuth();

    const handleLogout = () => {
        signOut(auth);
    };

    return (
        <div className="p-8 w-full max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8 glass-panel p-4 px-6">
                <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent">Agribot Dashboard</h1>
                    <p className="text-sm text-slate-400">Welcome back, {currentUser?.email}</p>
                </div>
                <button onClick={handleLogout} className="btn-accent flex items-center gap-2">
                    <FiLogOut /> Logout
                </button>
            </div>

            <div className="glass-panel p-8 text-center text-slate-400 mt-20">
                <p className="text-xl">Dashboard content goes here.</p>
                <p className="text-sm mt-2">Next up: Building the sensor and weather tracking widgets!</p>
            </div>
        </div>
    );
};
