import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Terminal, ShieldAlert } from 'lucide-react';
import { Navigate } from 'react-router-dom';

export const Login = () => {
    const { user, loginWithGoogle, loginAnonymously } = useAuth();
    const [error, setError] = useState('');
    const [isLoggingIn, setIsLoggingIn] = useState(false);

    if (user) {
        return <Navigate to="/lobby" replace />;
    }

    const handleLogin = async (provider: 'google' | 'anon') => {
        try {
            setIsLoggingIn(true);
            setError('');
            if (provider === 'google') {
                await loginWithGoogle();
            } else {
                await loginAnonymously();
            }
        } catch (err: any) {
            setError(err.message);
            setIsLoggingIn(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh]">
            <div className="mb-8 text-center text-[var(--color-neon-green)] flex flex-col items-center">
                <Terminal size={64} className="mb-4" />
                <h1 className="text-4xl font-bold tracking-widest uppercase shadow-neon">
                    ROULETTE
                </h1>
                <p className="mt-2 text-sm opacity-80 uppercase tracking-widest">
                    SYSTEM_ACCESS
                </p>
            </div>

            <div className="w-full max-w-md p-8 border border-[var(--color-terminal-green)] bg-black shadow-lg rounded-sm relative overflow-hidden">
                {/* Decorative corner brackets */}
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[var(--color-terminal-green)]"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[var(--color-terminal-green)]"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[var(--color-terminal-green)]"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[var(--color-terminal-green)]"></div>

                <div className="mb-6 animate-pulse">
                    <p className="text-sm">{'>'} AWAITING CREDENTIALS...</p>
                </div>

                <div className="space-y-4 relative z-10">
                    <button
                        onClick={() => handleLogin('anon')}
                        disabled={isLoggingIn}
                        className="w-full py-3 border border-[var(--color-terminal-green)] text-[var(--color-terminal-green)] hover:bg-[var(--color-terminal-green)] hover:text-black transition-colors uppercase tracking-widest font-bold disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        <ShieldAlert size={18} />
                        Connect Anonymously
                    </button>

                    <button
                        onClick={() => handleLogin('google')}
                        disabled={isLoggingIn}
                        className="w-full py-3 border border-white text-white hover:bg-white hover:text-black transition-colors uppercase tracking-widest font-bold disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        Connect with Google
                    </button>
                </div>

                {error && (
                    <div className="mt-4 p-3 border border-red-500 text-red-500 text-sm">
                        {'>'} ERROR: {error}
                    </div>
                )}
            </div>
        </div>
    );
};
