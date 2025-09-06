import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import * as Icon from '../../components/Icons';
import * as Common from '../../components/common';

const WrestlingHub: React.FC = () => {
    return (
         <div className="p-8">
            <div className="flex justify-between items-center mb-6 border-b border-gray-200 dark:border-gray-700 pb-4">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Wrestling</h1>
                <div className="flex gap-2">
                    <Link to="/wrestling/match/new">
                        <Common.Button variant="primary"><Icon.PlusIcon /> Create Match</Common.Button>
                    </Link>
                    <Link to="/wrestling/tournament/new">
                        <Common.Button variant="secondary" disabled><Icon.PlusIcon /> Create Tournament</Common.Button>
                    </Link>
                </div>
            </div>
            
            <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
                <NavLink to="/wrestling" end className={({isActive}) => `px-4 py-2 font-semibold ${isActive ? 'border-b-2 border-indigo-500 text-indigo-600' : 'text-gray-500'}`}>Matches</NavLink>
                <NavLink to="/wrestling/tournaments" className={({isActive}) => `px-4 py-2 font-semibold ${isActive ? 'border-b-2 border-indigo-500 text-indigo-600' : 'text-gray-500'}`}>Tournaments</NavLink>
            </div>

            <Outlet />
        </div>
    );
}

export default WrestlingHub;