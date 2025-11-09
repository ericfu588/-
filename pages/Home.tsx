import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Header';
import { BriefcaseIcon, MagnifyingGlassIcon, UsersIcon, BuildingOfficeIcon } from '@heroicons/react/24/outline';

const Home: React.FC = () => {
  const { user } = useAuth();

  const features = [
    {
      name: '工作週報維護',
      path: '/report',
      icon: BriefcaseIcon,
      description: '新增、編輯或刪除您的個人週報內容。',
      permission: true,
    },
    {
      name: '週報總查詢',
      path: '/query',
      icon: MagnifyingGlassIcon,
      description: '查詢並檢視多位團隊成員的週報。',
      permission: user?.permissions.canViewGeneralQuery,
    },
    {
      name: '客戶資料維護',
      path: '/customers',
      icon: BuildingOfficeIcon,
      description: '管理機構與聯絡人資料。',
      permission: user?.permissions.canManageCustomers,
    },
    {
      name: '帳號維護',
      path: '/accounts',
      icon: UsersIcon,
      description: '管理系統使用者帳號與權限設定。',
      permission: user?.permissions.canManageAccounts,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            歡迎回來, {user?.name}
          </h1>
          <p className="mt-4 text-lg text-slate-600">請選擇您要使用的功能</p>
        </div>
        <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) =>
            feature.permission ? (
              <Link
                key={feature.name}
                to={feature.path}
                className="group block p-8 bg-white rounded-xl shadow-lg hover:shadow-2xl transition-shadow duration-300"
              >
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 text-blue-600">
                  <feature.icon className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="mt-6">
                  <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors duration-300">
                    {feature.name}
                  </h3>
                  <p className="mt-2 text-base text-slate-500">
                    {feature.description}
                  </p>
                </div>
              </Link>
            ) : null
          )}
        </div>
      </main>
    </div>
  );
};

export default Home;