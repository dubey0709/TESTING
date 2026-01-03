
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  deleteDoc, 
  setDoc,
  getDocs,
  Firestore,
  FirestoreError
} from "firebase/firestore";
import { BatteryRecord, DailyOperationalRecord, User, AttendanceRecord } from "../types";

// Configuration using environment variables.
const firebaseConfig = {
  apiKey: (process.env as any).FIREBASE_API_KEY || "YOUR_API_KEY",
  authDomain: (process.env as any).FIREBASE_AUTH_DOMAIN || "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: (process.env as any).FIREBASE_PROJECT_ID || "YOUR_PROJECT_ID",
  storageBucket: (process.env as any).FIREBASE_STORAGE_BUCKET || "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: (process.env as any).FIREBASE_MESSAGING_SENDER_ID || "YOUR_SENDER_ID",
  appId: (process.env as any).FIREBASE_APP_ID || "YOUR_APP_ID"
};

const isConfigured = 
  firebaseConfig.apiKey !== "YOUR_API_KEY" && 
  firebaseConfig.projectId !== "YOUR_PROJECT_ID";

let db: Firestore | null = null;

if (isConfigured) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    console.log("Firebase initialized.");
  } catch (error) {
    console.error("Firebase init failed:", error);
  }
}

export const isCloudConnected = !!db;

// Cache Keys
const CACHE_KEYS = {
  RECORDS: 'bd_cache_records',
  CLOSURES: 'bd_cache_closures',
  USERS: 'bd_cache_users',
  ATTENDANCE: 'bd_cache_attendance'
};

class LocalCacheService {
  get<T>(key: string): T[] {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  set<T>(key: string, data: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent(`update_${key}`, { detail: data }));
    } catch (e) {}
  }

  addItem<T>(key: string, item: T) {
    const current = this.get<T>(key);
    this.set(key, [item, ...current]);
  }
}

const cache = new LocalCacheService();

const handlePermissionError = (error: FirestoreError, context: string) => {
  if (error.code === 'permission-denied') {
    console.error(`[Firebase ${context}] Permission Denied. 
      Action Required: Update your Firestore Security Rules in the Firebase Console.
      Go to: https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/rules`);
  } else {
    console.error(`[Firebase ${context}] Error:`, error);
  }
};

class MockFirebaseService {
  async saveRecord(record: Omit<BatteryRecord, 'id'>) {
    const newRecord = { ...record, id: 'local_' + Math.random().toString(36).substr(2, 9) };
    cache.addItem(CACHE_KEYS.RECORDS, newRecord);
    return { id: newRecord.id };
  }

  subscribeToRecords(callback: (records: BatteryRecord[]) => void) {
    callback(cache.get(CACHE_KEYS.RECORDS));
    const handleUpdate = (e: any) => callback(e.detail);
    window.addEventListener(`update_${CACHE_KEYS.RECORDS}`, handleUpdate);
    return () => window.removeEventListener(`update_${CACHE_KEYS.RECORDS}`, handleUpdate);
  }

  async saveClosure(closure: Omit<DailyOperationalRecord, 'id'>) {
    const newClosure = { ...closure, id: 'local_' + Math.random().toString(36).substr(2, 9) };
    cache.addItem(CACHE_KEYS.CLOSURES, newClosure);
    return { id: newClosure.id };
  }

  subscribeToClosures(callback: (closures: DailyOperationalRecord[]) => void) {
    callback(cache.get(CACHE_KEYS.CLOSURES));
    const handleUpdate = (e: any) => callback(e.detail);
    window.addEventListener(`update_${CACHE_KEYS.CLOSURES}`, handleUpdate);
    return () => window.removeEventListener(`update_${CACHE_KEYS.CLOSURES}`, handleUpdate);
  }

  async saveUser(user: User) {
    const users = cache.get<User>(CACHE_KEYS.USERS);
    const existingIdx = users.findIndex(u => u.id === user.id);
    if (existingIdx >= 0) {
      users[existingIdx] = user;
    } else {
      users.push(user);
    }
    cache.set(CACHE_KEYS.USERS, users);
  }

  async deleteUser(id: string) {
    const users = cache.get<User>(CACHE_KEYS.USERS).filter(u => u.id !== id);
    cache.set(CACHE_KEYS.USERS, users);
  }

  subscribeToUsers(callback: (users: User[]) => void) {
    callback(cache.get(CACHE_KEYS.USERS));
    const handleUpdate = (e: any) => callback(e.detail);
    window.addEventListener(`update_${CACHE_KEYS.USERS}`, handleUpdate);
    return () => window.removeEventListener(`update_${CACHE_KEYS.USERS}`, handleUpdate);
  }

  async saveAttendance(record: Omit<AttendanceRecord, 'id'>) {
    const newRecord = { ...record, id: 'local_' + Math.random().toString(36).substr(2, 9) };
    cache.addItem(CACHE_KEYS.ATTENDANCE, newRecord);
    return { id: newRecord.id };
  }

  subscribeToAttendance(callback: (records: AttendanceRecord[]) => void) {
    callback(cache.get(CACHE_KEYS.ATTENDANCE));
    const handleUpdate = (e: any) => callback(e.detail);
    window.addEventListener(`update_${CACHE_KEYS.ATTENDANCE}`, handleUpdate);
    return () => window.removeEventListener(`update_${CACHE_KEYS.ATTENDANCE}`, handleUpdate);
  }
}

