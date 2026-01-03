
import React, { useState, useEffect, useMemo } from 'react';
import { BatteryRecord, BatteryStatus, ViewState, STATIONS, DailyOperationalRecord, User, Role, AttendanceRecord } from './types';
import ScannerView from './components/ScannerView';
import Dashboard from './components/Dashboard';
import OperatorStats from './components/OperatorStats';
import AttendanceView from './components/AttendanceView';
import { analyzeInventory } from './services/geminiService';
import { firebaseService, isCloudConnected } from './services/firebaseService';
import { 
  LayoutDashboard, 
  History, 
  Scan, 
  MapPin,
  UserCircle,
  Banknote,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle,
  FileText,
  Search,
  Users,
  Download,
  Battery,
  Info,
  LogOut,
  Lock,
  UserPlus,
  ShieldCheck,
  Calendar,
  XCircle,
  Mail,
  Phone,
  Briefcase,
  Activity,
  MoreVertical,
  ExternalLink,
  Cloud,
  CloudOff,
  ChevronRight,
  UploadCloud,
  AlertTriangle,
  Clock,
  CalendarCheck,
  Smartphone,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Settings2,
  UserCog,
  Zap,
  ZapOff,
  Coins,
  Shield,
  ToggleLeft,
  ToggleRight,
  ChevronDown,
  Loader2,
  Filter,
  PackageCheck,
  ClipboardCheck
} from 'lucide-react';
import { format, isSameDay, isToday, parseISO, startOfDay } from 'date-fns';

const PRICE_FIRST = 145;
const PRICE_SECOND = 70;

const BatteryDostLogo = ({ className = "", showTagline = false }: { className?: string, showTagline?: boolean }) => (
  <div className={`flex flex-col items-center select-none ${className}`}>
    <div className="relative mb-2 flex h-20 w-32 items-center justify-center rounded-lg border-4 border-[#1a1a1a] bg-white p-2">
      <div className="relative flex h-full w-full items-center justify-center">
        <div className="absolute left-1 top-2 h-10 w-14 -rotate-45 border-4 border-[#1a1a1a]">
          <div className="h-full w-full bg-emerald-500 flex flex-col justify-around py-1 px-0.5">
            <div className="h-0.5 w-full bg-white"></div>
            <div className="h-0.5 w-full bg-white"></div>
            <div className="h-0.5 w-full bg-white"></div>
          </div>
          <div className="absolute -top-3 left-1/2 h-2 w-4 -translate-x-1/2 bg-[#1a1a1a]"></div>
        </div>
        <div className="absolute right-1 bottom-2 h-10 w-14 -rotate-45 border-4 border-[#1a1a1a]">
          <div className="h-full w-full bg-emerald-500 flex flex-col justify-around py-1 px-0.5">
            <div className="h-0.5 w-full bg-white"></div>
            <div className="h-0.5 w-full bg-white"></div>
            <div className="h-0.5 w-full bg-white"></div>
          </div>
          <div className="absolute -top-3 left-1/2 h-2 w-4 -translate-x-1/2 bg-[#1a1a1a]"></div>
        </div>
        <div className="absolute h-1 w-full -rotate-45 bg-[#1a1a1a]"></div>
      </div>
    </div>
    <div className="flex flex-col items-center">
      <span className="text-3xl font-[1000] tracking-tighter text-[#1a1a1a] leading-none">BATTERY</span>
      <div className="mt-1 flex items-center gap-1">
        <div className="h-1.5 w-6 border-y-2 border-[#1a1a1a]"></div>
        <span className="text-3xl font-[1000] tracking-tight text-[#1a1a1a] leading-none">DOST</span>
        <div className="h-1.5 w-6 border-y-2 border-[#1a1a1a]"></div>
      </div>
    </div>
    {showTagline && (
      <div className="mt-4 w-full bg-emerald-600 px-4 py-1.5 text-center">
        <span className="text-sm font-bold text-white whitespace-nowrap">शक्ति हमारी, कमाई आपकी</span>
      </div>
    )}
  </div>
);

const NavItem = ({ active, onClick, icon, label, mobileOnly = false }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string, mobileOnly?: boolean }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center gap-1 rounded-xl p-2 transition-all md:flex-row md:gap-3 md:px-4 md:py-3 ${
      active 
        ? 'bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-100/50' 
        : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
    } ${mobileOnly ? 'md:hidden' : ''}`}
  >
    {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement, { className: "h-5 w-5" }) : icon}
    <span className="text-[10px] font-bold md:text-sm">{label}</span>
  </button>
);

const StatusBadge = ({ status, onClick }: { status: BatteryStatus; onClick?: () => void }) => {
  const styles = {
    'Available': 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200',
    'Charging': 'bg-blue-100 text-blue-700 hover:bg-blue-200',
    'Needs Maintenance': 'bg-amber-100 text-amber-700 hover:bg-amber-200',
    'Faulty': 'bg-rose-100 text-rose-700 hover:bg-rose-200',
  };
  return (
    <button 
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase transition-all whitespace-nowrap outline-none ${styles[status]} ${onClick ? 'cursor-pointer active:scale-90' : 'cursor-default'}`}
    >
      {status}
    </button>
  );
};

