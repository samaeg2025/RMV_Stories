import React from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import * as Icon from '../components/Icons';
import { useData } from '../contexts/DataContext';

const Navbar: React.FC = () => {
    const { ready } = useData();
    const navLinkClass = "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors";
    const activeClass = "bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white";
    const inactiveClass = "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white";
    
    return (
        <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-sm sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link to="/" className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">RMV Stories</Link>
                    <div className="hidden md:flex items-center space-x-4">
                        <NavLink to="/" end className={({isActive}) => `${navLinkClass} ${isActive ? activeClass : inactiveClass}`}><Icon.StoryIcon /> Stories</NavLink>
                        <NavLink to="/characters" className={({isActive}) => `${navLinkClass} ${isActive ? activeClass : inactiveClass}`}><Icon.CharacterIcon /> Characters</NavLink>
                        <NavLink to="/wrestling" className={({isActive}) => `${navLinkClass} ${isActive ? activeClass : inactiveClass}`}><Icon.WrestlingIcon /> Wrestling</NavLink>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <input
                                type="search"
                                placeholder="Search..."
                                disabled={!ready}
                                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-indigo-500 border-transparent focus:border-transparent"
                            />
                            <svg className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </div>
                        <NavLink to="/settings" className={({isActive}) => `${navLinkClass} ${isActive ? activeClass : inactiveClass} ${!ready ? 'pointer-events-none opacity-50' : ''}`}><Icon.SettingsIcon /></NavLink>
                    </div>
                </div>
            </div>
        </nav>
    );
};

const MainLayout: React.FC = () => {
    const { ready, error } = useData();

    return (
        <div className="bg-gray-50 dark:bg-gray-950 min-h-screen text-gray-800 dark:text-gray-200 transition-colors duration-300">
            <Navbar />
            <main>
                {!ready && (
                    <div className="p-8 text-center">
                        <p>Loading...</p>
                    </div>
                )}
                {ready && error && (
                    <div className="p-8 text-center text-red-500">
                        <p>Error: {error}</p>
                    </div>
                )}
                {ready && !error && <Outlet />}
            </main>
        </div>
    );
};

export default MainLayout;