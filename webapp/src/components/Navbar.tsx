import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { BiLeaf, BiLogOut, BiTachometer, BiHistory, BiJoystick } from 'react-icons/bi';

export const Navbar: React.FC = () => {
    const { currentUser } = useAuth();

    const handleLogout = () => {
        signOut(auth);
    };

    return (
        <nav className="glass-panel w-full p-4 mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
                <div className="bg-agri-primary/20 p-2 rounded-full ring-1 ring-agri-primary/50">
                    <BiLeaf className="text-2xl text-agri-primary drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                </div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">Agribot Dashboard</h1>
            </div>

            <div className="flex items-center gap-6">
                <NavLink
                    to="/"
                    className={({ isActive }) => `flex items-center gap-2 font-medium transition-colors ${isActive ? 'text-agri-primary' : 'text-emerald-700 hover:text-emerald-900'}`}
                    end
                >
                    <BiTachometer className="text-xl" /> Status
                </NavLink>
                <NavLink
                    to="/logs"
                    className={({ isActive }) => `flex items-center gap-2 font-medium transition-colors ${isActive ? 'text-agri-primary' : 'text-emerald-700 hover:text-emerald-900'}`}
                >
                    <BiHistory className="text-xl" /> Logs
                </NavLink>
                <NavLink
                    to="/control"
                    className={({ isActive }) => `flex items-center gap-2 font-medium transition-colors ${isActive ? 'text-agri-primary' : 'text-emerald-700 hover:text-emerald-900'}`}
                >
                    <BiJoystick className="text-xl" /> Control
                </NavLink>

                <div className="h-6 w-px bg-emerald-200 mx-2"></div>

                <span className="text-sm text-emerald-700 hidden md:block">{currentUser?.email}</span>

                <button onClick={handleLogout} className="text-red-400 hover:text-red-300 transition-colors" title="Logout">
                    <BiLogOut className="text-2xl" />
                </button>
            </div>
        </nav>
    );
};