const OperatorAvatar = ({ name, className = "h-6 w-6" }: { name: string; className?: string }) => (
  <div className={`${className} overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200`}>
    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`} alt={name} className="h-full w-full" />
  </div>
);

interface PendingBatchItem {
  serialNumber: string;
  notes: string;
}

const App: React.FC = () => {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [regForm, setRegForm] = useState({ 
    fullName: '', 
    username: '', 
    password: '', 
    email: '', 
    phone: '', 
    station: STATIONS[0] 
  });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Data State
  const [users, setUsers] = useState<User[]>([]);
  const [view, setView] = useState<ViewState>('dashboard');
  const [records, setRecords] = useState<BatteryRecord[]>([]);
  const [opRecords, setOpRecords] = useState<DailyOperationalRecord[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  
  // Edit User State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [updateStatus, setUpdateStatus] = useState<Record<string, 'idle' | 'updating' | 'success'>>({});

  // PWA/APK Installation State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  // Scanning State
  const [showScanner, setShowScanner] = useState(false);
  const [pendingBatch, setPendingBatch] = useState<PendingBatchItem[]>([]);
  const [batchStatus, setBatchStatus] = useState<BatteryStatus>('Available');
  const [isUploadingBatch, setIsUploadingBatch] = useState(false);
  const [isMarkingAttendance, setIsMarkingAttendance] = useState(false);

  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<BatteryStatus | 'All'>('All');
  const [closureStationFilter, setClosureStationFilter] = useState<string>('All');

  const [opInput, setOpInput] = useState({ firstSwaps: '', subsequentSwaps: '', cash: '' });
  const [currentStation, setCurrentStation] = useState<string>(STATIONS[0]);
  
  // Real-time Firebase Sync
  useEffect(() => {
    const savedSession = localStorage.getItem('bd_session');
    if (savedSession) {
      const parsed = JSON.parse(savedSession);
      setCurrentUser(parsed);
      if (view === 'dashboard' && parsed.role !== 'admin') {
        setView('attendance');
      }
    }

    const unsubRecords = firebaseService.subscribeToRecords(setRecords);
    const unsubClosures = firebaseService.subscribeToClosures(setOpRecords);
    const unsubAttendance = firebaseService.subscribeToAttendance(setAttendanceRecords);
    const unsubUsers = firebaseService.subscribeToUsers((newUsers) => {
      if (newUsers.length === 0) {
        const defaultUsers: User[] = [
          { 
            id: '1', 
            username: 'admin', 
            password: 'admin123', 
            role: 'admin', 
            fullName: 'Super Admin', 
            email: 'admin@batterydost.in', 
            phone: '+91 9876543210',
            joinedDate: new Date().toISOString(),
            status: 'Active'
          }
        ];
        defaultUsers.forEach(firebaseService.saveUser);
      } else {
        setUsers(newUsers);
        if (currentUser) {
          const fresh = newUsers.find(u => u.id === currentUser.id);
          if (fresh && JSON.stringify(fresh) !== JSON.stringify(currentUser)) {
            setCurrentUser(fresh);
            localStorage.setItem('bd_session', JSON.stringify(fresh));
          }
        }
      }
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    });

    window.addEventListener('appinstalled', () => {
      setShowInstallPrompt(false);
      setDeferredPrompt(null);
    });

    return () => {
      unsubRecords();
      unsubClosures();
      unsubUsers();
      unsubAttendance();
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallPrompt(false);
    }
    setDeferredPrompt(null);
  };

  // Auth Handlers
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const user = users.find(u => u.username.toLowerCase() === loginForm.username.toLowerCase() && u.password === loginForm.password);
    if (user) {
      if (user.status === 'Suspended') {
        setAuthError('Account suspended by Admin. Access Revoked.');
        return;
      }
      setCurrentUser(user);
      localStorage.setItem('bd_session', JSON.stringify(user));
      setView(user.role === 'admin' ? 'dashboard' : 'attendance');
    } else {
      setAuthError('Invalid credentials. Access Denied.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmitting(true);

    try {
      const exists = users.find(u => 
        u.username.toLowerCase() === regForm.username.toLowerCase() || 
        u.email.toLowerCase() === regForm.email.toLowerCase()
      );

      if (exists) {
        setAuthError('Username or Email already registered.');
        setIsSubmitting(false);
        return;
      }

      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        username: regForm.username,
        password: regForm.password,
        fullName: regForm.fullName,
        email: regForm.email,
        phone: regForm.phone,
        role: 'operator',
        assignedStation: regForm.station,
        joinedDate: new Date().toISOString(),
        status: 'Active'
      };

      await firebaseService.saveUser(newUser);
      setCurrentUser(newUser);
      localStorage.setItem('bd_session', JSON.stringify(newUser));
      setView('attendance');
    } catch (err) {
      setAuthError('Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    if (confirm("Are you sure you want to log out of Battery Dost? Any unsaved closure input will be cleared.")) {
      setCurrentUser(null);
      localStorage.removeItem('bd_session');
      setLoginForm({ username: '', password: '' });
      setAuthMode('login');
    }
  };

  const handleMarkAttendance = async () => {
    if (!currentUser || isMarkingAttendance) return;
    setIsMarkingAttendance(true);
    try {
      await firebaseService.saveAttendance({
        userId: currentUser.id,
        userName: currentUser.fullName,
        stationId: currentUser.assignedStation || 'Central Hub',
        date: startOfDay(new Date()).toISOString(),
        timestamp: new Date().toISOString()
      });
      if ('vibrate' in navigator) navigator.vibrate(100);
    } catch (error) {
      console.error("Failed to log attendance", error);
    } finally {
      setIsMarkingAttendance(false);
    }
  };

  // User Management for Admin
  const [newUserForm, setNewUserForm] = useState({ 
    username: '', 
    password: '', 
    fullName: '', 
    role: 'operator' as Role, 
    station: STATIONS[0],
    email: '',
    phone: ''
  });
  
  const handleAdminAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const newUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      ...newUserForm,
      assignedStation: newUserForm.role === 'operator' ? newUserForm.station : undefined,
      joinedDate: new Date().toISOString(),
      status: 'Active'
    };
    await firebaseService.saveUser(newUser);
    setNewUserForm({ 
      username: '', 
      password: '', 
      fullName: '', 
      role: 'operator', 
      station: STATIONS[0],
      email: '',
      phone: ''
    });
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    const userToSave = {
      ...editingUser,
      assignedStation: editingUser.role === 'admin' ? undefined : (editingUser.assignedStation || STATIONS[0])
    };
    
    await firebaseService.saveUser(userToSave);
    if ('vibrate' in navigator) navigator.vibrate(50);
    setEditingUser(null);
  };

  const handleQuickStationUpdate = async (user: User, station: string) => {
    setUpdateStatus(prev => ({ ...prev, [user.id]: 'updating' }));
    try {
      await firebaseService.saveUser({ ...user, assignedStation: station });
      setUpdateStatus(prev => ({ ...prev, [user.id]: 'success' }));
      if ('vibrate' in navigator) navigator.vibrate(50);
      setTimeout(() => {
        setUpdateStatus(prev => ({ ...prev, [user.id]: 'idle' }));
      }, 2000);
    } catch (error) {
      setUpdateStatus(prev => ({ ...prev, [user.id]: 'idle' }));
    }
  };

  const deleteUser = async (id: string) => {
    if (id === '1') return;
    if (confirm("Are you sure you want to permanently remove this user?")) {
      await firebaseService.deleteUser(id);
    }
  };

  const toggleUserStatus = async (user: User) => {
    if (user.id === '1') return;
    const newStatus = user.status === 'Suspended' ? 'Active' : 'Suspended';
    await firebaseService.saveUser({ ...user, status: newStatus });
  };

  // Operational Handlers
  useEffect(() => {
    const f = parseInt(opInput.firstSwaps) || 0;
    const s = parseInt(opInput.subsequentSwaps) || 0;
    setOpInput(prev => ({ ...prev, cash: (f * PRICE_FIRST + s * PRICE_SECOND).toString() }));
  }, [opInput.firstSwaps, opInput.subsequentSwaps]);

  const handleScanSuccess = (partialRecord: Partial<BatteryRecord>) => {
    if (partialRecord.serialNumber) {
      if ('vibrate' in navigator) navigator.vibrate([10, 30, 10]);
      setPendingBatch(prev => {
        if (prev.some(item => item.serialNumber === partialRecord.serialNumber)) return prev;
        return [...prev, { serialNumber: partialRecord.serialNumber!, notes: '' }];
      });
    }
  };

  const handleUploadBatch = async () => {
    if (pendingBatch.length === 0 || !currentUser) return;
    setIsUploadingBatch(true);
    try {
      for (const item of pendingBatch) {
        await firebaseService.saveRecord({
          serialNumber: item.serialNumber,
          stationId: currentUser.assignedStation || currentStation,
          operatorName: currentUser.fullName,
          timestamp: new Date().toISOString(),
          status: batchStatus,
          notes: item.notes
        });
      }
      if ('vibrate' in navigator) navigator.vibrate([50, 50, 50]);
      setPendingBatch([]);
      alert(`Successfully uploaded ${pendingBatch.length} battery records.`);
    } catch (error) {
      alert("Batch upload failed. Please try again.");
    } finally {
      setIsUploadingBatch(false);
    }
  };

  const handleAddOpRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || ((!opInput.firstSwaps && !opInput.subsequentSwaps) || !opInput.cash)) return;

    const newOp = {
      stationId: currentUser.assignedStation || currentStation,
      operatorName: currentUser.fullName,
      date: new Date().toISOString(),
      firstSwaps: parseInt(opInput.firstSwaps) || 0,
      subsequentSwaps: parseInt(opInput.subsequentSwaps) || 0,
      cashCollected: parseFloat(opInput.cash),
    };

    await firebaseService.saveClosure(newOp);
    if ('vibrate' in navigator) navigator.vibrate(50);
    setOpInput({ firstSwaps: '', subsequentSwaps: '', cash: '' });
  };

  const exportInventoryCSV = () => {
    const headers = "Date,Time,Station,Operator,Serial Number,Status,Notes\n";
    const rows = records.map(r => {
      const dateObj = new Date(r.timestamp);
      return `${format(dateObj, 'yyyy-MM-dd')},${format(dateObj, 'HH:mm')},${r.stationId},${r.operatorName},${r.serialNumber},${r.status},"${r.notes.replace(/"/g, '""')}"`;
    }).join("\n");
    downloadCSV(headers + rows, `inventory_logs_${format(new Date(), 'yyyyMMdd')}.csv`);
  };

  const downloadCSV = (content: string, fileName: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredRecords = records.filter(r => {
    const matchesSearch = r.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.stationId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredOpRecords = opRecords.filter(r => {
    const matchesStation = closureStationFilter === 'All' || r.stationId === closureStationFilter;
    return matchesStation;
  });

  const statuses: (BatteryStatus | 'All')[] = ['All', 'Available', 'Charging', 'Needs Maintenance', 'Faulty'];
  const batteryStatuses: BatteryStatus[] = ['Available', 'Charging', 'Needs Maintenance', 'Faulty'];

  const handleRefreshAnalysis = async () => {
    if (records.length === 0) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeInventory(records);
      setAiAnalysis(result);
    } catch (error) {
      setAiAnalysis("Analysis failed. Try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-[2.5rem] bg-white p-8 md:p-12 shadow-2xl border border-slate-100 overflow-hidden relative">
          <div className="mb-10 flex flex-col items-center">
            <BatteryDostLogo className="mb-2 scale-110" showTagline={true} />
            <h2 className="mt-8 text-2xl font-black text-[#1a1a1a]">
              {authMode === 'login' ? 'Official Sign In' : 'Create Staff Account'}
            </h2>
            <p className="mt-2 text-xs font-bold text-slate-400 uppercase tracking-widest text-center leading-relaxed">
              {authMode === 'login' ? 'Mandatory Access Portal' : 'Register with Mobile & Email'}
            </p>
          </div>

          <div className="flex rounded-2xl bg-slate-100 p-1 mb-8">
            <button 
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
              className={`flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${authMode === 'login' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => { setAuthMode('register'); setAuthError(''); }}
              className={`flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${authMode === 'register' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Register
            </button>
          </div>

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-6 animate-in slide-in-from-left-4 fade-in duration-300">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Username</label>
                <div className="relative">
                  <UserCircle className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
                  <input type="text" value={loginForm.username} onChange={e => setLoginForm({...loginForm, username: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" placeholder="Enter username" required />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
                  <input type="password" value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" placeholder="Enter password" required />
                </div>
              </div>
              {authError && <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-500 border border-rose-100"><ShieldAlert className="h-4 w-4" /> {authError}</div>}
              <button type="submit" className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#1a1a1a] py-4 font-black text-white shadow-xl hover:bg-black transition-all active:scale-95 group">
                Access Core <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-300">
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Full Name</label>
                  <input type="text" value={regForm.fullName} onChange={e => setRegForm({...regForm, fullName: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold focus:border-emerald-500 focus:bg-white outline-none transition-all" placeholder="John Doe" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Username</label>
                    <input type="text" value={regForm.username} onChange={e => setRegForm({...regForm, username: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold focus:border-emerald-500 focus:bg-white outline-none transition-all" placeholder="jdoe" required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Password</label>
                    <input type="password" value={regForm.password} onChange={e => setRegForm({...regForm, password: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold focus:border-emerald-500 focus:bg-white outline-none transition-all" placeholder="••••••" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Official Email</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
                    <input type="email" value={regForm.email} onChange={e => setRegForm({...regForm, email: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-bold focus:border-emerald-500 focus:bg-white transition-all outline-none" placeholder="name@batterydost.in" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
                    <input type="tel" value={regForm.phone} onChange={e => setRegForm({...regForm, phone: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-bold focus:border-emerald-500 focus:bg-white transition-all outline-none" placeholder="+91 00000 00000" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Assigned Hub</label>
                  <select value={regForm.station} onChange={e => setRegForm({...regForm, station: e.target.value})} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold focus:border-emerald-500 focus:bg-white transition-all outline-none">
                    {STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              {authError && <div className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-500 border border-rose-100">{authError}</div>}
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 py-4 font-black text-white shadow-xl hover:bg-emerald-700 transition-all active:scale-95"
              >
                {isSubmitting ? <RefreshCw className="h-5 w-5 animate-spin" /> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="w-full max-w-md rounded-[2.5rem] bg-white shadow-2xl overflow-hidden">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-800 p-2 text-white"><UserCog className="h-5 w-5" /></div>
                <div>
                  <h3 className="text-xl font-[1000] text-slate-800 tracking-tight">Permissions Editor</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Personnel: {editingUser.fullName}</p>
                </div>
              </div>
              <button onClick={() => setEditingUser(null)} className="rounded-xl bg-slate-100 p-2 text-slate-400 hover:text-slate-600"><XCircle className="h-6 w-6" /></button>
            </div>
            
            <form onSubmit={handleUpdateUser} className="p-8 space-y-6">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Access Level</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      type="button" 
                      onClick={() => setEditingUser({...editingUser, role: 'operator'})}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase border-2 ${editingUser.role === 'operator' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-slate-50 border-slate-100 text-slate-400'}`}
                    >
                      <Briefcase className="h-3 w-3" /> Operator
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setEditingUser({...editingUser, role: 'admin'})}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase border-2 ${editingUser.role === 'admin' ? 'bg-purple-50 border-purple-500 text-purple-700' : 'bg-slate-50 border-slate-100 text-slate-400'}`}
                    >
                      <Shield className="h-3 w-3" /> Admin
                    </button>
                  </div>
                </div>
                <div className="pt-4">
                  <button type="submit" className="w-full flex items-center justify-center gap-3 rounded-2xl bg-[#1a1a1a] py-5 text-sm font-black text-white shadow-xl hover:bg-black group">
                    <CheckCircle2 className="h-5 w-5 group-hover:scale-110 transition-transform" /> Save Authority Updates
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sidebar for Desktop */}
      <nav className="fixed bottom-0 z-40 w-full border-t bg-white px-6 py-3 hidden md:flex md:left-0 md:top-0 md:h-screen md:w-64 md:flex-col md:border-r md:border-t-0 md:py-8 overflow-y-auto">
        <div className="mb-10 flex flex-col items-center">
          <div className="w-full px-2">
            <BatteryDostLogo className="scale-75 origin-top" showTagline={true} />
          </div>
        </div>
        <div className="mb-6 px-4">
          <button onClick={() => setShowScanner(true)} className="flex w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 py-4 font-black text-white shadow-lg hover:bg-emerald-700 transition-all active:scale-95">
            <Scan className="h-5 w-5" /> <span>Scan Batteries</span>
          </button>
        </div>
        <div className="flex flex-col gap-2 px-2">
          {currentUser.role === 'admin' && (
            <>
              <NavItem active={view === 'dashboard'} onClick={() => setView('dashboard')} icon={<LayoutDashboard />} label="Dashboard" />
              <NavItem active={view === 'performance'} onClick={() => setView('performance')} icon={<Users />} label="Performance" />
              <NavItem active={view === 'history'} onClick={() => setView('history')} icon={<History />} label="Global Logs" />
              <NavItem active={view === 'admin-center'} onClick={() => setView('admin-center')} icon={<ShieldCheck />} label="Admin Center" />
            </>
          )}
          <NavItem active={view === 'attendance'} onClick={() => setView('attendance')} icon={<CalendarCheck />} label="Attendance" />
          <NavItem active={view === 'operations'} onClick={() => setView('operations')} icon={<Banknote />} label="Daily Closure" />
          
          <button onClick={handleLogout} className="flex flex-col items-center gap-1 rounded-xl p-2 text-rose-500 transition-all mt-12 md:flex-row md:gap-3 md:px-4 md:py-3 md:hover:bg-rose-50">
            <LogOut className="h-5 w-5" /> <span className="text-[10px] font-bold md:text-sm">Log Out</span>
          </button>
        </div>
      </nav>

      {/* Bottom Navigation for Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-100 flex items-center justify-around px-2 py-3 md:hidden safe-bottom">
        <NavItem active={view === 'dashboard' || view === 'performance'} onClick={() => setView(currentUser.role === 'admin' ? 'dashboard' : 'attendance')} icon={<LayoutDashboard />} label="Home" />
        <NavItem active={view === 'attendance'} onClick={() => setView('attendance')} icon={<CalendarCheck />} label="Attendance" />
        <button 
          onClick={() => setShowScanner(true)}
          className="relative -top-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl shadow-emerald-200 ring-4 ring-white active:scale-90"
        >
          <Scan className="h-6 w-6" />
        </button>
        <NavItem active={view === 'operations'} onClick={() => setView('operations')} icon={<Banknote />} label="Daily" />
        <NavItem active={view === 'history' || view === 'admin-center'} onClick={() => setView(currentUser.role === 'admin' ? 'admin-center' : 'operations')} icon={<ShieldCheck />} label="Admin" />
      </nav>

      <main className="md:pl-64 pb-24 md:pb-0">
        <header className="flex items-center justify-between bg-white px-6 py-4 border-b sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center p-1"><Battery className="text-emerald-400 h-5 w-5" /></div>
            <span className="text-lg font-[1000] tracking-tighter text-[#1a1a1a]">BATTERY DOST</span>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-bold uppercase text-slate-400 leading-none mb-1">{currentUser.assignedStation || 'Central Hub'}</p>
              <p className="text-xs font-black text-slate-700 leading-none">{currentUser.fullName}</p>
            </div>
            <OperatorAvatar name={currentUser.fullName} className="h-9 w-9 ring-2 ring-emerald-100" />
            <button onClick={handleLogout} className="md:hidden p-2 text-slate-400"><LogOut className="h-5 w-5" /></button>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8">
          {/* Main View Logic */}
          {((view === 'dashboard' && currentUser.role === 'admin') || (view === 'attendance' && currentUser.role !== 'admin')) && (
            <div className="space-y-8">
              {/* Prominent Scan Button for Operators */}
              <div className="rounded-[2.5rem] bg-slate-900 p-8 md:p-10 shadow-2xl relative overflow-hidden text-white mb-8">
                <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
                  <Scan className="h-32 w-32" />
                </div>
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <h2 className="text-3xl font-[1000] tracking-tight">Record Inventory</h2>
                    <p className="mt-2 text-emerald-400 font-bold uppercase tracking-widest text-[10px]">Station: {currentUser.assignedStation || 'Central Hub'}</p>
                    <p className="mt-4 text-slate-400 text-sm max-w-md leading-relaxed">
                      Scan all batteries in your possession to maintain an accurate digital record. Scanned data is uploaded in batches for efficiency.
                    </p>
                  </div>
                  <button 
                    onClick={() => setShowScanner(true)}
                    className="flex items-center justify-center gap-4 rounded-3xl bg-emerald-600 px-10 py-6 text-lg font-black text-white shadow-xl shadow-emerald-500/20 hover:bg-emerald-500 active:scale-95 transition-all"
                  >
                    <Scan className="h-6 w-6" /> Start New Scan Batch
                  </button>
                </div>
              </div>

              {/* Pending Batch Review Area */}
              {pendingBatch.length > 0 && (
                <div className="rounded-[2.5rem] bg-white border-4 border-emerald-500 p-8 shadow-2xl animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                      <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-600">
                        <ClipboardCheck className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-slate-800">Pending Scan Review</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                          {pendingBatch.length} Batteries Scanned
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => { if(confirm("Clear this entire batch?")) setPendingBatch([]); }}
                      className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center gap-2 hover:bg-rose-50 px-4 py-2 rounded-xl"
                    >
                      <Trash2 className="h-4 w-4" /> Discard Batch
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-end">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Assign Status to Batch</label>
                      <div className="grid grid-cols-2 gap-2">
                        {batteryStatuses.map(status => (
                          <button 
                            key={status}
                            onClick={() => setBatchStatus(status)}
                            className={`px-4 py-3 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${
                              batchStatus === status 
                                ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white shadow-lg' 
                                : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                       <p className="text-[10px] font-black uppercase text-slate-400 mb-4">Batch Contents</p>
                       <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                          {pendingBatch.map((item, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-mono font-bold text-slate-700 shadow-sm flex items-center gap-2">
                               <PackageCheck className="h-3 w-3 text-emerald-500" />
                               {item.serialNumber}
                            </div>
                          ))}
                       </div>
                    </div>
                  </div>

                  <div className="mt-8">
                    <button 
                      onClick={handleUploadBatch}
                      disabled={isUploadingBatch}
                      className="w-full flex h-16 items-center justify-center gap-4 rounded-3xl bg-emerald-600 text-white font-[1000] text-xl shadow-2xl shadow-emerald-500/20 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
                    >
                      {isUploadingBatch ? <RefreshCw className="h-6 w-6 animate-spin" /> : <><UploadCloud className="h-6 w-6" /> Submit {pendingBatch.length} Records to Cloud</>}
                    </button>
                  </div>
                </div>
              )}

              {/* Standard Dashboard for Admins */}
              {view === 'dashboard' && currentUser.role === 'admin' && (
                <Dashboard records={records} opRecords={opRecords} aiAnalysis={aiAnalysis} isAnalyzing={isAnalyzing} onRefreshAnalysis={handleRefreshAnalysis} />
              )}
              
              {/* Standard Attendance for Operators */}
              {view === 'attendance' && currentUser.role !== 'admin' && (
                <AttendanceView records={attendanceRecords} currentUser={currentUser} onMarkAttendance={handleMarkAttendance} isMarking={isMarkingAttendance} />
              )}
            </div>
          )}

          {view === 'performance' && currentUser.role === 'admin' && (
            <OperatorStats opRecords={opRecords} inventoryRecords={records} />
          )}

          {view === 'attendance' && currentUser.role === 'admin' && (
            <AttendanceView records={attendanceRecords} currentUser={currentUser} onMarkAttendance={handleMarkAttendance} isMarking={isMarkingAttendance} />
          )}

          {view === 'admin-center' && currentUser.role === 'admin' && (
            <div className="space-y-8">
              {/* Registration and User Management Content */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 rounded-[2.5rem] bg-slate-900 p-8 text-white shadow-2xl relative overflow-hidden h-fit">
                  <div className="absolute top-0 right-0 p-8 opacity-10"><UserPlus className="h-24 w-24" /></div>
                  <h3 className="text-xl font-[1000] tracking-tight mb-8">Register Personnel</h3>
                  <form onSubmit={handleAdminAddUser} className="space-y-5">
                    <div className="space-y-1"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Full Name</label><input type="text" value={newUserForm.fullName} onChange={e => setNewUserForm({...newUserForm, fullName: e.target.value})} className="w-full rounded-2xl bg-white/10 border-2 border-white/5 p-3 text-sm font-bold focus:bg-white focus:text-slate-900 outline-none transition-all" placeholder="Enter full name" required /></div>
                    <div className="space-y-1"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Username</label><input type="text" value={newUserForm.username} onChange={e => setNewUserForm({...newUserForm, username: e.target.value})} className="w-full rounded-2xl bg-white/10 border-2 border-white/5 p-3 text-sm font-bold focus:bg-white focus:text-slate-900 outline-none transition-all" placeholder="Login username" required /></div>
                    <div className="space-y-1"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Official Hub</label><select value={newUserForm.station} onChange={e => setNewUserForm({...newUserForm, station: e.target.value})} className="w-full rounded-2xl bg-white/10 border-2 border-white/5 p-3 text-sm font-bold focus:bg-white focus:text-slate-900 outline-none transition-all">{STATIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                    <div className="space-y-1"><label className="text-[10px] font-black uppercase text-slate-400 ml-1">Primary Email</label><input type="email" value={newUserForm.email} onChange={e => setNewUserForm({...newUserForm, email: e.target.value})} className="w-full rounded-2xl bg-white/10 border-2 border-white/5 p-3 text-sm font-bold focus:bg-white focus:text-slate-900 outline-none transition-all" placeholder="name@domain.com" required /></div>
                    <div className="pt-4"><button type="submit" className="w-full flex h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-white font-black text-sm hover:bg-emerald-400 transition-all shadow-lg active:scale-95">Authorize Account</button></div>
                  </form>
                </div>

                <div className="lg:col-span-2 rounded-[2.5rem] bg-white border border-slate-100 overflow-hidden shadow-sm">
                  <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                    <h4 className="text-sm font-black uppercase tracking-widest text-slate-400">Master Personnel Roster</h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Live Directory</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/50">
                        <tr>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Personnel Identity</th>
                          <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Reassign Station</th>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.map(u => (
                          <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="px-8 py-5">
                              <div className="flex items-center gap-4">
                                <OperatorAvatar name={u.fullName} className="h-12 w-12" />
                                <div>
                                  <p className="font-black text-slate-800 leading-none">{u.fullName}</p>
                                  <p className="mt-1 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                    <span className={`h-1.5 w-1.5 rounded-full ${u.role === 'admin' ? 'bg-purple-500' : 'bg-emerald-500'}`}></span>
                                    {u.role}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-5">
                              {u.role === 'operator' ? (
                                <div className="flex flex-col items-center gap-1">
                                  <div className="relative w-full max-w-[180px]">
                                    <select 
                                      value={u.assignedStation || STATIONS[0]} 
                                      onChange={(e) => handleQuickStationUpdate(u, e.target.value)}
                                      disabled={updateStatus[u.id] === 'updating'}
                                      className={`w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs font-black text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all cursor-pointer ${updateStatus[u.id] === 'updating' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                      {STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                    <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                                      {updateStatus[u.id] === 'updating' ? (
                                        <Loader2 className="h-3.5 w-3.5 text-emerald-500 animate-spin" />
                                      ) : (
                                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                      )}
                                    </div>
                                  </div>
                                  {updateStatus[u.id] === 'success' && (
                                    <span className="text-[9px] font-black text-emerald-600 uppercase animate-in fade-in slide-in-from-top-1">Saved Successfully</span>
                                  )}
                                </div>
                              ) : (
                                <div className="text-center text-[10px] font-bold text-slate-300 uppercase">Global Admin</div>
                              )}
                            </td>
                            <td className="px-8 py-5 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button onClick={() => setEditingUser(u)} className="p-2 text-slate-400 hover:text-emerald-600 transition-all"><UserCog className="h-5 w-5" /></button>
                                {u.id !== '1' && (
                                  <button onClick={() => deleteUser(u.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-all"><Trash2 className="h-5 w-5" /></button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'history' && (
             <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-[1000] tracking-tight text-slate-800">Global Inventory Logs</h3>
                  <button onClick={exportInventoryCSV} className="flex items-center gap-2 rounded-xl bg-[#1a1a1a] px-5 py-2.5 text-xs font-black text-white shadow-lg hover:bg-black transition-all">
                    <Download className="h-4 w-4" /> Export CSV
                  </button>
                </div>
                <div className="rounded-[2.5rem] bg-white border border-slate-100 overflow-hidden shadow-sm">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/50">
                      <tr>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Serial Number</th>
                        <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Hub</th>
                        <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {records.slice(0, 50).map(r => (
                        <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-5 font-mono text-xs font-bold text-slate-800">{r.serialNumber}</td>
                          <td className="px-6 py-5 text-center text-xs font-bold text-slate-500">{r.stationId}</td>
                          <td className="px-6 py-5 text-center"><StatusBadge status={r.status} /></td>
                          <td className="px-8 py-5 text-right text-xs font-bold text-slate-400">{format(parseISO(r.timestamp), 'dd MMM, HH:mm')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </div>
          )}

          {view === 'operations' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              {/* Submission Form */}
              <div className="rounded-[2.5rem] bg-white p-8 md:p-12 shadow-2xl border border-slate-100 relative overflow-hidden">
                <div className="flex items-center gap-4 mb-10">
                   <div className="rounded-2xl bg-emerald-600 p-3 text-white">
                      <Clock className="h-6 w-6" />
                   </div>
                   <div>
                      <h3 className="text-2xl font-[1000] text-slate-800 tracking-tight">Finalize Branch Closure</h3>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-1">Audit Log Entry • Station: {currentUser.assignedStation || 'Central Hub'}</p>
                   </div>
                </div>

                <form onSubmit={handleAddOpRecord} className="space-y-10">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <div className="group space-y-2">
                      <label className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400">First Swaps</label>
                      <input type="number" value={opInput.firstSwaps} onChange={e => setOpInput({ ...opInput, firstSwaps: e.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-slate-50 py-5 px-6 text-xl font-black focus:bg-white focus:border-emerald-500 focus:outline-none transition-all" placeholder="0" />
                    </div>
                    <div className="group space-y-2">
                      <label className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400">Subsequent Swaps</label>
                      <input type="number" value={opInput.subsequentSwaps} onChange={e => setOpInput({ ...opInput, subsequentSwaps: e.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-slate-50 py-5 px-6 text-xl font-black focus:bg-white focus:border-emerald-500 focus:outline-none transition-all" placeholder="0" />
                    </div>
                    <div className="group space-y-2">
                      <label className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-600">Expected Collection (₹)</label>
                      <input type="number" value={opInput.cash} readOnly className="w-full rounded-2xl border-2 border-emerald-200 bg-emerald-50/20 py-5 px-6 text-2xl font-[1000] text-emerald-900 focus:outline-none" />
                    </div>
                  </div>
                  <button type="submit" className="w-full md:w-auto flex h-16 items-center justify-center gap-4 rounded-2xl bg-[#1a1a1a] px-16 font-black text-white shadow-2xl hover:bg-black transition-all">
                    <UploadCloud className="h-6 w-6" />
                    <span>Submit Closure</span>
                  </button>
                </form>
              </div>

              {/* Closure History with Filter */}
              <div className="rounded-[2.5rem] bg-white border border-slate-100 overflow-hidden shadow-sm">
                <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-slate-100 p-2 text-slate-600">
                      <History className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-slate-800 tracking-tight">Recent Closures</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Historical Submission Data</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative group min-w-[200px]">
                      <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                      <select 
                        value={closureStationFilter}
                        onChange={(e) => setClosureStationFilter(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-xs font-black text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none transition-all hover:bg-slate-50"
                      >
                        <option value="All">All Stations</option>
                        {STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/50">
                      <tr>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date & Station</th>
                        <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Operator</th>
                        <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Swaps (1st / Sub)</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Cash Collection</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOpRecords.length > 0 ? filteredOpRecords.slice(0, 20).map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-5">
                            <div className="flex flex-col">
                              <span className="text-sm font-black text-slate-800">{format(parseISO(r.date), 'dd MMM yyyy')}</span>
                              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 uppercase mt-0.5 tracking-tighter">
                                <MapPin className="h-3 w-3" /> {r.stationId}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center justify-center gap-2">
                               <OperatorAvatar name={r.operatorName} className="h-6 w-6" />
                               <span className="text-xs font-bold text-slate-600">{r.operatorName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-center">
                            <div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1">
                               <span className="text-xs font-black text-slate-700">{r.firstSwaps}</span>
                               <span className="text-[10px] text-slate-300">/</span>
                               <span className="text-xs font-black text-slate-700">{r.subsequentSwaps}</span>
                            </div>
                          </td>
                          <td className="px-8 py-5 text-right">
                             <span className="text-sm font-[1000] text-slate-900">₹{r.cashCollected.toLocaleString()}</span>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="py-20 text-center">
                            <div className="flex flex-col items-center opacity-30">
                              <Search className="h-10 w-10 mb-2" />
                              <p className="text-sm font-black uppercase tracking-widest">No matching records found</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {showScanner && (
        <ScannerView 
          onScanSuccess={handleScanSuccess} 
          onClose={() => setShowScanner(false)} 
          currentBatchCount={pendingBatch.length}
        />
      )}
    </div>
  );
};

export default App;
