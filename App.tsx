import React, { useState, useMemo } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import WeeklyReport from './pages/WeeklyReport';
import GeneralQuery from './pages/GeneralQuery';
import AccountManagement from './pages/AccountManagement';
import CustomerManagement from './pages/CustomerManagement';
import { AuthContext } from './contexts/AuthContext';
import { User, Permissions } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  });

  const login = (userData: User) => {
    setUser(userData);
    if (localStorage.getItem('rememberMe') === 'true') {
      localStorage.setItem('user', JSON.stringify(userData));
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('rememberMe');
  };
  
  const updateUser = (updatedUserData: User) => {
    setUser(updatedUserData);
     if (localStorage.getItem('rememberMe') === 'true') {
      localStorage.setItem('user', JSON.stringify(updatedUserData));
    }
  }

  const authContextValue = useMemo(() => ({ user, login, logout, updateUser }), [user]);

  // FIX: Replaced JSX.Element with React.ReactElement to resolve "Cannot find namespace 'JSX'" error.
  const ProtectedRoute: React.FC<{ children: React.ReactElement, permission?: keyof Permissions }> = ({ children, permission }) => {
    if (!user) {
      return <Navigate to="/login" />;
    }
    if (permission && !user.permissions[permission]) {
      return <Navigate to="/" />;
    }
    return children;
  };
  
  return (
    <AuthContext.Provider value={authContextValue}>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
          <Route path="/report" element={<ProtectedRoute><WeeklyReport /></ProtectedRoute>} />
          <Route path="/query" element={<ProtectedRoute permission="canViewGeneralQuery"><GeneralQuery /></ProtectedRoute>} />
          <Route path="/accounts" element={<ProtectedRoute permission="canManageAccounts"><AccountManagement /></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute permission="canManageCustomers"><CustomerManagement /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
        </Routes>
      </HashRouter>
    </AuthContext.Provider>
  );
};

export default App;