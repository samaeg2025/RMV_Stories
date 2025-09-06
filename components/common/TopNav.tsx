// rmv-stories/components/common/TopNav.tsx
import React from "react";
import { NavLink } from "react-router-dom";

const linkCls =
  "px-3 py-2 rounded text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800";
const activeCls = "bg-indigo-600 text-white hover:bg-indigo-600";

const TopNav: React.FC = () => {
  return (
    <header className="border-b border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-950/60 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-semibold">RMV Stories</span>
          <nav className="ml-4 flex items-center gap-2">
            <NavLink
              to="/characters"
              className={({ isActive }) =>
                `${linkCls} ${isActive ? activeCls : "text-gray-700 dark:text-gray-200"}`
              }
            >
              Characters
            </NavLink>
            <NavLink
              to="/wrestling"
              className={({ isActive }) =>
                `${linkCls} ${isActive ? activeCls : "text-gray-700 dark:text-gray-200"}`
              }
            >
              Wrestling
            </NavLink>
          </nav>
        </div>
        {/* Right side (optional): settings, theme, etc. */}
        <div />
      </div>
    </header>
  );
};

export default TopNav;
