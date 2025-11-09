import React, { useState, useEffect, useMemo } from 'react';
import Header from '../components/Header';
import Spinner from '../components/Spinner';
import * as api from '../services/firebaseService';
import { Organization, Contact } from '../types';
import { PlusIcon, XMarkIcon, TrashIcon, PencilSquareIcon, ChevronDownIcon, BuildingOfficeIcon, UserPlusIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const CustomerManagement: React.FC = () => {
    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedOrgId, setExpandedOrgId] = useState<string | null>(null);
    
    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'addOrg' | 'editOrg' | 'addContact' | 'editContact' | null>(null);
    const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
    const [currentContact, setCurrentContact] = useState<Contact | null>(null);

    const fetchOrganizations = async () => {
        setIsLoading(true);
        try {
            const allOrgs = await api.getOrganizations();
            setOrganizations(allOrgs);
        } catch (error) {
            console.error("Failed to fetch organizations:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchOrganizations();
    }, []);

    const filteredOrganizations = useMemo(() => {
        if (!searchTerm) return organizations;
        const lowercasedFilter = searchTerm.toLowerCase();
        return organizations.filter(org =>
            org.name.toLowerCase().includes(lowercasedFilter) ||
            org.id.toLowerCase().includes(lowercasedFilter)
        );
    }, [searchTerm, organizations]);
    
    const handleToggleOrg = (orgId: string) => {
        setExpandedOrgId(prevId => (prevId === orgId ? null : orgId));
    };

    const handleOpenModal = (mode: 'addOrg' | 'editOrg' | 'addContact' | 'editContact', org?: Organization, contact?: Contact) => {
        setModalMode(mode);
        setCurrentOrg(org || null);
        setCurrentContact(contact || null);
        setIsModalOpen(true);
    };
    
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setModalMode(null);
        setCurrentOrg(null);
        setCurrentContact(null);
    };

    const handleSave = async () => {
        await fetchOrganizations();
        handleCloseModal();
    };

    return (
        <div className="min-h-screen bg-slate-100">
            <Header />
            <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                    <h1 className="text-2xl font-bold text-slate-800">客戶資料維護</h1>
                    <div className="w-full md:w-auto flex gap-4">
                        <div className="relative flex-grow">
                             <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                             <input 
                                type="text"
                                placeholder="搜尋機構代碼或名稱..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="form-input pl-10 w-full"
                            />
                        </div>
                        <button onClick={() => handleOpenModal('addOrg')} className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 whitespace-nowrap">
                            <BuildingOfficeIcon className="h-5 w-5 mr-2" />
                            新增機構
                        </button>
                    </div>
                </div>

                <div className="bg-white shadow-md rounded-lg">
                    {isLoading ? (
                         <div className="flex justify-center items-center h-64"><Spinner size="lg"/></div>
                    ) : (
                        <div className="divide-y divide-slate-200">
                            {filteredOrganizations.map(org => (
                                <OrganizationItem 
                                    key={org.id} 
                                    org={org} 
                                    isExpanded={expandedOrgId === org.id}
                                    onToggle={() => handleToggleOrg(org.id)}
                                    onEditOrg={() => handleOpenModal('editOrg', org)}
                                    onAddContact={() => handleOpenModal('addContact', org)}
                                    onEditContact={(contact) => handleOpenModal('editContact', org, contact)}
                                    onRefresh={fetchOrganizations}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </main>
            {isModalOpen && (
                <DataModal 
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    onSave={handleSave}
                    mode={modalMode!}
                    organization={currentOrg}
                    contact={currentContact}
                />
            )}
        </div>
    );
};

const OrganizationItem: React.FC<{
    org: Organization, 
    isExpanded: boolean, 
    onToggle: () => void, 
    onEditOrg: () => void,
    onAddContact: () => void,
    onEditContact: (contact: Contact) => void,
    onRefresh: () => void
}> = ({ org, isExpanded, onToggle, onEditOrg, onAddContact, onEditContact, onRefresh }) => {
    
    const handleDeleteContact = async (contactId: string) => {
        if(window.confirm(`確定要刪除聯絡人 ${org.contacts.find(c=>c.id === contactId)?.name} 嗎？`)){
            await api.deleteContact(org.id, contactId);
            onRefresh();
        }
    }

    return (
        <div>
            <div className="flex items-center p-4 cursor-pointer hover:bg-slate-50" onClick={onToggle}>
                <div className="flex-grow">
                    <h3 className="font-semibold text-slate-800">{org.name}</h3>
                    <p className="text-sm text-slate-500">{org.id}</p>
                </div>
                <div className="flex items-center space-x-2">
                    <button onClick={(e) => { e.stopPropagation(); onEditOrg(); }} className="p-2 text-slate-500 hover:text-blue-600"><PencilSquareIcon className="h-5 w-5"/></button>
                    <ChevronDownIcon className={`h-5 w-5 text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
            </div>
            {isExpanded && (
                <div className="bg-slate-50 p-4 border-t">
                   {org.contacts.length > 0 ? (
                       <div className="space-y-3">
                           {org.contacts.map(contact => (
                               <div key={contact.id} className="flex justify-between items-start bg-white p-3 rounded shadow-sm">
                                   <div>
                                       <p className="font-semibold text-slate-700">{contact.name} <span className="text-sm font-normal text-slate-500">{contact.title}</span></p>
                                       <p className="text-sm text-slate-600">電話: {contact.phone || '-'}</p>
                                       <p className="text-sm text-slate-600">備註: {contact.notes || '-'}</p>
                                   </div>
                                   <div className="flex space-x-1">
                                       <button onClick={() => onEditContact(contact)} className="p-1 text-slate-500 hover:text-blue-600"><PencilSquareIcon className="h-4 w-4"/></button>
                                       <button onClick={() => handleDeleteContact(contact.id)} className="p-1 text-slate-500 hover:text-red-600"><TrashIcon className="h-4 w-4"/></button>
                                   </div>
                               </div>
                           ))}
                       </div>
                   ) : (
                       <p className="text-center text-slate-500 text-sm py-4">尚無聯絡人</p>
                   )}
                   <div className="mt-4">
                       <button onClick={onAddContact} className="w-full flex items-center justify-center text-sm text-blue-600 hover:bg-blue-100 p-2 rounded-md">
                           <UserPlusIcon className="h-5 w-5 mr-2" /> 新增聯絡人
                       </button>
                   </div>
                </div>
            )}
        </div>
    );
};


const DataModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    mode: 'addOrg' | 'editOrg' | 'addContact' | 'editContact';
    organization: Organization | null;
    contact: Contact | null;
}> = ({ isOpen, onClose, onSave, mode, organization, contact }) => {
    const [formData, setFormData] = useState<any>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (mode === 'editOrg' && organization) setFormData(organization);
        else if (mode === 'editContact' && contact) setFormData(contact);
        else setFormData({});
    }, [mode, organization, contact]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            switch(mode) {
                case 'addOrg': await api.addOrganization(formData); break;
                case 'editOrg': await api.updateOrganization(formData); break;
                case 'addContact': await api.addContact(organization!.id, formData); break;
                case 'editContact': await api.updateContact(organization!.id, formData); break;
            }
            onSave();
        } catch (error) {
            alert(`儲存失敗: ${error}`);
        } finally {
            setIsSaving(false);
        }
    };
    
    const title = {
        addOrg: '新增機構', editOrg: '編輯機構',
        addContact: `新增聯絡人至 ${organization?.name}`,
        editContact: `編輯聯絡人`
    }[mode];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="relative w-full max-w-lg bg-white rounded-lg shadow-xl">
                    <form onSubmit={handleSubmit}>
                        <div className="flex justify-between items-center p-4 border-b">
                            <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
                            <button type="button" onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"><XMarkIcon className="w-6 h-6" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            {(mode === 'addOrg' || mode === 'editOrg') && (
                                <>
                                    <div>
                                        <label htmlFor="id" className="block text-sm font-medium text-slate-700">機構代碼 *</label>
                                        <input type="text" id="id" value={formData.id || ''} onChange={handleChange} className="form-input" required disabled={mode === 'editOrg'} />
                                    </div>
                                    <div>
                                        <label htmlFor="name" className="block text-sm font-medium text-slate-700">機構名稱 *</label>
                                        <input type="text" id="name" value={formData.name || ''} onChange={handleChange} className="form-input" required />
                                    </div>
                                </>
                            )}
                            {(mode === 'addContact' || mode === 'editContact') && (
                                <>
                                    <div><label htmlFor="name" className="block text-sm font-medium text-slate-700">姓名 *</label><input type="text" id="name" value={formData.name || ''} onChange={handleChange} className="form-input" required /></div>
                                    <div><label htmlFor="title" className="block text-sm font-medium text-slate-700">職稱</label><input type="text" id="title" value={formData.title || ''} onChange={handleChange} className="form-input" /></div>
                                    <div><label htmlFor="phone" className="block text-sm font-medium text-slate-700">連絡電話</label><input type="text" id="phone" value={formData.phone || ''} onChange={handleChange} className="form-input" /></div>
                                    <div><label htmlFor="notes" className="block text-sm font-medium text-slate-700">備註</label><textarea id="notes" value={formData.notes || ''} onChange={handleChange} rows={3} className="form-textarea" /></div>
                                </>
                            )}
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

export default CustomerManagement;