
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ArrowLeftOnRectangleIcon, HomeIcon } from '@heroicons/react/24/outline';

const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  const handleHome = () => {
    navigate('/');
  }

  return (
    <header className="bg-white shadow-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
             <span className="text-xl font-bold text-blue-600">杏翔</span>
             <span className="ml-2 text-xl font-bold text-slate-800 hidden sm:block">工作週報系統</span>
          </div>
          <div className="flex items-center space-x-4">
             <span className="text-slate-700 font-medium hidden sm:block">
               {user?.name || '使用者'}
             </span>
             <button
                onClick={handleHome}
                className="p-2 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                title="首頁"
             >
                <HomeIcon className="h-6 w-6" />
             </button>
             <button
                onClick={handleLogout}
                className="p-2 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                title="登出"
             >
                <ArrowLeftOnRectangleIcon className="h-6 w-6" />
             </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
