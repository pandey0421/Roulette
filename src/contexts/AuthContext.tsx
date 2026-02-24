import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
    onAuthStateChanged,
    signInAnonymously,
    signInWithPopup,
    GoogleAuthProvider,
    signOut as firebaseSignOut
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export interface UserProfile {
    display_name: string;
    wins: number;
    losses: number;
    games_played: number;
    created_at?: any;
}

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    loginWithGoogle: () => Promise<void>;
    loginAnonymously: () => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [initError, setInitError] = useState<string | null>(null);

    useEffect(() => {
        console.log("AuthContext: Initializing Firebase Auth listener...");

        const timeoutId = setTimeout(() => {
            if (loading) {
                console.warn("AuthContext: Firebase initialization is taking unusually long. Check your internet connection and Firebase config.");
                setInitError("INITIALIZATION_TIMEOUT: Firebase is not responding. Check Console (F12) for details.");
            }
        }, 10000); // 10 second timeout

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            console.log("AuthContext: onAuthStateChanged fired. User:", currentUser?.uid || "null");
            clearTimeout(timeoutId);
            try {
                setUser(currentUser);

                if (currentUser) {
                    // Check for user document
                    const userRef = doc(db, 'users', currentUser.uid);
                    const userSnap = await getDoc(userRef);

                    if (!userSnap.exists()) {
                        // Create initial user document
                        const initialProfile = {
                            display_name: currentUser.displayName || 'Player',
                            wins: 0,
                            losses: 0,
                            games_played: 0,
                            created_at: serverTimestamp(),
                        };

                        await setDoc(userRef, initialProfile);
                        setProfile(initialProfile as UserProfile);
                    } else {
                        setProfile(userSnap.data() as UserProfile);
                    }
                } else {
                    setProfile(null);
                }
            } catch (err) {
                console.error("Auth context initialization error:", err);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const loginWithGoogle = async () => {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
    };

    const loginAnonymously = async () => {
        await signInAnonymously(auth);
    };

    const logout = async () => {
        await firebaseSignOut(auth);
    };

    return (
        <AuthContext.Provider value={{ user, profile, loading, loginWithGoogle, loginAnonymously, logout }}>
            {loading ? (
                <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] text-[#39ff14] font-mono p-4">
                    <div className="animate-pulse mb-4 font-bold tracking-widest">{'>'} INITIALIZING AUTH_SYSTEM...</div>
                    {initError && (
                        <div className="text-red-500 text-xs border border-red-500 p-3 max-w-md text-center bg-red-900 bg-opacity-10">
                            {'>'} ERROR: {initError}
                            <div className="mt-2 text-[10px] opacity-70 italic">
                                Check your .env file and ensure Firebase Authentication is enabled in the console.
                            </div>
                        </div>
                    )}
                </div>
            ) : children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
