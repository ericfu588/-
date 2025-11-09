import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { login as apiLogin, registerUser as apiRegister } from '../services/firebaseService';
import Spinner from '../components/Spinner';
import { XMarkIcon } from '@heroicons/react/24/outline';

const RegisterModal: React.FC<{ isOpen: boolean, onClose: () => void }> = ({ isOpen, onClose }) => {
    const [formData, setFormData] = useState({ name: '', employeeId: '', username: '', password: '', department: '', phone: '', extension: '' });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isRegistering, setIsRegistering] = useState(false);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsRegistering(true);
        try {
            await apiRegister(formData);
            setSuccess('帳號申請成功！您現在可以使用新帳號登入。');
            setFormData({ name: '', employeeId: '', username: '', password: '', department: '', phone: '', extension: '' }); // Clear form
        } catch (err: any) {
            setError(err.message || '註冊時發生錯誤，請稍後再試');
        } finally {
            setIsRegistering(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="relative w-full max-w-lg bg-white rounded-lg shadow-xl">
                    <form onSubmit={handleRegister}>
                        <div className="flex justify-between items-center p-4 border-b">
                            <h3 id="modal-title" className="text-xl font-semibold text-slate-900">
                                申請新帳號
                            </h3>
                            <button type="button" onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100">
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            {error && <p className="text-sm text-center text-red-600 bg-red-50 p-3 rounded-md">{error}</p>}
                            {success && <p className="text-sm text-center text-green-700 bg-green-50 p-3 rounded-md">{success}</p>}
                            
                             <div>
                                <label htmlFor="name" className="block text-sm font-medium text-slate-700">姓名 *</label>
                                <input id="name" type="text" value={formData.name} onChange={handleChange} className="form-input" required />
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="username" className="block text-sm font-medium text-slate-700">使用者帳號 *</label>
                                    <input id="username" type="text" value={formData.username} onChange={handleChange} className="form-input" required />
                                </div>
                                <div>
                                    <label htmlFor="password" className="block text-sm font-medium text-slate-700">密碼 *</label>
                                    <input id="password" type="password" value={formData.password} onChange={handleChange} className="form-input" required />
                                </div>
                            </div>
                            
                            <div className="pt-2">
                                <p className="text-sm text-slate-500">其他選填資料</p>
                                <hr className="mt-1"/>
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="employeeId" className="block text-sm font-medium text-slate-700">員工代碼</label>
                                    <input id="employeeId" type="text" value={formData.employeeId} onChange={handleChange} className="form-input" />
                                </div>
                                 <div>
                                    <label htmlFor="department" className="block text-sm font-medium text-slate-700">部門</label>
                                    <input id="department" type="text" value={formData.department} onChange={handleChange} className="form-input" />
                                </div>
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <div>
                                    <label htmlFor="phone" className="block text-sm font-medium text-slate-700">電話</label>
                                    <input id="phone" type="text" value={formData.phone} onChange={handleChange} className="form-input" />
                                </div>
                                 <div>
                                    <label htmlFor="extension" className="block text-sm font-medium text-slate-700">分機</label>
                                    <input id="extension" type="text" value={formData.extension} onChange={handleChange} className="form-input" />
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end items-center p-4 bg-slate-50 border-t">
                            <button type="button" onClick={onClose} className="mr-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50">
                                取消
                            </button>
                            <button type="submit" disabled={isRegistering || !!success} className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400">
                                {isRegistering ? <Spinner size="sm" /> : '申請'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};


const Login: React.FC = () => {
  const [username, setUsername] = useState('user');
  const [password, setPassword] = useState('password');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const navigate = useNavigate();
  const auth = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const user = await apiLogin(username, password);
      if (user) {
        localStorage.setItem('rememberMe', rememberMe.toString());
        auth.login(user);
        navigate('/');
      } else {
        setError('無效的使用者帳號或密碼');
      }
    } catch (err) {
      setError('登入時發生錯誤，請稍後再試');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8 space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-slate-800">杏翔週報系統</h1>
            <p className="text-slate-500 mt-2">請登入以繼續</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-700">
                使用者帳號
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="form-input"
                required
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700"
              >
                密碼
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                required
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                />
                <label
                  htmlFor="rememberMe"
                  className="ml-2 block text-sm text-slate-900"
                >
                  記住我
                </label>
              </div>
            </div>
             <div className="text-sm text-center">
                <a href="#" onClick={(e) => { e.preventDefault(); setIsRegisterModalOpen(true); }} className="font-medium text-blue-600 hover:text-blue-500">
                    還沒有帳號嗎？申請一個
                </a>
            </div>
            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-400"
              >
                {isLoading ? <Spinner /> : '登入'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <RegisterModal isOpen={isRegisterModalOpen} onClose={() => setIsRegisterModalOpen(false)} />
    </>
  );
};

export default Login;