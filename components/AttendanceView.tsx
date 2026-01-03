
import React, { useState, useMemo } from 'react';
import { AttendanceRecord, User, STATIONS } from '../types';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  User as UserIcon,
  Search,
  Users
} from 'lucide-react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  isToday,
  startOfDay
} from 'date-fns';

interface AttendanceViewProps {
  records: AttendanceRecord[];
  currentUser: User;
  onMarkAttendance: () => void;
  isMarking: boolean;
}

const AttendanceView: React.FC<AttendanceViewProps> = ({ 
  records, 
  currentUser, 
  onMarkAttendance,
  isMarking 
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = useMemo(() => {
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [startDate, endDate]);

  const hasMarkedToday = useMemo(() => {
    return records.some(r => 
      r.userId === currentUser.id && isToday(new Date(r.date))
    );
  }, [records, currentUser.id]);

  const selectedDayRecords = useMemo(() => {
    return records.filter(r => isSameDay(new Date(r.date), selectedDate));
  }, [records, selectedDate]);

  const stats = useMemo(() => {
    const today = records.filter(r => isToday(new Date(r.date)));
    return {
      todayPresent: today.length,
      myMonthlyPresent: records.filter(r => 
        r.userId === currentUser.id && isSameMonth(new Date(r.date), currentMonth)
      ).length
    };
  }, [records, currentUser.id, currentMonth]);

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Main Calendar Section */}
        <div className="flex-1 space-y-6">
          <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                  {format(currentMonth, 'MMMM yyyy')}
                </h2>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">Staff Attendance Ledger</p>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="rounded-xl border border-slate-100 p-2 text-slate-400 hover:bg-slate-50 transition-all"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button 
                  onClick={() => setCurrentMonth(new Date())}
                  className="rounded-xl border border-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Today
                </button>
                <button 
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="rounded-xl border border-slate-100 p-2 text-slate-400 hover:bg-slate-50 transition-all"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 mb-4">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="text-center text-[10px] font-black uppercase tracking-widest text-slate-300 py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                const dayRecords = records.filter(r => isSameDay(new Date(r.date), day));
                const isSelected = isSameDay(day, selectedDate);
                const isCurrentMonth = isSameMonth(day, monthStart);
                const isMyDay = dayRecords.some(r => r.userId === currentUser.id);

                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedDate(day)}
                    className={`relative aspect-square flex flex-col items-center justify-center rounded-2xl transition-all ${
                      !isCurrentMonth ? 'opacity-20' : 'opacity-100'
                    } ${
                      isSelected 
                        ? 'bg-[#1a1a1a] text-white shadow-xl scale-105 z-10' 
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className={`text-sm font-black ${isSelected ? 'text-white' : isToday(day) ? 'text-emerald-600 underline decoration-2' : ''}`}>
                      {format(day, 'd')}
                    </span>
                    
                    {dayRecords.length > 0 && (
                      <div className="mt-1 flex items-center justify-center gap-0.5">
                        {isMyDay && <div className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-emerald-400' : 'bg-emerald-500'}`} />}
                        {!isSelected && dayRecords.length > 1 && (
                          <div className="h-1 w-1 rounded-full bg-slate-300" />
                        )}
                      </div>
                    )}

                    {dayRecords.length > 0 && (
                      <span className={`absolute bottom-1 right-2 text-[8px] font-black ${isSelected ? 'text-slate-400' : 'text-slate-300'}`}>
                        {dayRecords.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Logs for Selected Date */}
          <div className="rounded-3xl border border-slate-100 bg-white shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">
                  Logs: {format(selectedDate, 'dd MMMM')}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  {selectedDayRecords.length} Present
                </span>
              </div>
            </div>
            <div className="divide-y divide-slate-50">
              {selectedDayRecords.length > 0 ? selectedDayRecords.map((r) => (
                <div key={r.id} className="px-6 py-4 flex items-center justify-between group hover:bg-slate-50/50 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-100 ring-2 ring-slate-50">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(r.userName)}`} alt={r.userName} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-800">{r.userName}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                          <MapPin className="h-3 w-3" /> {r.stationId}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                          <Clock className="h-3 w-3" /> {format(new Date(r.timestamp), 'HH:mm')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-600 border border-emerald-100">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </div>
              )) : (
                <div className="py-12 text-center text-slate-400 italic text-sm">
                  No attendance records found for this date.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar / Actions */}
        <div className="w-full lg:w-80 space-y-6">
          {/* Mark Attendance Card (Only for Operators or Admin acting as Operator) */}
          <div className="rounded-3xl bg-[#1a1a1a] p-6 text-white shadow-xl shadow-slate-200">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-emerald-400">
              <CalendarIcon className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-[1000] tracking-tight">Daily Check-In</h3>
            <p className="mt-2 text-xs font-bold text-slate-400 leading-relaxed uppercase tracking-widest">
              Confirm your presence at {currentUser.assignedStation || 'Central Hub'}
            </p>
            
            <button 
              onClick={onMarkAttendance}
              disabled={hasMarkedToday || isMarking}
              className={`mt-6 flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-black transition-all active:scale-95 ${
                hasMarkedToday 
                  ? 'bg-emerald-500/20 text-emerald-400 cursor-not-allowed border border-emerald-500/30' 
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/40'
              }`}
            >
              {hasMarkedToday ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Already Marked</span>
                </>
              ) : isMarking ? (
                <>
                  <Clock className="h-5 w-5 animate-spin" />
                  <span>Logging in...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Check In Today</span>
                </>
              )}
            </button>
            
            {hasMarkedToday && (
              <p className="mt-4 text-center text-[10px] font-bold text-emerald-400/60 uppercase">
                Checked in at {format(new Date(records.find(r => r.userId === currentUser.id && isToday(new Date(r.date)))?.timestamp || ''), 'HH:mm')}
              </p>
            )}
          </div>

          {/* Quick Stats */}
          <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">Staff Insights</h4>
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-400 leading-none mb-1">Total Today</p>
                  <p className="text-xl font-black text-slate-800">{stats.todayPresent} Present</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-400 leading-none mb-1">Your Monthly</p>
                  <p className="text-xl font-black text-slate-800">{stats.myMonthlyPresent} Days</p>
                </div>
              </div>
            </div>
          </div>

          {/* Station Heatmap hint */}
          <div className="rounded-3xl border border-slate-100 bg-slate-50/50 p-6 border-dashed">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Branch Status</h4>
            <div className="space-y-3">
              {STATIONS.slice(0, 5).map(station => {
                const count = records.filter(r => isToday(new Date(r.date)) && r.stationId === station).length;
                return (
                  <div key={station} className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-600">{station}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-1 w-12 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: count > 0 ? '100%' : '0%' }} />
                      </div>
                      <span className="text-[10px] font-black text-slate-800">{count}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
