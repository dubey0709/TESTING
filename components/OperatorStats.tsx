
import React, { useState, useMemo } from 'react';
import { DailyOperationalRecord, BatteryRecord, STATIONS } from '../types';
import { 
  Users, Banknote, RefreshCw, Award, Scan, TrendingUp, 
  IndianRupee, Calendar, Trophy, Medal, Filter, ChevronDown,
  ArrowUpRight, BarChart3, Target, Clock, ArrowRight, Download,
  Zap, ZapOff, Coins, Save, CheckCircle2, MapPin
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, Legend, AreaChart, Area
} from 'recharts';
import { subDays, eachDayOfInterval, format, isSameDay, startOfDay } from 'date-fns';
import { firebaseService } from '../services/firebaseService';

const PRICE_FIRST = 145;
const PRICE_SECOND = 70;

interface OperatorStatsProps {
  opRecords: DailyOperationalRecord[];
  inventoryRecords: BatteryRecord[];
}

interface TrendPoint {
  dateLabel: string;
  date: Date;
  swaps: number;
  cash: number;
  scans: number;
}

interface OperatorMetric {
  name: string;
  swaps: number;
  firstSwaps: number;
  subsequentSwaps: number;
  cash: number;
  scans: number;
  sevenDayCash: number;
  sevenDaySwaps: number;
  sevenDayScans: number;
  trend: TrendPoint[];
}

const SWAP_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];
const CASH_COLORS = ['#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f'];

