import { useEffect, useState } from 'react';

export const DeciderDread = () => {
    const [pulse, setPulse] = useState(false);

    useEffect(() => {
        // Mock increasing tension
        const interval = setInterval(() => {
            setPulse(p => !p);
            // Play heartbeat sound here if needed
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex flex-col items-center justify-center p-8 h-full min-h-[300px] border border-red-900 bg-[#050000] relative overflow-hidden">
            {pulse && (
                <div className="absolute inset-0 bg-red-900 opacity-5 pointer-events-none transition-opacity duration-500"></div>
            )}

            <div className="relative z-10 text-center">
                <div className={`inline-block border border-red-500 p-4 mb-4 transition-all duration-500 ${pulse ? 'scale-105 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'scale-100'}`}>
                    <span className="text-red-500 text-3xl font-mono tracking-widest">AWAITING SYSTEM LOCK</span>
                </div>

                <p className={`text-red-500 opacity-70 font-mono text-sm mt-8 uppercase tracking-widest transition-opacity duration-300 ${pulse ? 'opacity-100' : 'opacity-40'}`}>
                    Opponent is determining the sequence...
                </p>
                <p className="text-xs text-red-900 mt-2 font-mono">
                    {'>'} DO NOT DISCONNECT
                </p>
            </div>
        </div>
    );
};