const mockService = new MockFirebaseService();

export const firebaseService = {
  saveRecord: async (record: Omit<BatteryRecord, 'id'>) => {
    const tempId = 'temp_' + Date.now();
    const tempRecord = { ...record, id: tempId };
    cache.addItem(CACHE_KEYS.RECORDS, tempRecord);

    if (db) {
      try {
        return await addDoc(collection(db, "battery_records"), record);
      } catch (e: any) {
        handlePermissionError(e, "saveRecord");
      }
    }
    return { id: tempId };
  },
  
  subscribeToRecords: (callback: (records: BatteryRecord[]) => void) => {
    callback(cache.get(CACHE_KEYS.RECORDS));

    if (db) {
      const q = query(collection(db, "battery_records"), orderBy("timestamp", "desc"));
      return onSnapshot(q, (snapshot) => {
        const records = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as BatteryRecord[];
        cache.set(CACHE_KEYS.RECORDS, records);
        callback(records);
      }, (err) => {
        handlePermissionError(err, "subscribeToRecords");
        // Maintain fallback to cache subscription if permission fails
        mockService.subscribeToRecords(callback);
      });
    }
    return mockService.subscribeToRecords(callback);
  },

  saveClosure: async (closure: Omit<DailyOperationalRecord, 'id'>) => {
    const tempId = 'temp_cls_' + Date.now();
    const tempClosure = { ...closure, id: tempId };
    cache.addItem(CACHE_KEYS.CLOSURES, tempClosure);

    if (db) {
      try {
        return await addDoc(collection(db, "daily_closures"), closure);
      } catch (e: any) {
        handlePermissionError(e, "saveClosure");
      }
    }
    return { id: tempId };
  },

  subscribeToClosures: (callback: (closures: DailyOperationalRecord[]) => void) => {
    callback(cache.get(CACHE_KEYS.CLOSURES));

    if (db) {
      const q = query(collection(db, "daily_closures"), orderBy("date", "desc"));
      return onSnapshot(q, (snapshot) => {
        const closures = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as DailyOperationalRecord[];
        cache.set(CACHE_KEYS.CLOSURES, closures);
        callback(closures);
      }, (err) => {
        handlePermissionError(err, "subscribeToClosures");
        mockService.subscribeToClosures(callback);
      });
    }
    return mockService.subscribeToClosures(callback);
  },

  saveUser: async (user: User) => {
    const users = cache.get<User>(CACHE_KEYS.USERS);
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) users[idx] = user; else users.push(user);
    cache.set(CACHE_KEYS.USERS, users);

    if (db) {
      try {
        const userRef = doc(db, "users", user.id);
        return await setDoc(userRef, user);
      } catch (e: any) {
        handlePermissionError(e, "saveUser");
      }
    }
  },

  deleteUser: async (id: string) => {
    const users = cache.get<User>(CACHE_KEYS.USERS).filter(u => u.id !== id);
    cache.set(CACHE_KEYS.USERS, users);

    if (db) {
      try {
        const userRef = doc(db, "users", id);
        return await deleteDoc(userRef);
      } catch (e: any) {
        handlePermissionError(e, "deleteUser");
      }
    }
  },

  subscribeToUsers: (callback: (users: User[]) => void) => {
    callback(cache.get(CACHE_KEYS.USERS));

    if (db) {
      return onSnapshot(collection(db, "users"), (snapshot) => {
        const users = snapshot.docs.map(doc => ({
          ...doc.data()
        })) as User[];
        cache.set(CACHE_KEYS.USERS, users);
        callback(users);
      }, (err) => {
        handlePermissionError(err, "subscribeToUsers");
        mockService.subscribeToUsers(callback);
      });
    }
    return mockService.subscribeToUsers(callback);
  },

  getUsersOnce: async () => {
    const localUsers = cache.get<User>(CACHE_KEYS.USERS);
    if (db) {
      try {
        const snapshot = await getDocs(collection(db, "users"));
        const users = snapshot.docs.map(doc => doc.data()) as User[];
        cache.set(CACHE_KEYS.USERS, users);
        return users;
      } catch (e: any) {
        handlePermissionError(e, "getUsersOnce");
      }
    }
    return localUsers;
  },

  saveAttendance: async (record: Omit<AttendanceRecord, 'id'>) => {
    const tempId = 'temp_att_' + Date.now();
    const tempAtt = { ...record, id: tempId };
    cache.addItem(CACHE_KEYS.ATTENDANCE, tempAtt);

    if (db) {
      try {
        return await addDoc(collection(db, "attendance"), record);
      } catch (e: any) {
        handlePermissionError(e, "saveAttendance");
      }
    }
    return { id: tempId };
  },

  subscribeToAttendance: (callback: (records: AttendanceRecord[]) => void) => {
    callback(cache.get(CACHE_KEYS.ATTENDANCE));

    if (db) {
      const q = query(collection(db, "attendance"), orderBy("timestamp", "desc"));
      return onSnapshot(q, (snapshot) => {
        const records = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as AttendanceRecord[];
        cache.set(CACHE_KEYS.ATTENDANCE, records);
        callback(records);
      }, (err) => {
        handlePermissionError(err, "subscribeToAttendance");
        mockService.subscribeToAttendance(callback);
      });
    }
    return mockService.subscribeToAttendance(callback);
  }
};