const OperatorAvatar = ({ name, className = "h-6 w-6" }: { name: string; className?: string }) => (
  <div className={`${className} overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200`}>
    <img 
      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`} 
      alt={name} 
      className="h-full w-full object-cover" 
    />
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xl ring-1 ring-slate-900/5">
        <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
        <div className="space-y-3">
          {payload.map((entry: any, index: number) => {
            const name = entry.name || entry.dataKey;
            return (
              <div key={`tooltip-${index}`} className="flex items-center gap-3">
                <OperatorAvatar name={name} className="h-8 w-8" />
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-800">{name}</span>
                  <span className="text-[10px] font-bold" style={{ color: entry.color || entry.fill }}>
                    {entry.unit === '₹' ? `₹${entry.value.toLocaleString()}` : `${entry.value} ${entry.unit || 'Swaps'}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

const CustomLegend = (props: any) => {
  const { payload } = props;
  return (
    <div className="flex flex-wrap justify-center gap-4 pt-6">
      {payload.map((entry: any, index: number) => (
        <div key={`item-${index}`} className="flex items-center gap-2">
          <div className="relative">
            <OperatorAvatar name={entry.value} className="h-6 w-6" />
            <div 
              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white" 
              style={{ backgroundColor: entry.color }}
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

const OperatorStats: React.FC<OperatorStatsProps> = ({ opRecords, inventoryRecords }) => {
  const [selectedOperator, setSelectedOperator] = useState<string>('All');
  
  // Data Entry State
  const [entryForm, setEntryForm] = useState({
    firstSwaps: '',
    subsequentSwaps: '',
    station: STATIONS[0],
    operator: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const last7Days = useMemo(() => eachDayOfInterval({
    start: subDays(startOfDay(new Date()), 6),
    end: startOfDay(new Date()),
  }), []);

  const startDate = last7Days[0];

  const allMetrics = useMemo(() => {
    const metrics = opRecords.reduce((acc, curr) => {
      const name = curr.operatorName || 'Unknown';
      const totalSwaps = curr.firstSwaps + curr.subsequentSwaps;

      if (!acc[name]) {
        acc[name] = { 
          name, 
          swaps: 0, 
          firstSwaps: 0,
          subsequentSwaps: 0,
          cash: 0, 
          scans: 0,
          sevenDayCash: 0,
          sevenDaySwaps: 0,
          sevenDayScans: 0,
          trend: last7Days.map(d => ({
            dateLabel: format(d, 'dd MMM'),
            date: d,
            swaps: 0,
            cash: 0,
            scans: 0
          }))
        };
      }
      
      acc[name].swaps += totalSwaps;
      acc[name].firstSwaps += curr.firstSwaps;
      acc[name].subsequentSwaps += curr.subsequentSwaps;
      acc[name].cash += curr.cashCollected;

      const recordDate = startOfDay(new Date(curr.date));
      
      if (recordDate >= startDate) {
        acc[name].sevenDayCash += curr.cashCollected;
        acc[name].sevenDaySwaps += totalSwaps;
      }

      const trendIndex = acc[name].trend.findIndex(t => isSameDay(t.date, recordDate));
      if (trendIndex !== -1) {
        acc[name].trend[trendIndex].swaps += totalSwaps;
        acc[name].trend[trendIndex].cash += curr.cashCollected;
      }

      return acc;
    }, {} as Record<string, OperatorMetric>);

    inventoryRecords.forEach(record => {
      const name = record.operatorName || 'Unknown';
      if (!metrics[name]) {
        metrics[name] = { 
          name, 
          swaps: 0, 
          firstSwaps: 0,
          subsequentSwaps: 0,
          cash: 0, 
          scans: 0,
          sevenDayCash: 0,
          sevenDaySwaps: 0,
          sevenDayScans: 0,
          trend: last7Days.map(d => ({
            dateLabel: format(d, 'dd MMM'),
            date: d,
            swaps: 0,
            cash: 0,
            scans: 0
          }))
        };
      }
      metrics[name].scans += 1;
      
      const recordDate = startOfDay(new Date(record.timestamp));
      if (recordDate >= startDate) {
        metrics[name].sevenDayScans += 1;
      }
      
      const trendIndex = metrics[name].trend.findIndex(t => isSameDay(t.date, recordDate));
      if (trendIndex !== -1) {
        metrics[name].trend[trendIndex].scans += 1;
      }
    });

    return metrics;
  }, [opRecords, inventoryRecords, last7Days, startDate]);

  const sortedOperators = useMemo(() => {
    const list = Object.values(allMetrics) as OperatorMetric[];
    return list.sort((a, b) => b.cash - a.cash);
  }, [allMetrics]);

  const filteredOperators = useMemo(() => {
    if (selectedOperator === 'All') return sortedOperators;
    return sortedOperators.filter(op => op.name === selectedOperator);
  }, [selectedOperator, sortedOperators]);

  const calculatedCash = useMemo(() => {
    const f = parseInt(entryForm.firstSwaps) || 0;
    const s = parseInt(entryForm.subsequentSwaps) || 0;
    return (f * PRICE_FIRST) + (s * PRICE_SECOND);
  }, [entryForm.firstSwaps, entryForm.subsequentSwaps]);

  const handleManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryForm.operator || (!entryForm.firstSwaps && !entryForm.subsequentSwaps)) return;
    
    setIsSaving(true);
    try {
      await firebaseService.saveClosure({
        stationId: entryForm.station,
        operatorName: entryForm.operator,
        date: new Date().toISOString(),
        firstSwaps: parseInt(entryForm.firstSwaps) || 0,
        subsequentSwaps: parseInt(entryForm.subsequentSwaps) || 0,
        cashCollected: calculatedCash,
      });
      
      setSaveSuccess(true);
      if ('vibrate' in navigator) navigator.vibrate(100);
      setEntryForm({ ...entryForm, firstSwaps: '', subsequentSwaps: '' });
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Save failed", err);
    } finally {
      setIsSaving(false);
    }
  };

  const exportToCSV = () => {
    // Daily trend column headers for the last 7 days
    const dailyTrendHeaders = last7Days.map(d => `Swaps (${format(d, 'dd MMM')})`);

    const headers = [
      "Operator Name",
      "Total Swaps",
      "First Swaps",
      "Subsequent Swaps",
      "Total Scans",
      "Total Cash (Life)",
      "7d Swaps",
      "7d Scans",
      "7d Cash",
      "Efficiency (INR/Swap)",
      ...dailyTrendHeaders
    ].join(",");

    const rows = filteredOperators.map(op => {
      const efficiency = op.swaps > 0 ? (op.cash / op.swaps) : 0;
      
      // Extract daily swap values for the trend period
      const dailySwapValues = last7Days.map(date => {
        const dayData = op.trend.find(t => isSameDay(t.date, date));
        return dayData ? dayData.swaps : 0;
      });

      return [
        `"${op.name}"`,
        op.swaps,
        op.firstSwaps,
        op.subsequentSwaps,
        op.scans,
        op.cash,
        op.sevenDaySwaps,
        op.sevenDayScans,
        op.sevenDayCash,
        efficiency.toFixed(2),
        ...dailySwapValues
      ].join(",");
    }).join("\n");

    const csvString = headers + "\n" + rows;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `operator_performance_audit_${format(new Date(), 'yyyyMMdd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const combinedTrendData = useMemo(() => {
    return last7Days.map(date => {
      const dateLabel = format(date, 'dd MMM');
      const dayObj: any = { dateLabel };
      sortedOperators.forEach(op => {
        const dayData = op.trend.find(t => isSameDay(t.date, date));
        dayObj[op.name] = dayData ? dayData.swaps : 0;
      });
      return dayObj;
    });
  }, [last7Days, sortedOperators]);

  const filteredTrendData = useMemo(() => {
    if (selectedOperator === 'All') return combinedTrendData;
    return combinedTrendData.map(day => ({
      dateLabel: day.dateLabel,
      [selectedOperator]: day[selectedOperator]
    }));
  }, [selectedOperator, combinedTrendData]);

  const chartData = useMemo(() => {
    return filteredOperators.map(op => ({
      name: op.name,
      swaps: op.swaps,
      cash: op.cash,
      scans: op.scans,
      sevenDayCash: op.sevenDayCash,
      sevenDaySwaps: op.sevenDaySwaps
    }));
  }, [filteredOperators]);

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-600">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 leading-none">Operator Performance Insights</h3>
            <p className="mt-1 text-xs font-medium text-slate-400">Track individual and team efficiency</p>
          </div>
        </div>

        <div className="relative group min-w-[200px]">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
          <select 
            value={selectedOperator}
            onChange={(e) => {
                setSelectedOperator(e.target.value);
                if(e.target.value !== 'All') setEntryForm(prev => ({...prev, operator: e.target.value}));
            }}
            className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm font-bold text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none transition-all hover:bg-slate-50"
          >
            <option value="All">All Operators (Comparison)</option>
            {sortedOperators.map(op => (
              <option key={op.name} value={op.name}>{op.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* QUICK ENTRY SECTION */}
      <div className="rounded-[2.5rem] bg-slate-900 p-8 md:p-10 shadow-2xl relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 opacity-10 rotate-12 transition-transform group-hover:scale-110">
              <Zap className="h-64 w-64 text-emerald-500" />
          </div>
          <div className="relative z-10">
              <div className="flex items-center gap-4 mb-8">
                  <div className="rounded-2xl bg-emerald-500 p-3 text-white shadow-lg shadow-emerald-500/20">
                      <Save className="h-6 w-6" />
                  </div>
                  <div>
                      <h4 className="text-xl font-black text-white tracking-tight">Rapid Daily Record</h4>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400/60 mt-0.5">Quick data synchronization</p>
                  </div>
              </div>

              <form onSubmit={handleManualEntry} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 items-end">
                  <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Assign Operator</label>
                      <select 
                        required
                        value={entryForm.operator}
                        onChange={e => setEntryForm({...entryForm, operator: e.target.value})}
                        className="w-full rounded-2xl border-2 border-slate-800 bg-slate-800/50 py-4 px-6 text-sm font-bold text-white focus:border-emerald-500 focus:outline-none transition-all"
                      >
                        <option value="" disabled>Select Operator</option>
                        {sortedOperators.map(op => <option key={op.name} value={op.name}>{op.name}</option>)}
                      </select>
                  </div>
                  <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Branch Station</label>
                      <select 
                        required
                        value={entryForm.station}
                        onChange={e => setEntryForm({...entryForm, station: e.target.value})}
                        className="w-full rounded-2xl border-2 border-slate-800 bg-slate-800/50 py-4 px-6 text-sm font-bold text-white focus:border-emerald-500 focus:outline-none transition-all"
                      >
                        {STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                  </div>
                  <div className="space-y-2">
                      <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                          <Zap className="h-3 w-3 text-emerald-500" /> First Swaps
                      </label>
                      <input 
                        type="number" 
                        value={entryForm.firstSwaps}
                        onChange={e => setEntryForm({...entryForm, firstSwaps: e.target.value})}
                        className="w-full rounded-2xl border-2 border-slate-800 bg-slate-800/50 py-4 px-6 text-base font-black text-white focus:border-emerald-500 focus:outline-none transition-all" 
                        placeholder="0" 
                      />
                  </div>
                  <div className="space-y-2">
                      <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                          <ZapOff className="h-3 w-3 text-emerald-500" /> Subsequent
                      </label>
                      <input 
                        type="number" 
                        value={entryForm.subsequentSwaps}
                        onChange={e => setEntryForm({...entryForm, subsequentSwaps: e.target.value})}
                        className="w-full rounded-2xl border-2 border-slate-800 bg-slate-800/50 py-4 px-6 text-base font-black text-white focus:border-emerald-500 focus:outline-none transition-all" 
                        placeholder="0" 
                      />
                  </div>
                  <div className="lg:col-span-1">
                      <button 
                        type="submit" 
                        disabled={isSaving || !entryForm.operator}
                        className={`w-full flex h-[60px] items-center justify-center gap-3 rounded-2xl font-black transition-all active:scale-95 ${
                            saveSuccess 
                            ? 'bg-emerald-500 text-white' 
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-900/40 disabled:opacity-50'
                        }`}
                      >
                          {isSaving ? <RefreshCw className="h-5 w-5 animate-spin" /> : 
                           saveSuccess ? <CheckCircle2 className="h-6 w-6" /> : 
                           <><IndianRupee className="h-5 w-5" /> <span>Record ₹{calculatedCash}</span></>}
                      </button>
                  </div>
              </form>
          </div>
      </div>

      {/* Leaderboard Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredOperators.slice(0, 3).map((op, idx) => {
          const rankIdx = sortedOperators.findIndex(s => s.name === op.name);
          return (
            <div 
              key={op.name} 
              className={`relative overflow-hidden rounded-3xl border p-6 transition-all hover:shadow-xl ${
                rankIdx === 0 
                  ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-white shadow-amber-100' 
                  : 'border-slate-200 bg-white shadow-sm'
              }`}
            >
              <div className={`absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg ${
                rankIdx === 0 ? 'bg-amber-500' : rankIdx === 1 ? 'bg-slate-400' : rankIdx === 2 ? 'bg-orange-400' : 'bg-slate-300'
              }`}>
                {rankIdx === 0 ? <Trophy className="h-5 w-5" /> : <Medal className="h-5 w-5" />}
              </div>

              <div className="flex items-center gap-5">
                <div className={`relative ring-4 ${rankIdx === 0 ? 'ring-amber-100' : 'ring-slate-50'}`}>
                  <OperatorAvatar name={op.name} className="h-20 w-20 rounded-2xl" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {rankIdx === 0 ? 'Champion Operator' : rankIdx === 1 ? 'Top Performer' : 'Elite Performer'}
                  </p>
                  <h4 className="text-xl font-black text-slate-800 truncate">{op.name}</h4>
                  
                  <div className="mt-3 flex flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-600 ring-1 ring-emerald-100">
                      <RefreshCw className="h-3 w-3" />
                      <span>{op.swaps} Swaps</span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-600 ring-1 ring-blue-100">
                      <Scan className="h-3 w-3" />
                      <span>{op.scans} Scans</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Total Cash Collected</p>
                    <p className="text-2xl font-black text-slate-900">₹{op.cash.toLocaleString()}</p>
                  </div>
                  <div className="rounded-full bg-amber-100 p-2 text-amber-600">
                    <Banknote className="h-6 w-6" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-emerald-600" />
            <h4 className="text-sm font-black uppercase tracking-wider text-slate-400">Revenue Contribution</h4>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={10} fontWeight={700} axisLine={false} tickLine={false} />
                <YAxis fontSize={10} fontWeight={700} tickFormatter={(v) => `₹${v/1000}k`} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="cash" radius={[6, 6, 0, 0]} barSize={40}>
                  {chartData.map((entry, index) => {
                    const actualIdx = sortedOperators.findIndex(s => s.name === entry.name);
                    return <Cell key={`bar-${index}`} fill={CASH_COLORS[actualIdx % CASH_COLORS.length]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <h4 className="text-sm font-black uppercase tracking-wider text-slate-400">7-Day Swap Trend</h4>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredTrendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="dateLabel" fontSize={10} fontWeight={700} axisLine={false} tickLine={false} />
                <YAxis fontSize={10} fontWeight={700} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend content={<CustomLegend />} />
                {(selectedOperator === 'All' ? sortedOperators : filteredOperators).map((op, idx) => {
                  const actualIdx = sortedOperators.findIndex(s => s.name === op.name);
                  return (
                    <Line 
                      key={op.name} 
                      type="monotone" 
                      dataKey={op.name} 
                      stroke={SWAP_COLORS[actualIdx % SWAP_COLORS.length]} 
                      strokeWidth={3} 
                      dot={false}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* DETAILED REPORT TABLE */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/30">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-600 p-2 text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xl font-[1000] text-slate-800 tracking-tight">Operator Master Report</h4>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Detailed field analytics & activity audit</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm">
              <Clock className="h-4 w-4 text-emerald-500" />
              Comparative Period: 7 Days
            </div>
            <button 
              onClick={exportToCSV}
              className="flex items-center gap-2 rounded-xl bg-[#1a1a1a] px-5 py-2.5 text-xs font-black text-white shadow-lg hover:bg-black transition-all active:scale-95"
            >
              <Download className="h-4 w-4" /> Export Performance CSV
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 sticky left-0 bg-slate-50 z-10">Operator Identity</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center border-l border-slate-100">Total Swaps</th>
                <th className="px-4 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">First</th>
                <th className="px-4 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Subsequent</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center border-l border-slate-100">Total Scans</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Cash (Life)</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center border-l border-slate-100 bg-emerald-50/20">7d Swaps</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center bg-emerald-50/20">7d Scans</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right bg-emerald-50/20">7d Cash</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right border-l border-slate-100">Efficiency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOperators.map((op) => {
                const actualIdx = sortedOperators.findIndex(s => s.name === op.name);
                const efficiency = op.swaps > 0 ? (op.cash / op.swaps) : 0;
                
                return (
                  <tr key={op.name} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-6 sticky left-0 bg-white group-hover:bg-slate-50/50 z-10 border-r border-slate-50">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <OperatorAvatar name={op.name} className="h-12 w-12 ring-2 ring-slate-100 group-hover:ring-emerald-200 transition-all" />
                          {actualIdx === 0 && <div className="absolute -top-1 -right-1 rounded-full bg-amber-400 p-1 text-white ring-2 ring-white"><Trophy className="h-3 w-3" /></div>}
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-sm">{op.name}</p>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Station Personnel</span>
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-6 text-center border-l border-slate-100">
                      <span className="text-sm font-black text-slate-700">{op.swaps}</span>
                    </td>

                    <td className="px-4 py-6 text-center">
                      <span className="text-xs font-bold text-slate-500">{op.firstSwaps}</span>
                    </td>

                    <td className="px-4 py-6 text-center">
                      <span className="text-xs font-bold text-slate-500">{op.subsequentSwaps}</span>
                    </td>
                    
                    <td className="px-6 py-6 text-center border-l border-slate-100">
                      <span className="text-sm font-black text-slate-700">{op.scans}</span>
                    </td>
                    
                    <td className="px-6 py-6 text-right">
                      <span className="text-sm font-black text-slate-900">₹{op.cash.toLocaleString()}</span>
                    </td>

                    <td className="px-6 py-6 text-center border-l border-slate-100 bg-emerald-50/10">
                      <div className="flex flex-col items-center">
                        <span className="text-sm font-black text-emerald-700">{op.sevenDaySwaps}</span>
                        <div className="h-1 w-8 rounded-full bg-emerald-100 mt-1 overflow-hidden">
                           <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (op.sevenDaySwaps/op.swaps)*100)}%` }}></div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-6 text-center bg-emerald-50/10">
                      <div className="flex flex-col items-center">
                        <span className="text-sm font-black text-blue-700">{op.sevenDayScans}</span>
                        <div className="h-1 w-8 rounded-full bg-blue-100 mt-1 overflow-hidden">
                           <div className="h-full bg-blue-500" style={{ width: `${Math.min(100, (op.sevenDayScans/op.scans)*100)}%` }}></div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-6 text-right bg-emerald-50/10">
                      <span className="text-sm font-black text-emerald-900">₹{op.sevenDayCash.toLocaleString()}</span>
                    </td>

                    <td className="px-8 py-6 text-right border-l border-slate-100">
                      <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-1.5 text-white shadow-sm">
                        <span className="text-xs font-black">₹{efficiency.toFixed(0)}</span>
                        <span className="text-[9px] font-bold uppercase tracking-tighter opacity-70">/ swp</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Trend Visualization footer */}
        <div className="p-8 bg-slate-50 border-t border-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex items-start gap-4">
               <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-600">
                 <RefreshCw className="h-5 w-5" />
               </div>
               <div>
                 <h5 className="text-xs font-black uppercase text-slate-800">Operational Growth</h5>
                 <p className="text-xs font-medium text-slate-500 mt-1 leading-relaxed">
                   Analysis of 7-day swaps versus lifetime averages indicates an efficient throughput across field staff.
                 </p>
               </div>
            </div>
            <div className="flex items-start gap-4">
               <div className="rounded-2xl bg-blue-100 p-3 text-blue-600">
                 <Scan className="h-5 w-5" />
               </div>
               <div>
                 <h5 className="text-xs font-black uppercase text-slate-800">Maintenance Discipline</h5>
                 <p className="text-xs font-medium text-slate-500 mt-1 leading-relaxed">
                   High scan counts correlate with higher unit reliability. Operators with consistent 7-day scans show better station health.
                 </p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OperatorStats;
