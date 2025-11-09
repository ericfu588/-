import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import * as api from '../services/firebaseService';
import { ReportEvent, Organization, Contact } from '../types';
import Header from '../components/Header';
import Spinner from '../components/Spinner';
import { PlusIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';

// --- Color Definitions ---
const COLOR_MAP: { [key: string]: { bg: string; text: string; border: string; picker: string; ring: string; } } = {
    blue:   { bg: 'bg-blue-100',    text: 'text-blue-800',    border: 'border-blue-500',    picker: 'bg-blue-500',   ring: 'ring-blue-500' },
    green:  { bg: 'bg-green-100',   text: 'text-green-800',   border: 'border-green-500',   picker: 'bg-green-500',  ring: 'ring-green-500' },
    red:    { bg: 'bg-red-100',     text: 'text-red-800',     border: 'border-red-500',     picker: 'bg-red-500',    ring: 'ring-red-500' },
    yellow: { bg: 'bg-yellow-100',  text: 'text-yellow-800',  border: 'border-yellow-500',  picker: 'bg-yellow-500', ring: 'ring-yellow-500' },
    purple: { bg: 'bg-purple-100',  text: 'text-purple-800',  border: 'border-purple-500',  picker: 'bg-purple-500', ring: 'ring-purple-500' },
    pink:   { bg: 'bg-pink-100',    text: 'text-pink-800',    border: 'border-pink-500',    picker: 'bg-pink-500',   ring: 'ring-pink-500' },
    gray:   { bg: 'bg-slate-100',    text: 'text-slate-800',    border: 'border-slate-500',    picker: 'bg-slate-500',   ring: 'ring-slate-500' }
};
const COLORS_TO_PICK = ['blue', 'green', 'red', 'yellow', 'purple', 'pink', 'gray'];

// --- Date Helpers ---
const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
};

const getWeekId = (d: Date) => {
    const date = new Date(d.getTime());
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
    const week1 = new Date(date.getFullYear(), 0, 4);
    const weekNum = 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
    return `${date.getFullYear()}-W${weekNum < 10 ? '0' : ''}${weekNum}`;
};

const formatDate = (date: Date, format: 'YYYY-MM-DD' | 'MM/DD') => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
    if (format === 'MM/DD') return `${m}/${d}`;
    return `${y}-${m}-${d}`;
};

