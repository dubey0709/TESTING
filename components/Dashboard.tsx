
import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { BatteryRecord, DailyOperationalRecord } from '../types';
import { Activity, Battery, AlertTriangle, CheckCircle2, TrendingUp, Sparkles, Banknote, RefreshCw, Clock, MapPin, User as UserIcon, CloudOff, ShieldAlert } from 'lucide-react';
import { isToday, format, parseISO } from 'date-fns';
import { isCloudConnected } from '../services/firebaseService';

interface DashboardProps {
  records: BatteryRecord[];
  opRecords: DailyOperationalRecord[];
  aiAnalysis: string | null;
  isAnalyzing: boolean;
  onRefreshAnalysis: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ records, opRecords, aiAnalysis, isAnalyzing, onRefreshAnalysis }) => {
  // Aggregate stats
  const totalScans = records.length;
  const statusCounts = records.reduce((acc, curr) => {
    acc[curr.status] = (acc[curr.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const todayOps = opRecords.filter(r => isToday(new Date(r.date)));
  const totalTodaySwaps = todayOps.reduce((sum, r) => sum + (r.firstSwaps + r.subsequentSwaps), 0);
  const totalTodayCash = todayOps.reduce((sum, r) => sum + r.cashCollected, 0);

  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  const stationData = records.reduce((acc, curr) => {
    const existing = acc.find(a => a.name === curr.stationId);
    if (existing) {
      existing.count += 1;
    } else {
      acc.push({ name: curr.stationId, count: 1 });
    }
    return acc;
  }, [] as { name: string; count: number }[]).sort((a, b) => b.count - a.count).slice(0, 5);

  const combinedActivity = [
    ...records.map(r => ({ ...r, type: 'SCAN', date: r.timestamp })),
    ...opRecords.map(r => ({ ...r, type: 'CLOSURE', date: r.date }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);

  return (
    <div className="space-y-6 pb-20">
      {/* Connectivity/Permission Warning */}
      {!isCloudConnected ? (
        <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-4 border border-amber-200 text-amber-800">
          <CloudOff className="h-5 w-5 flex-shrink-0" />
          <div className="text-xs font-bold">
            <p>LOCAL MODE: Firebase not configured.</p>
            <p className="font-normal opacity-80">Data entered on this device will NOT sync to other users until Cloud Keys are added.</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl bg-blue-50 p-4 border border-blue-200 text-blue-800">
          <ShieldAlert className="h-5 w-5 flex-shrink-0" />
          <div className="text-xs font-bold">
            <p>SYSTEM CHECK: Firestore connected.</p>
            <p className="font-normal opacity-80">If you see "Permission Denied" in the console, please update your Firestore Security Rules.</p>
          </div>
        </div>
      )}

      {/* High-Level Ops Stats */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white shadow-lg shadow-emerald-200">
          <div className="rounded-full bg-white/20 p-3">
            <RefreshCw className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Today's Total Swaps</p>
            <p className="text-3xl font-black">{totalTodaySwaps}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-lg shadow-slate-100">
          <div className="rounded-full bg-emerald-50 p-3 text-emerald-600">
            <Banknote className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Today's Cash Collection</p>
            <p className="text-3xl font-black text-slate-800">₹{totalTodayCash.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Total Inventory Scans" value={totalScans} icon={<Activity className="text-emerald-600" />} />
        <StatCard title="Healthy Units" value={statusCounts['Available'] || 0} icon={<CheckCircle2 className="text-emerald-600" />} />
        <StatCard title="On Charge" value={statusCounts['Charging'] || 0} icon={<Battery className="text-amber-500" />} />
        <StatCard title="Faulty Units" value={statusCounts['Faulty'] || 0} icon={<AlertTriangle className="text-rose-600" />} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Distribution */}
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">Inventory Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Top Stations */}
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">Station Activity (Scans)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stationData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={10} />
                <YAxis fontSize={10} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-600" /> Recent Live Activity
          </h3>
          <span className="text-[10px] font-bold text-slate-400">Showing last 10 actions</span>
        </div>
        <div className="divide-y divide-slate-50">
          {combinedActivity.length > 0 ? combinedActivity.map((activity, idx) => (
            <div key={idx} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-4">
                <div className={`rounded-lg p-2 ${activity.type === 'SCAN' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  {activity.type === 'SCAN' ? <RefreshCw className="h-4 w-4" /> : <Banknote className="h-4 w-4" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    {activity.type === 'SCAN' ? `Battery Scanned: ${activity.serialNumber}` : `Daily Closure: ₹${activity.cashCollected}`}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                      <UserIcon className="h-3 w-3" /> {activity.operatorName}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                      <MapPin className="h-3 w-3" /> {activity.stationId}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase">{format(parseISO(activity.date), 'HH:mm')}</p>
                <p className="text-[9px] font-medium text-slate-300 uppercase">{format(parseISO(activity.date), 'dd MMM')}</p>
              </div>
            </div>
          )) : (
            <div className="py-12 text-center text-slate-400 italic text-sm">No activity recorded yet today.</div>
          )}
        </div>
      </div>

      {/* AI Analysis Section */}
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h3 className="font-bold text-emerald-900">AI Operational Insights</h3>
          </div>
          <button 
            onClick={onRefreshAnalysis}
            disabled={isAnalyzing || records.length === 0}
            className="text-sm font-medium text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
          >
            {isAnalyzing ? "Analyzing..." : "Refresh Analysis"}
          </button>
        </div>
        
        {aiAnalysis ? (
          <p className="leading-relaxed text-emerald-800/80">
            {aiAnalysis}
          </p>
        ) : (
          <p className="text-emerald-400 italic">
            Get an AI-powered summary of today's battery health and station performance.
          </p>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) => (
  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <div className="rounded-lg bg-gray-50 p-2">{icon}</div>
      <TrendingUp className="h-4 w-4 text-gray-300" />
    </div>
    <div className="mt-4">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{title}</p>
    </div>
  </div>
);

export default Dashboard;