import { useState } from 'react';

interface WorkbenchProps {
    onLock: (sequence: number[]) => Promise<void>;
}

// 1 = Live (Amber), 0 = Empty (Gray)
export const Workbench: React.FC<WorkbenchProps> = ({ onLock }) => {
    const [shells, setShells] = useState<(number | null)[]>([null, null, null, null, null, null]);
    const [isLocking, setIsLocking] = useState(false);

    // Count live and empty shells
    const liveCount = shells.filter(s => s === 1).length;
    const emptyCount = shells.filter(s => s === 0).length;

    // Valid when exactly 3 live and 3 empty
    const isValid = liveCount === 3 && emptyCount === 3;

    const handleSlotClick = (index: number) => {
        const newShells = [...shells];
        const current = newShells[index];

        if (current === null) {
            newShells[index] = 1; // Default to Live
        } else if (current === 1) {
            newShells[index] = 0; // Toggle to Empty
        } else {
            newShells[index] = null; // Clear
        }

        setShells(newShells);
    };

    const handleLock = async () => {
        if (!isValid) return;
        setIsLocking(true);
        // Play mechanical click sound here
        try {
            await onLock(shells as number[]);
        } catch (err) {
            console.error("Lock failed", err);
            setIsLocking(false);
        }
    };

    const remainingLive = 3 - liveCount;
    const remainingEmpty = 3 - emptyCount;

    return (
        <div className="flex flex-col items-center justify-center p-8 border border-[var(--color-terminal-green)] bg-[#050505]">
            <h3 className="text-xl uppercase tracking-widest text-white mb-2 shadow-neon">
                CYLINDER WORKBENCH
            </h3>
            <p className="text-sm opacity-70 mb-8 max-w-sm text-center">
                Configure the payload. The sequence determines fate.
            </p>

            <div className="flex gap-8 mb-8">
                <div className="text-center">
                    <p className="text-[#39ff14] text-xs mb-1 uppercase">Live Shells</p>
                    <p className="text-2xl font-mono">{remainingLive > 0 ? remainingLive : 0}</p>
                </div>
                <div className="text-center">
                    <p className="text-gray-400 text-xs mb-1 uppercase">Empty</p>
                    <p className="text-2xl font-mono">{remainingEmpty > 0 ? remainingEmpty : 0}</p>
                </div>
            </div>

            <div className="grid grid-cols-6 gap-2 sm:gap-4 mb-8">
                {shells.map((shell, idx) => (
                    <button
                        key={idx}
                        onClick={() => handleSlotClick(idx)}
                        disabled={isLocking}
                        className={`aspect-square w-10 sm:w-14 border transition-all duration-200 flex items-center justify-center
                            ${shell === 1 ? 'border-amber-500 bg-amber-500 bg-opacity-20 shadow-[0_0_10px_rgba(245,158,11,0.5)]' :
                                shell === 0 ? 'border-gray-500 bg-gray-500 bg-opacity-20' :
                                    'border-[var(--color-terminal-green)] border-opacity-30 hover:border-opacity-100 bg-black bg-opacity-50'
                            }
                        `}
                    >
                        {shell === 1 && <div className="w-1/2 h-1/2 rounded-full bg-amber-500 blur-[2px]"></div>}
                        {shell === 0 && <div className="w-1/2 h-1/2 rounded-full bg-gray-500 opacity-50"></div>}
                        {shell === null && <span className="opacity-20">{idx + 1}</span>}
                    </button>
                ))}
            </div>

            <p className="text-xs opacity-50 mb-6 h-4">
                {liveCount > 3 ? "TOO MANY LIVE SHELLS." : emptyCount > 3 ? "TOO MANY EMPTY SHELLS." : ""}
            </p>

            <button
                onClick={handleLock}
                disabled={!isValid || isLocking}
                className="w-full sm:w-auto px-8 py-3 border border-[var(--color-terminal-green)] text-black bg-[var(--color-terminal-green)] uppercase font-bold tracking-widest hover:bg-white hover:border-white disabled:opacity-30 disabled:hover:bg-[var(--color-terminal-green)] disabled:hover:text-black transition-all"
            >
                {isLocking ? 'LOCKING CHAMBER...' : 'LOCK CHAMBER'}
            </button>
        </div>
    );
};
