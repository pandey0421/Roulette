import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, type UserProfile } from '../contexts/AuthContext';
import { useRoom } from '../hooks/useRoom';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const Lobby = () => {
    const { user, profile, logout } = useAuth();
    const [joinInput, setJoinInput] = useState('');
    const navigate = useNavigate();
    const { createRoom } = useRoom(null); // Just for utility functions

    const [leaderboard, setLeaderboard] = useState<(UserProfile & { id: string })[]>([]);

    const [logs, setLogs] = useState<string[]>([
        '> SYSTEM INITIALIZED',
        '> WELCOME, ' + (profile?.display_name?.toUpperCase() || 'AGENT')
    ]);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const q = query(collection(db, 'users'), orderBy('wins', 'desc'), limit(5));
                const querySnapshot = await getDocs(q);
                const tops: (UserProfile & { id: string })[] = [];
                querySnapshot.forEach((doc) => {
                    tops.push({ id: doc.id, ...doc.data() } as UserProfile & { id: string });
                });
                setLeaderboard(tops);
            } catch (err) {
                console.error("Error fetching leaderboard:", err);
            }
        };

        fetchLeaderboard();
    }, []);

    const addLog = (msg: string) => {
        setLogs(prev => [...prev, '> ' + msg]);
    };

    const handleCreateRoom = async () => {
        const newId = Math.floor(100000 + Math.random() * 900000).toString();
        addLog('INITIALIZING SECURE LINK...');
        addLog(`GENERATING ROOM CIPHER: ${newId}`);
        try {
            await createRoom(newId);
            addLog('ROOM ESTABLISHED. AWAITING CONNECTION...');
            setTimeout(() => {
                navigate(`/room/${newId}`);
            }, 1500);
        } catch (err) {
            addLog('ERROR CREATING ROOM.');
        }
    };

    const handleJoinRoom = async (e: React.FormEvent) => {
        e.preventDefault();
        if (joinInput.length !== 6) {
            addLog('ERROR: INVALID ROOM ID FORMAT');
            return;
        }
        addLog(`ATTEMPTING TO CONNECT TO ${joinInput}...`);
        try {
            // In a real app we might check if room exists first
            navigate(`/room/${joinInput}`);
        } catch (err) {
            addLog('CONNECTION FAILED.');
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-2xl mx-auto">
            <div className="w-full flex justify-between items-end border-b border-[var(--color-terminal-green)] pb-2 mb-8">
                <h2 className="text-2xl uppercase tracking-widest text-[var(--color-neon-green)]">
          // LOBBY
                </h2>
                <div className="text-xs opacity-70 flex items-center gap-4">
                    <span>UID: {user?.uid.substring(0, 8)}</span>
                    <button onClick={logout} className="hover:text-red-500 uppercase underline">
                        Disconnect
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mb-8">
                <div className="p-6 border border-[var(--color-terminal-green)] relative group hover:border-[#39ff14] transition-colors">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#39ff14]"></div>
                    <h3 className="text-xl mb-4 uppercase tracking-widest text-white">Create Link</h3>
                    <p className="text-sm opacity-70 mb-6 min-h-[3rem]">
                        Generate a secure room and await a second connection.
                    </p>
                    <button
                        onClick={handleCreateRoom}
                        className="w-full py-3 bg-[var(--color-terminal-green)] text-black uppercase font-bold tracking-widest hover:bg-white transition-colors"
                    >
                        INITIATE
                    </button>
                </div>

                <div className="p-6 border border-[var(--color-terminal-green)] relative group hover:border-[#39ff14] transition-colors">
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#39ff14]"></div>
                    <h3 className="text-xl mb-4 uppercase tracking-widest text-white">Join Link</h3>
                    <p className="text-sm opacity-70 mb-6 min-h-[3rem]">
                        Enter a 6-digit cipher to connect to an existing room.
                    </p>
                    <form onSubmit={handleJoinRoom} className="flex gap-2">
                        <input
                            type="text"
                            value={joinInput}
                            onChange={e => setJoinInput(e.target.value.replace(/\D/g, '').substring(0, 6))}
                            placeholder="000000"
                            className="flex-1 bg-black border border-[var(--color-terminal-green)] text-[var(--color-terminal-green)] px-4 py-2 text-center uppercase tracking-[0.5em] font-bold focus:outline-none focus:border-white"
                        />
                        <button
                            type="submit"
                            disabled={joinInput.length !== 6}
                            className="px-6 bg-transparent border border-[var(--color-terminal-green)] text-[var(--color-terminal-green)] hover:bg-[var(--color-terminal-green)] hover:text-black transition-colors uppercase font-bold disabled:opacity-50"
                        >
                            CONNECT
                        </button>
                    </form>
                </div>
            </div>

            {/* Terminal Log Output */}
            <div className="w-full bg-[#050505] border border-[var(--color-terminal-green)] p-4 h-48 overflow-y-auto text-left flex flex-col justify-end mb-8">
                {logs.map((log, i) => (
                    <p key={i} className={`text-sm font-mono ${i === logs.length - 1 ? 'animate-pulse' : 'opacity-70'}`}>
                        {log}
                    </p>
                ))}
            </div>

            {/* Leaderboard Panel */}
            <div className="w-full border border-gray-800 p-6 bg-[#0a0f0a]">
                <h3 className="text-xl uppercase tracking-widest text-gray-400 mb-4 border-b border-gray-800 pb-2">Top Gamblers</h3>
                {leaderboard.length === 0 ? (
                    <p className="opacity-50 text-sm">NO DATA AVAILABLE</p>
                ) : (
                    <div className="flex flex-col space-y-2">
                        {leaderboard.map((player, index) => (
                            <div key={player.id} className="flex justify-between items-center bg-black p-3 border border-gray-900">
                                <div className="flex items-center gap-4">
                                    <span className={`font-bold ${index === 0 ? 'text-[#FFD700]' : index === 1 ? 'text-[#C0C0C0]' : index === 2 ? 'text-[#CD7F32]' : 'text-gray-600'}`}>
                                        #{index + 1}
                                    </span>
                                    <span className="uppercase tracking-widest">{player.display_name}</span>
                                    {player.id === user?.uid && <span className="opacity-50 text-xs text-[#39ff14]">(YOU)</span>}
                                </div>
                                <div className="flex gap-4 text-sm font-mono">
                                    <span className="text-[#39ff14]">W: {player.wins || 0}</span>
                                    <span className="text-red-500">L: {player.losses || 0}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
