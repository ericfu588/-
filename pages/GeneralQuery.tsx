import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from '../components/Header';
import Spinner from '../components/Spinner';
import * as api from '../services/firebaseService';
import { User, ReportEvent } from '../types';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import EventDetailModal from '../components/EventDetailModal';

// --- Color Definitions ---
const COLOR_MAP: { [key: string]: { bg: string; text: string; border: string; } } = {
    blue:   { bg: 'bg-blue-100',    text: 'text-blue-800',    border: 'border-blue-500'   },
    green:  { bg: 'bg-green-100',   text: 'text-green-800',   border: 'border-green-500'  },
    red:    { bg: 'bg-red-100',     text: 'text-red-800',     border: 'border-red-500'    },
    yellow: { bg: 'bg-yellow-100',  text: 'text-yellow-800',  border: 'border-yellow-500' },
    purple: { bg: 'bg-purple-100',  text: 'text-purple-800',  border: 'border-purple-500' },
    pink:   { bg: 'bg-pink-100',    text: 'text-pink-800',    border: 'border-pink-500'   },
    gray:   { bg: 'bg-slate-100',    text: 'text-slate-800',    border: 'border-slate-500'   }
};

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

const GeneralQuery: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [currentWeekStart, setCurrentWeekStart] = useState(getMonday(new Date()));
    const [reportData, setReportData] = useState<Record<string, ReportEvent[]>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(false);
    const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
    const [viewedEvent, setViewedEvent] = useState<{ event: ReportEvent, userName: string } | null>(null);

    const weekId = useMemo(() => getWeekId(currentWeekStart), [currentWeekStart]);

    useEffect(() => {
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
        fetchUsers();
    }, []);

    const handleUserSelection = (userId: string) => {
        setSelectedUserIds(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedUserIds(users.map(u => u.id));
        } else {
            setSelectedUserIds([]);
        }
    };

    const handleQuery = useCallback(async () => {
        if (selectedUserIds.length === 0) {
            setReportData({});
            return;
        }
        setIsDataLoading(true);
        try {
            const promises = selectedUserIds.map(id => api.getEvents(id, weekId));
            const results = await Promise.all(promises);
            const newReportData: Record<string, ReportEvent[]> = {};
            selectedUserIds.forEach((id, index) => {
                newReportData[id] = results[index];
            });
            setReportData(newReportData);
        } catch (error) {
            console.error("Failed to fetch reports:", error);
        } finally {
            setIsDataLoading(false);
        }
    }, [selectedUserIds, weekId]);
    
    useEffect(() => {
        handleQuery();
    }, [handleQuery]);

    const changeWeek = (days: number) => {
        if (days === 0) {
            setCurrentWeekStart(getMonday(new Date()));
        } else {
            const newDate = new Date(currentWeekStart);
            newDate.setDate(newDate.getDate() + days);
            setCurrentWeekStart(newDate);
        }
    };
    
    const handleViewEvent = (event: ReportEvent, userName: string) => {
        setViewedEvent({ event, userName });
    };

    const handleCloseModal = () => {
        setViewedEvent(null);
    };

    const weekDays = useMemo(() => {
        return Array.from({ length: 5 }).map((_, i) => {
            const day = new Date(currentWeekStart);
            day.setDate(currentWeekStart.getDate() + i);
            return day;
        });
    }, [currentWeekStart]);

    const weekRangeStr = `${formatDate(weekDays[0], 'MM/DD')} - ${formatDate(weekDays[4], 'MM/DD')}`;
    const allSelected = selectedUserIds.length > 0 && selectedUserIds.length === users.length;
    const isIndeterminate = selectedUserIds.length > 0 && selectedUserIds.length < users.length;
    
    let resultsContent;
    if (isDataLoading) {
        resultsContent = <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
    } else if (selectedUserIds.length === 0) {
        resultsContent = <div className="text-center bg-white p-8 rounded-lg shadow-md text-slate-500">請先選擇人員以查詢週報</div>;
    } else if (viewMode === 'calendar') {
        resultsContent = (
            <div className="grid grid-cols-1 md:grid-cols-5 md:divide-x md:divide-slate-300 bg-white shadow rounded-lg overflow-hidden">
               {weekDays.map(day => {
                    const fullDate = formatDate(day, 'YYYY-MM-DD');
                    const dayName = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][day.getDay()];
                    return(
                        <div key={fullDate} className="p-2">
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg text-slate-800">{dayName} <span className="text-sm font-normal text-slate-500">{formatDate(day, 'MM/DD')}</span></h3>
                            </div>
                            <div className="space-y-4">
                                {selectedUserIds.map(userId => {
                                    const userEvents = reportData[userId]?.filter(e => e.date === fullDate)
                                        .sort((a,b) => (a.time || '99:99').localeCompare(b.time || '99:99')) || [];
                                    if(userEvents.length === 0) return null;

                                    const user = users.find(u => u.id === userId);
                                    return(
                                        <div key={userId}>
                                            <h4 className="font-semibold text-blue-700 text-sm mb-1">{user?.name}</h4>
                                            <div className="space-y-2">
                                                {userEvents.map(event => <EventCard key={event.id} event={event} onView={() => handleViewEvent(event, user!.name)} />)}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )
               })}
            </div>
        );
    } else { // viewMode === 'list'
        resultsContent = (
            <div className="space-y-6">
                {selectedUserIds.map(userId => {
                    const user = users.find(u => u.id === userId);
                    const userEvents = reportData[userId] || [];

                    if (userEvents.length === 0) {
                        return (
                            <div key={userId} className="bg-white p-4 rounded-lg shadow">
                                <h3 className="text-lg font-bold text-slate-800">{user?.name}</h3>
                                <p className="text-slate-500 mt-2">本週無行程記錄</p>
                            </div>
                        );
                    }

                    return (
                        <div key={userId} className="bg-white p-4 md:p-6 rounded-lg shadow">
                            <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-4">{user?.name}</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                {weekDays.map(day => {
                                    const fullDate = formatDate(day, 'YYYY-MM-DD');
                                    const dayName = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][day.getDay()];
                                    const eventsForDay = userEvents
                                        .filter(e => e.date === fullDate)
                                        .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

                                    return (
                                        <div key={fullDate} className="bg-slate-50 rounded-md p-3">
                                            <h4 className="font-semibold text-slate-600 mb-2 text-sm border-b pb-1">
                                                {dayName} ({formatDate(day, 'MM/DD')})
                                            </h4>
                                            <div className="space-y-2">
                                                {eventsForDay.length > 0 ? (
                                                    eventsForDay.map(event => <EventCard key={event.id} event={event} onView={() => handleViewEvent(event, user!.name)} />)
                                                ) : (
                                                    <p className="text-xs text-slate-400">無行程</p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100">
            <Header />
            <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <h1 className="text-2xl font-bold text-slate-800 mb-6">週報總查詢</h1>
                
                <div className="bg-white p-6 rounded-lg shadow-md mb-8">
                    <h2 className="text-lg font-semibold text-slate-700 mb-4">查詢條件</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* User Selection */}
                        <div className="md:col-span-2">
                             <label className="block text-sm font-medium text-slate-600 mb-2">選擇人員</label>
                            {isLoading ? (
                                <Spinner />
                            ) : (
                                <div className="max-h-40 overflow-y-auto border border-slate-300 rounded-md p-3 space-y-2">
                                    <div className="flex items-center">
                                        <input type="checkbox" id="select-all" checked={allSelected} ref={el => { if (el) { el.indeterminate = isIndeterminate; } }} onChange={handleSelectAll} className="form-checkbox" />
                                        <label htmlFor="select-all" className="ml-2 text-sm font-medium text-slate-800">全選</label>
                                    </div>
                                    <hr className="my-1"/>
                                    {users.map(user => (
                                        <div key={user.id} className="flex items-center">
                                            <input type="checkbox" id={`user-${user.id}`} checked={selectedUserIds.includes(user.id)} onChange={() => handleUserSelection(user.id)} className="form-checkbox"/>
                                            <label htmlFor={`user-${user.id}`} className="ml-2 text-sm text-slate-700">{user.name}</label>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        {/* Week Selection */}
                        <div>
                           <label className="block text-sm font-medium text-slate-600 mb-2">選擇週別</label>
                           <div className="flex items-center justify-center space-x-2 border border-slate-300 rounded-md p-2">
                               <button onClick={() => changeWeek(-7)} className="p-2 rounded-full text-slate-600 hover:bg-slate-100" title="上週">
                                    <ChevronLeftIcon className="h-5 w-5" />
                               </button>
                               <span className="text-md font-medium text-slate-700 w-32 text-center">{weekRangeStr}</span>
                               <button onClick={() => changeWeek(7)} className="p-2 rounded-full text-slate-600 hover:bg-slate-100" title="下週">
                                    <ChevronRightIcon className="h-5 w-5" />
                               </button>
                               <button onClick={() => changeWeek(0)} className="px-3 py-1 text-xs font-medium text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50">
                                    本週
                               </button>
                           </div>
                        </div>
                    </div>
                </div>

                {/* Results */}
                <div>
                     <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-700">查詢結果</h2>
                        <div className="inline-flex rounded-md shadow-sm" role="group">
                            <button
                                type="button"
                                onClick={() => setViewMode('calendar')}
                                className={`px-4 py-2 text-sm font-medium rounded-l-lg border transition-colors duration-200 ${
                                    viewMode === 'calendar'
                                        ? 'bg-blue-600 text-white border-blue-600 z-10'
                                        : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                日曆模式
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                className={`px-4 py-2 text-sm font-medium rounded-r-lg border transition-colors duration-200 ${
                                    viewMode === 'list'
                                        ? 'bg-blue-600 text-white border-blue-600 z-10'
                                        : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                列表模式
                            </button>
                        </div>
                     </div>
                     {resultsContent}
                </div>
            </main>
            {viewedEvent && (
                <EventDetailModal
                    isOpen={!!viewedEvent}
                    onClose={handleCloseModal}
                    event={viewedEvent.event}
                    userName={viewedEvent.userName}
                />
            )}
        </div>
    );
};


const EventCard: React.FC<{ event: ReportEvent, onView?: () => void }> = ({ event, onView }) => {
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
        <div 
          onClick={onView}
          className={`p-2 rounded-md border-l-4 ${color.bg} ${color.border} ${onView ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}
        >
            <div className="flex justify-between items-center">
                <h4 className={`text-sm font-semibold ${color.text} truncate`}>{event.org}</h4>
                {event.time && <span className={`text-xs font-medium ${color.text}`}>{event.time}</span>}
            </div>
            <p className={`text-xs ${color.text} truncate`}>{event.contact}</p>
            {displayVisitTypes.length > 0 && <p className={`text-xs ${color.text} truncate mt-1`}>{displayVisitTypes.join(', ')}</p>}
        </div>
    );
};


export default GeneralQuery;