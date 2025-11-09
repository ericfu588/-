import React from 'react';
import { ReportEvent } from '../types';
import { XMarkIcon, ClockIcon, BuildingOfficeIcon, UserIcon, TagIcon, CurrencyDollarIcon, ChatBubbleBottomCenterTextIcon, LightBulbIcon, WrenchScrewdriverIcon, StarIcon } from '@heroicons/react/24/outline';

const COLOR_MAP: { [key: string]: { bg: string; text: string; border: string; } } = {
    blue:   { bg: 'bg-blue-50',    text: 'text-blue-800',    border: 'border-blue-500'   },
    green:  { bg: 'bg-green-50',   text: 'text-green-800',   border: 'border-green-500'  },
    red:    { bg: 'bg-red-50',     text: 'text-red-800',     border: 'border-red-500'    },
    yellow: { bg: 'bg-yellow-50',  text: 'text-yellow-800',  border: 'border-yellow-500' },
    purple: { bg: 'bg-purple-50',  text: 'text-purple-800',  border: 'border-purple-500' },
    pink:   { bg: 'bg-pink-50',    text: 'text-pink-800',    border: 'border-pink-500'   },
    gray:   { bg: 'bg-slate-50',    text: 'text-slate-800',    border: 'border-slate-500'   }
};

interface EventDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    event: ReportEvent | null;
    userName: string | null;
}

const DetailItem: React.FC<{ icon: React.ElementType, label: string, value?: string | number | null, children?: React.ReactNode }> = ({ icon: Icon, label, value, children }) => {
    const displayValue = value === null || value === undefined || value === '' ? '未填寫' : value;
    const isPlaceholder = displayValue === '未填寫';

    return (
        <div className="flex items-start">
            <Icon className="h-5 w-5 text-slate-500 mt-0.5 flex-shrink-0" />
            <div className="ml-3">
                <p className="text-sm font-medium text-slate-600">{label}</p>
                {children ? (
                     children
                ) : (
                    <p className={`text-base text-slate-800 ${isPlaceholder ? 'italic text-slate-500' : ''}`}>{displayValue}</p>
                )}
            </div>
        </div>
    );
};


const EventDetailModal: React.FC<EventDetailModalProps> = ({ isOpen, onClose, event, userName }) => {
    if (!isOpen || !event) return null;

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
        <div className="fixed inset-0 z-40 bg-black bg-opacity-60 overflow-y-auto" onClick={onClose} aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className={`relative w-full max-w-2xl bg-white rounded-lg shadow-xl flex flex-col max-h-[90vh] ${color.border} border-t-4`} onClick={(e) => e.stopPropagation()}>
                    {/* Header */}
                    <div className="flex justify-between items-center p-4 border-b">
                        <h3 id="modal-title" className="text-xl font-semibold text-slate-900">
                           {userName} 的行程明細
                        </h3>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100">
                            <XMarkIcon className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-6 space-y-6 overflow-y-auto">
                        <div className={`p-4 ${color.bg} rounded-lg grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4`}>
                            <DetailItem icon={BuildingOfficeIcon} label="機構名稱" value={event.org} />
                            <DetailItem icon={UserIcon} label="拜訪對象" value={event.contact} />
                            <DetailItem icon={ClockIcon} label="拜訪時間" value={`${event.date} ${event.time || ''}`} />
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-md font-semibold text-slate-700 border-b pb-1">拜訪內容</h4>
                            <DetailItem icon={TagIcon} label="拜訪事項">
                                {displayVisitTypes.length > 0 ? (
                                    <ul className="list-disc list-inside space-y-1">
                                        {displayVisitTypes.map((type, i) => <li key={i} className="text-base text-slate-800">{type}</li>)}
                                    </ul>
                                ) : <p className="text-base text-slate-500 italic">未填寫</p>}
                            </DetailItem>
                            <DetailItem icon={ChatBubbleBottomCenterTextIcon} label="拜訪過程原因 (簡述重點)" value={event.reason} />
                            <DetailItem icon={LightBulbIcon} label="問題解決建議" value={event.solution} />
                        </div>
                        
                         <div className="space-y-4">
                            <h4 className="text-md font-semibold text-slate-700 border-b pb-1">拜訪結果分析</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                               <DetailItem icon={StarIcon} label="關係維護" value={event.relation || '未選擇'} />
                               <DetailItem icon={StarIcon} label="簽約意願" value={event.willingness || '未選擇'} />
                               <DetailItem icon={CurrencyDollarIcon} label="議價結果 (元)" value={event.price} />
                            </div>
                            <DetailItem icon={WrenchScrewdriverIcon} label="系統維護 (說明)" value={event.system} />
                        </div>

                    </div>
                    {/* Footer */}
                     <div className="flex justify-end items-center p-4 bg-slate-50 border-t">
                        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">
                            關閉
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventDetailModal;
