import React, { useState } from 'react';
import type { GameState } from '../hooks/useRoom';

interface ActionPanelProps {
    gameState: GameState;
    uid: string;
    opponentUid: string;
    isCurrentTurn: boolean;
    onFireShell: (targetId: string) => Promise<{ isLive: boolean, target: string } | undefined>;
    onAnimateShot: (result: { isLive: boolean, target: string }) => void;
}

export const ActionPanel: React.FC<ActionPanelProps> = ({
    gameState,
    uid,
    opponentUid,
    isCurrentTurn,
    onFireShell,
    onAnimateShot
}) => {
    const [isSqueezing, setIsSqueezing] = useState<string | null>(null);

    const handleShoot = async (targetId: string) => {
        if (!isCurrentTurn || isSqueezing) return;

        // Visual "squeeze" anticipation phase
        setIsSqueezing(targetId);

        // Pseudo-audio/visual delay
        setTimeout(async () => {
            const result = await onFireShell(targetId);
            setIsSqueezing(null);
            if (result) {
                onAnimateShot(result);
            }
        }, 1000);
    };

    const forceTarget = gameState.nextShotForced;
    const canShootOpponent = isCurrentTurn && (!forceTarget || forceTarget === opponentUid);
    const canShootSelf = isCurrentTurn && (!forceTarget || forceTarget === uid);

    return (
        <div className="flex flex-col items-center justify-center space-y-4 my-8 p-4 border border-[var(--color-terminal-green)] bg-[#050505] relative w-full max-w-sm mx-auto">
            {/* Turn Indicator */}
            <div className={`absolute -top-3 px-2 text-xs font-bold tracking-widest ${isCurrentTurn ? 'bg-[#39ff14] text-black' : 'bg-gray-800 text-gray-400'}`}>
                {isCurrentTurn ? 'YOUR TURN TO ACT' : 'AWAITING OPPONENT ACTION'}
            </div>

            {/* Cylinder Index Vis (Dread meter) */}
            <div className="w-full flex justify-between px-4 mb-4 opacity-50">
                {[0, 1, 2, 3, 4, 5].map(idx => (
                    <div
                        key={idx}
                        className={`w-3 h-3 rounded-full border ${idx < gameState.current_index ? 'bg-red-900 border-red-500' : idx === gameState.current_index ? 'animate-pulse bg-[#39ff14] border-[#39ff14]' : 'border-gray-600'}`}
                    />
                ))}
            </div>

            <div className="flex w-full space-x-4">
                <button
                    onClick={() => handleShoot(opponentUid)}
                    disabled={!canShootOpponent || isSqueezing !== null}
                    className={`flex-1 py-4 uppercase tracking-widest font-bold border-2 transition-all duration-100 
                        ${!canShootOpponent
                            ? 'border-gray-800 text-gray-600 bg-black cursor-not-allowed'
                            : isSqueezing === opponentUid
                                ? 'border-white text-white bg-red-900 scale-95 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]'
                                : 'border-red-500 text-red-500 hover:bg-red-500 hover:text-black'
                        }
                    `}
                >
                    {isSqueezing === opponentUid ? 'SQUEEZING...' : 'SHOOT OPPONENT'}
                </button>

                <button
                    onClick={() => handleShoot(uid)}
                    disabled={!canShootSelf || isSqueezing !== null}
                    className={`flex-1 py-4 uppercase tracking-widest font-bold border-2 transition-all duration-100
                        ${!canShootSelf
                            ? 'border-gray-800 text-gray-600 bg-black cursor-not-allowed'
                            : isSqueezing === uid
                                ? 'border-white text-white bg-gray-600 scale-95 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]'
                                : 'border-gray-400 text-gray-400 hover:bg-gray-400 hover:text-black hover:border-white'
                        }
                    `}
                >
                    {isSqueezing === uid ? 'SQUEEZING...' : 'SHOOT SELF'}
                </button>
            </div>

            {/* Force Indicator Notice */}
            {forceTarget && (
                <div className="text-red-500 text-[10px] animate-pulse uppercase tracking-widest text-center mt-2">
                    THE FORCE COMMANDS YOUR TARGET
                </div>
            )}
        </div>
    );
};
