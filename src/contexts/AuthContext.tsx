import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  type User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/firebase/config';
import type { User, Admin } from '@/types';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userData: User | null;
  adminData: Admin | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, phone: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Predefined admin accounts
const ADMIN_EMAILS = ['admin@livertonmarket.com', 'manager@livertonmarket.com'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [adminData, setAdminData] = useState<Admin | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!currentUser;
  const isAdmin = adminData !== null || (userData?.role === 'admin');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        await fetchUserData(user.uid);
      } else {
        setUserData(null);
        setAdminData(null);
      }
      
      setIsLoading(false);
    });

    return unsubscribe;
  }, []);

  const fetchUserData = async (uid: string) => {
    try {
      // Check if admin first
      const adminDoc = await getDoc(doc(db, 'admins', uid));
      if (adminDoc.exists()) {
        const adminData = adminDoc.data() as Admin;
        setAdminData(adminData);
        setUserData(null);
        return;
      }

      // Check users collection
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as User;
        setUserData(userData);
        setAdminData(null);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const refreshUserData = async () => {
    if (currentUser) {
      await fetchUserData(currentUser.uid);
    }
  };

  const login = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    
    // Check if admin login
    if (ADMIN_EMAILS.includes(email.toLowerCase())) {
      const adminDoc = await getDoc(doc(db, 'admins', result.user.uid));
      if (!adminDoc.exists()) {
        // Create admin record if not exists
        await setDoc(doc(db, 'admins', result.user.uid), {
          id: result.user.uid,
          email: result.user.email,
          name: 'Admin',
          role: 'admin',
          permissions: ['all'],
          lastLogin: serverTimestamp()
        });
      } else {
        await updateDoc(doc(db, 'admins', result.user.uid), {
          lastLogin: serverTimestamp()
        });
      }
    } else {
      // Update user last activity
      await updateDoc(doc(db, 'users', result.user.uid), {
        lastActivity: serverTimestamp()
      });
    }
  };

  const register = async (email: string, password: string, name: string, phone: string) => {
    // Prevent admin email registration
    if (ADMIN_EMAILS.includes(email.toLowerCase())) {
      throw new Error('This email is reserved');
    }

    const result = await createUserWithEmailAndPassword(auth, email, password);
    
    // Create user document
    await setDoc(doc(db, 'users', result.user.uid), {
      id: result.user.uid,
      email: result.user.email,
      name,
      phone,
      role: 'user',
      createdAt: serverTimestamp(),
      lastActivity: serverTimestamp(),
      isSuspended: false,
      ordersCount: 0,
      totalSpend: 0
    });

    // Create empty cart
    await setDoc(doc(db, 'carts', result.user.uid), {
      userId: result.user.uid,
      items: [],
      total: 0,
      updatedAt: serverTimestamp()
    });
  };

  const logout = async () => {
    await signOut(auth);
    setUserData(null);
    setAdminData(null);
  };

  const value: AuthContextType = {
    currentUser,
    userData,
    adminData,
    isLoading,
    isAuthenticated,
    isAdmin,
    login,
    register,
    logout,
    refreshUserData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