const WeeklyReport: React.FC = () => {
    const { user } = useAuth();
    const [currentWeekStart, setCurrentWeekStart] = useState(getMonday(new Date()));
    const [events, setEvents] = useState<ReportEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Partial<ReportEvent> | null>(null);
    const [modalDate, setModalDate] = useState<{ date: string, dayName: string } | null>(null);
    const [organizations, setOrganizations] = useState<Organization[]>([]);

    const weekId = useMemo(() => getWeekId(currentWeekStart), [currentWeekStart]);

    useEffect(() => {
        const fetchOrgs = async () => {
            try {
                const orgs = await api.getOrganizations();
                setOrganizations(orgs);
            } catch (error) {
                console.error("Failed to fetch organizations:", error);
            }
        };
        fetchOrgs();
    }, []);

    const fetchEvents = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const fetchedEvents = await api.getEvents(user.id, weekId);
            setEvents(fetchedEvents);
        } catch (error) {
            console.error("Failed to fetch events:", error);
        } finally {
            setIsLoading(false);
        }
    }, [user, weekId]);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    const changeWeek = (days: number) => {
        if (days === 0) {
            setCurrentWeekStart(getMonday(new Date()));
        } else {
            const newDate = new Date(currentWeekStart);
            newDate.setDate(newDate.getDate() + days);
            setCurrentWeekStart(newDate);
        }
    };

    const handleAddEvent = (date: string, dayName: string) => {
        setModalDate({ date, dayName });
        setSelectedEvent({ color: 'blue' }); // Default color
        setIsModalOpen(true);
    };
    
    const handleEditEvent = (event: ReportEvent) => {
        setModalDate({ date: event.date, dayName: '' });
        setSelectedEvent(event);
        setIsModalOpen(true);
    };
    
    const handleSaveEvent = async (eventData: Partial<ReportEvent>) => {
        if (!user) return false;
    
        const dataToSave: Omit<ReportEvent, 'id' | 'userId'> & { id?: string } = {
            date: modalDate!.date,
            weekId: weekId,
            org: eventData.org!,
            contact: eventData.contact!,
            time: eventData.time,
            visitTypes: eventData.visitTypes || [],
            visitOtherText: eventData.visitOtherText,
            relation: eventData.relation,
            willingness: eventData.willingness,
            price: eventData.price,
            system: eventData.system,
            reason: eventData.reason,
            solution: eventData.solution,
            color: eventData.color || 'blue',
            id: eventData.id,
        };
    
        try {
            if (dataToSave.id) {
                await api.updateEvent(user.id, dataToSave as ReportEvent);
            } else {
                await api.addEvent(user.id, dataToSave as Omit<ReportEvent, 'id'|'userId'>);
            }
            await fetchEvents(); // Refresh data
            return true;
        } catch (error) {
            console.error("Failed to save event:", error);
            return false;
        }
    };

    const handleDeleteEvent = async (eventId: string) => {
        if(!user) return;
        try {
            await api.deleteEvent(user.id, eventId);
            await fetchEvents(); // Refresh data
            setIsModalOpen(false);
        } catch (error) {
            console.error("Failed to delete event:", error);
        }
    };

    const weekDays = useMemo(() => {
        return Array.from({ length: 5 }).map((_, i) => {
            const day = new Date(currentWeekStart);
            day.setDate(currentWeekStart.getDate() + i);
            return day;
        });
    }, [currentWeekStart]);

    const weekRangeStr = `${formatDate(weekDays[0], 'MM/DD')} - ${formatDate(weekDays[4], 'MM/DD')}`;

    return (
        <div className="min-h-screen bg-slate-100">
            <Header />
            <nav className="bg-white shadow-sm sticky top-16 z-20">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Desktop Week Navigator */}
                <div className="hidden md:flex justify-center items-center h-16 space-x-4">
                   <button onClick={() => changeWeek(-7)} className="p-2 rounded-full text-slate-600 hover:bg-slate-100" title="上週">
                        <ChevronLeftIcon className="h-5 w-5" />
                   </button>
                   <span className="text-lg font-medium text-slate-700 w-48 text-center">{weekRangeStr}</span>
                   <button onClick={() => changeWeek(7)} className="p-2 rounded-full text-slate-600 hover:bg-slate-100" title="下週">
                        <ChevronRightIcon className="h-5 w-5" />
                   </button>
                   <button onClick={() => changeWeek(0)} className="px-3 py-1.5 text-sm font-medium text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50">
                        本週
                   </button>
                </div>
                {/* Mobile Week Navigator */}
                <div className="md:hidden flex items-center justify-between p-2 border-t">
                    <button onClick={() => changeWeek(-7)} className="p-2 rounded-full text-slate-600 hover:bg-slate-100" title="上週">
                        <ChevronLeftIcon className="h-5 w-5" />
                    </button>
                    <span className="text-md font-medium text-slate-700">{weekRangeStr}</span>
                     <button onClick={() => changeWeek(7)} className="p-2 rounded-full text-slate-600 hover:bg-slate-100" title="下週">
                        <ChevronRightIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => changeWeek(0)} className="px-3 py-1.5 text-sm font-medium text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50">
                        本週
                    </button>
                </div>
              </div>
            </nav>

            <main className="max-w-7xl mx-auto p-4">
                {isLoading ? (
                    <div className="flex justify-center items-center h-64"><Spinner size="lg"/></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-5 md:divide-x md:divide-slate-300 bg-white shadow rounded-lg overflow-hidden">
                        {weekDays.map(day => {
                            const fullDate = formatDate(day, 'YYYY-MM-DD');
                            const dayName = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][day.getDay()];
                            const dayEvents = events
                                .filter(e => e.date === fullDate)
                                .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
                            
                            return (
                                <div key={fullDate} className="day-column p-2 md:border-r md:border-slate-300">
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="font-bold text-lg text-slate-800">{dayName} <span className="text-sm font-normal text-slate-500">{formatDate(day, 'MM/DD')}</span></h3>
                                        <button onClick={() => handleAddEvent(fullDate, `${dayName} ${formatDate(day, 'MM/DD')}`)} className="p-1.5 rounded-full text-blue-600 hover:bg-blue-100">
                                            <PlusIcon className="h-5 w-5" />
                                        </button>
                                    </div>
                                    <div className="space-y-2 min-h-[100px]">
                                        {dayEvents.map(event => <EventCard key={event.id} event={event} onEdit={handleEditEvent} />)}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>

            {isModalOpen && (
                <EventModal 
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveEvent}
                    onDelete={handleDeleteEvent}
                    event={selectedEvent}
                    modalDate={modalDate}
                    organizations={organizations}
                />
            )}
        </div>
    );
};

const EventCard: React.FC<{ event: ReportEvent, onEdit: (event: ReportEvent) => void }> = ({ event, onEdit }) => {
    const color = COLOR_MAP[event.color] || COLOR_MAP.blue;

    let displayVisitTypes = [...(event.visitTypes || [])];
    if (event.visitOtherText) {
        const otherIndex = displayVisitTypes.indexOf('其他');
        if (otherIndex > -1) {
            displayVisitTypes[otherIndex] = `其他: ${event.visitOtherText}`;
        } else {
            displayVisitTypes.push(`其他: ${event.visitOtherText}`);
        }
    }

    return (
        <div onClick={() => onEdit(event)} className={`event-card p-2 rounded-md shadow-sm border-l-4 ${color.bg} ${color.border} cursor-pointer hover:shadow-md transition-shadow`}>
            <div className="flex justify-between items-center">
                <h4 className={`text-sm font-semibold ${color.text} truncate`}>{event.org}</h4>
                {event.time && <span className={`text-xs font-medium ${color.text}`}>{event.time}</span>}
            </div>
            <p className={`text-xs ${color.text} truncate`}>{event.contact}</p>
            {displayVisitTypes.length > 0 && <p className={`text-xs ${color.text} truncate mt-1`}>{displayVisitTypes.join(', ')}</p>}
        </div>
    );
};

const EventModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (eventData: Partial<ReportEvent>) => Promise<boolean>;
    onDelete: (eventId: string) => void;
    event: Partial<ReportEvent> | null;
    modalDate: { date: string, dayName: string } | null;
    organizations: Organization[];
}> = ({ isOpen, onClose, onSave, onDelete, event, modalDate, organizations }) => {
    const [formData, setFormData] = useState<Partial<ReportEvent> & { _selectedOrg?: Organization | null }>({});
    const [isSaving, setIsSaving] = useState(false);
    const [orgSuggestions, setOrgSuggestions] = useState<Organization[]>([]);
    const [isOrgDropdownOpen, setIsOrgDropdownOpen] = useState(false);
    const orgInputRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const initialOrg = organizations.find(o => o.name === event?.org);
        setFormData(event ? { ...event, _selectedOrg: initialOrg } : { color: 'blue' });
    }, [event, organizations]);

     useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (orgInputRef.current && !orgInputRef.current.contains(event.target as Node)) {
                setIsOrgDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { id, value, type } = e.target;
        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            const currentTypes = formData.visitTypes || [];
            if (checked) {
                setFormData(prev => ({ ...prev, visitTypes: [...currentTypes, value] }));
            } else {
                setFormData(prev => ({ ...prev, visitTypes: currentTypes.filter(t => t !== value) }));
            }
        } else {
            setFormData(prev => ({ ...prev, [id]: value }));
        }
    };

    const handleOrgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setFormData(prev => ({...prev, org: value, _selectedOrg: null, contact: ''}));
        if (value.length > 0) {
            const lowerCaseValue = value.toLowerCase();
            const filtered = organizations.filter(org => 
                org.name.toLowerCase().includes(lowerCaseValue) ||
                org.id.toLowerCase().includes(lowerCaseValue)
            ).slice(0, 10);
            setOrgSuggestions(filtered);
            setIsOrgDropdownOpen(true);
        } else {
            setIsOrgDropdownOpen(false);
        }
    };
    
    const handleOrgSelect = (org: Organization) => {
        setFormData(prev => ({...prev, org: org.name, _selectedOrg: org, contact: ''}));
        setIsOrgDropdownOpen(false);
    };
    
    const handleColorChange = (color: string) => {
        setFormData(prev => ({ ...prev, color }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        const success = await onSave(formData);
        setIsSaving(false);
        if (success) {
            onClose();
        }
    };
    
    if (!isOpen) return null;
    
    const isOtherChecked = formData.visitTypes?.includes('其他');
    const contactSuggestions = formData._selectedOrg?.contacts || [];

    return (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="relative w-full max-w-2xl bg-white rounded-lg shadow-xl flex flex-col max-h-[90vh]">
                    <form onSubmit={handleSubmit}>
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b">
                            <h3 id="modal-title" className="text-xl font-semibold text-slate-900">
                                {event?.id ? '編輯行程' : '新增行程'} ({modalDate?.dayName || modalDate?.date})
                            </h3>
                            <button type="button" onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100">
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </div>
                        
                        {/* Body */}
                        <div className="p-6 space-y-4 overflow-y-auto">
                            {/* Basic Info */}
                            <div className="p-4 bg-slate-50 rounded-lg space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="relative" ref={orgInputRef}>
                                        <label htmlFor="org" className="block mb-2 text-sm font-medium text-slate-900">機構名稱 *</label>
                                        <input type="text" id="org" value={formData.org || ''} onChange={handleOrgChange} onFocus={handleOrgChange} className="form-input" placeholder="輸入代碼或名稱搜尋" required autoComplete="off" />
                                         {isOrgDropdownOpen && orgSuggestions.length > 0 && (
                                            <div className="absolute z-10 w-full mt-1 bg-white rounded-md shadow-lg max-h-60 overflow-auto border">
                                                <ul className="py-1">
                                                    {orgSuggestions.map(org => (
                                                        <li key={org.id} onClick={() => handleOrgSelect(org)} className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer">
                                                            {org.id} - {org.name}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="contact" className="block mb-2 text-sm font-medium text-slate-900">拜訪對象 *</label>
                                        <input type="text" id="contact" value={formData.contact || ''} onChange={handleChange} className="form-input" placeholder="請輸入姓名/職稱" required list="contact-suggestions" />
                                        {contactSuggestions.length > 0 && (
                                            <datalist id="contact-suggestions">
                                                {contactSuggestions.map(c => <option key={c.id} value={`${c.name} ${c.title}`} />)}
                                            </datalist>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="time" className="block mb-2 text-sm font-medium text-slate-900">拜訪時間</label>
                                    <div className="relative">
                                        <input type="time" id="time" value={formData.time || ''} onChange={handleChange} className="form-input pr-10" />
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                            <ClockIcon className="w-5 h-5 text-slate-400" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Visit Type */}
                             <div className="p-4 bg-slate-50 rounded-lg">
                                <label className="block mb-3 text-sm font-medium text-slate-900">拜訪事項</label>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {['初次訪視', '需求訪談', '議價', '簽約準備', '輔導上線', '其他'].map(type => (
                                        <div key={type}>
                                            <input type="checkbox" id={type} value={type} checked={formData.visitTypes?.includes(type) || false} onChange={handleChange} className="form-checkbox"/>
                                            <label htmlFor={type} className="ml-2 text-sm font-medium text-slate-700">{type}</label>
                                        </div>
                                    ))}
                                </div>
                                {isOtherChecked && (
                                    <div className="mt-3">
                                        <input type="text" id="visitOtherText" value={formData.visitOtherText || ''} onChange={handleChange} className="form-input" placeholder="請填寫其他事項內容" />
                                    </div>
                                )}
                            </div>
                            
                            {/* Visit Result */}
                            <div className="p-4 bg-slate-50 rounded-lg space-y-4">
                               <label className="block text-sm font-medium text-slate-900">拜訪結果分析</label>
                               <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                   <div>
                                       <label htmlFor="relation" className="block mb-2 text-sm font-medium text-slate-700">關係維護</label>
                                       <select id="relation" value={formData.relation || ''} onChange={handleChange} className="form-select">
                                           <option value="">未選擇</option><option value="良">良</option><option value="尚可">尚可</option><option value="劣">劣</option>
                                       </select>
                                   </div>
                                   <div>
                                       <label htmlFor="willingness" className="block mb-2 text-sm font-medium text-slate-700">簽約意願</label>
                                       <select id="willingness" value={formData.willingness || ''} onChange={handleChange} className="form-select">
                                           <option value="">未選擇</option><option value="是">是</option><option value="否">否</option>
                                       </select>
                                   </div>
                                   <div>
                                       <label htmlFor="price" className="block mb-2 text-sm font-medium text-slate-700">議價結果 (元)</label>
                                       <input type="number" id="price" value={formData.price || ''} onChange={handleChange} className="form-input" placeholder="請輸入金額" />
                                   </div>
                               </div>
                               <div>
                                   <label htmlFor="system" className="block mb-2 text-sm font-medium text-slate-700">系統維護 (說明)</label>
                                   <textarea id="system" value={formData.system || ''} onChange={handleChange} rows={2} className="form-textarea" placeholder="系統維護說明..."></textarea>
                               </div>
                           </div>

                            {/* Notes */}
                           <div className="p-4 bg-slate-50 rounded-lg space-y-4">
                               <div>
                                   <label htmlFor="reason" className="block mb-2 text-sm font-medium text-slate-900">拜訪過程原因 (簡述重點)</label>
                                   <textarea id="reason" value={formData.reason || ''} onChange={handleChange} rows={3} className="form-textarea" placeholder="請簡述重點..."></textarea>
                               </div>
                               <div>
                                   <label htmlFor="solution" className="block mb-2 text-sm font-medium text-slate-900">問題解決建議</label>
                                   <textarea id="solution" value={formData.solution || ''} onChange={handleChange} rows={3} className="form-textarea" placeholder="請輸入建議..."></textarea>
                               </div>
                           </div>
                           
                           {/* Color Picker */}
                            <div className="p-4 bg-slate-50 rounded-lg">
                                <label className="block mb-3 text-sm font-medium text-slate-900">顏色標記</label>
                                <div className="flex flex-wrap gap-3">
                                    {COLORS_TO_PICK.map(colorName => (
                                        <button key={colorName} type="button" onClick={() => handleColorChange(colorName)} className={`w-8 h-8 rounded-full ${COLOR_MAP[colorName].picker} border-2 ${formData.color === colorName ? `${COLOR_MAP[colorName].ring} ring-offset-2 ring-2` : 'border-transparent'}`}></button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex justify-between items-center p-4 bg-slate-50 border-t">
                            <div>
                                {event?.id && (
                                    <button type="button" onClick={() => onDelete(event.id!)} className="flex items-center text-sm font-medium text-red-600 hover:text-red-800">
                                        <TrashIcon className="w-4 h-4 mr-1"/> 刪除行程
                                    </button>
                                )}
                            </div>
                            <button type="submit" disabled={isSaving} className="w-full md:w-auto flex justify-center items-center py-2.5 px-5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300 disabled:bg-blue-400">
                                {isSaving ? <Spinner size="sm" /> : '儲存'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default WeeklyReport;