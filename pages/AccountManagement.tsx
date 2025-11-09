
import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Spinner from '../components/Spinner';
import * as api from '../services/firebaseService';
import { User } from '../types';
import { PlusIcon, XMarkIcon, TrashIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../hooks/useAuth';

const AccountManagement: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            const allUsers = await api.getUsers();
            setUsers(allUsers);
        } catch (error) {
            console.error("Failed to fetch users:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleAddUser = () => {
        setSelectedUser(null);
        setIsModalOpen(true);
    };

    const handleEditUser = (user: User) => {
        setSelectedUser(user);
        setIsModalOpen(true);
    };
    
    const handleDeleteUser = async (userId: string) => {
        if(window.confirm('確定要刪除此使用者嗎？此操作無法復原。')) {
            try {
                await api.deleteUser(userId);
                await fetchUsers(); // Refresh
            } catch (error) {
                console.error("Failed to delete user:", error);
                alert("刪除失敗");
            }
        }
    };

    const handleSaveUser = async (userData: Partial<User>) => {
        try {
            if (userData.id) {
                await api.updateUser(userData as User);
            } else {
                await api.addUser(userData);
            }
            await fetchUsers(); // Refresh
            return true;
        } catch (error) {
            console.error("Failed to save user:", error);
            alert(`儲存失敗: ${error}`);
            return false;
        }
    };

    return (
        <div className="min-h-screen bg-slate-100">
            <Header />
            <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-slate-800">帳號維護</h1>
                    <button onClick={handleAddUser} className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
                        <PlusIcon className="h-5 w-5 mr-2" />
                        新增使用者
                    </button>
                </div>

                <div className="bg-white shadow-md rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        {isLoading ? (
                             <div className="flex justify-center items-center h-64"><Spinner size="lg"/></div>
                        ) : (
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">姓名</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">員工代碼</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">帳號</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">部門</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">權限</th>
                                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">操作</span></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-200">
                                {users.map((user) => (
                                    <tr key={user.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{user.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{user.employeeId || '-'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{user.username}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{user.department || '-'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                            <div className="flex flex-col">
                                                {user.permissions.canViewGeneralQuery && <span className="text-green-700">週報總查詢</span>}
                                                {user.permissions.canManageAccounts && <span className="text-red-700">帳號維護</span>}
                                                {user.permissions.canManageCustomers && <span className="text-purple-700">客戶資料維護</span>}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                            <button onClick={() => handleEditUser(user)} className="text-blue-600 hover:text-blue-900" title="編輯"><PencilSquareIcon className="h-5 w-5"/></button>
                                            <button onClick={() => handleDeleteUser(user.id)} className="text-red-600 hover:text-red-900" title="刪除"><TrashIcon className="h-5 w-5" /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        )}
                    </div>
                </div>
            </main>
            {isModalOpen && (
                <UserModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveUser}
                    user={selectedUser}
                />
            )}
        </div>
    );
};

const UserModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (userData: Partial<User>) => Promise<boolean>;
    user: User | null;
}> = ({ isOpen, onClose, onSave, user }) => {
    const { user: currentUser, updateUser: updateCurrentUser } = useAuth();
    const [formData, setFormData] = useState<Partial<User>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const initialPermissions = { canViewGeneralQuery: false, canManageAccounts: false, canManageCustomers: false };
        setFormData(user ? { ...user } : { permissions: initialPermissions });
    }, [user]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handlePermissionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            permissions: {
                ...prev.permissions,
                [id]: checked,
            },
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        const success = await onSave(formData);
        setIsSaving(false);
        if (success) {
            // If the currently logged-in user is editing their own data, update the auth context
            if (currentUser && currentUser.id === formData.id) {
                updateCurrentUser(formData as User);
            }
            onClose();
        }
    };
    
    if(!isOpen) return null;

    return (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="relative w-full max-w-lg bg-white rounded-lg shadow-xl">
                    <form onSubmit={handleSubmit}>
                        <div className="flex justify-between items-center p-4 border-b">
                            <h3 className="text-xl font-semibold text-slate-900">{user ? '編輯使用者' : '新增使用者'}</h3>
                            <button type="button" onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100">
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-slate-700">姓名 *</label>
                                    <input type="text" id="name" value={formData.name || ''} onChange={handleChange} className="form-input" required />
                                </div>
                                <div>
                                    <label htmlFor="employeeId" className="block text-sm font-medium text-slate-700">員工代碼</label>
                                    <input type="text" id="employeeId" value={formData.employeeId || ''} onChange={handleChange} className="form-input" />
                                </div>
                                <div>
                                    <label htmlFor="username" className="block text-sm font-medium text-slate-700">帳號 *</label>
                                    <input type="text" id="username" value={formData.username || ''} onChange={handleChange} className="form-input" required />
                                </div>
                                <div>
                                    <label htmlFor="department" className="block text-sm font-medium text-slate-700">部門</label>
                                    <input type="text" id="department" value={formData.department || ''} onChange={handleChange} className="form-input" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-slate-700">密碼 {user ? '(留空表示不變更)' : '*'}</label>
                                <input type="password" id="password" value={formData.password || ''} onChange={handleChange} className="form-input" required={!user} />
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="phone" className="block text-sm font-medium text-slate-700">電話</label>
                                    <input type="text" id="phone" value={formData.phone || ''} onChange={handleChange} className="form-input" />
                                </div>
                                <div>
                                    <label htmlFor="extension" className="block text-sm font-medium text-slate-700">分機</label>
                                    <input type="text" id="extension" value={formData.extension || ''} onChange={handleChange} className="form-input" />
                                </div>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-slate-700">權限</label>
                                <div className="mt-2 space-y-2">
                                    <div className="flex items-center">
                                        <input type="checkbox" id="canViewGeneralQuery" checked={formData.permissions?.canViewGeneralQuery || false} onChange={handlePermissionChange} className="form-checkbox"/>
                                        <label htmlFor="canViewGeneralQuery" className="ml-2 text-sm text-slate-700">可檢視「週報總查詢」</label>
                                    </div>
                                     <div className="flex items-center">
                                        <input type="checkbox" id="canManageAccounts" checked={formData.permissions?.canManageAccounts || false} onChange={handlePermissionChange} className="form-checkbox"/>
                                        <label htmlFor="canManageAccounts" className="ml-2 text-sm text-slate-700">可使用「帳號維護」功能</label>
                                    </div>
                                    <div className="flex items-center">
                                        <input type="checkbox" id="canManageCustomers" checked={formData.permissions?.canManageCustomers || false} onChange={handlePermissionChange} className="form-checkbox"/>
                                        <label htmlFor="canManageCustomers" className="ml-2 text-sm text-slate-700">可使用「客戶資料維護」功能</label>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end items-center p-4 bg-slate-50 border-t">
                             <button type="button" onClick={onClose} className="mr-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50">取消</button>
                             <button type="submit" disabled={isSaving} className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400">
                                {isSaving ? <Spinner size="sm" /> : '儲存'}
                             </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AccountManagement;