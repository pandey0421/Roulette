import React from 'react';
import type { GameState } from '../hooks/useRoom';

interface PlayerHandProps {
    gameState: GameState;
    uid: string;
    isCurrentTurn: boolean;
    onActivatePerk: (perk: string) => void;
}

export const PlayerHand: React.FC<PlayerHandProps> = ({ gameState, uid, isCurrentTurn, onActivatePerk }) => {
    const perks = gameState.perks[uid] || [];

    // Quick reference for colors to match the wheel logic
    const getPerkColor = (name: string) => {
        const colors: Record<string, string> = {
            'Shield': '#1E90FF',
            'Glass': '#E0FFFF',
            'Extra Life': '#FFD700',
            'The Thief': '#8A2BE2',
            'The Force': '#FF4500',
            'Skip': '#A9A9A9',
            'The Jam': '#8B0000',
            'Reverse': '#FF1493',
            'Free Spin': '#00FA9A'
        };
        return colors[name] || '#ffffff';
    };

    if (perks.length === 0) {
        return (
            <div className="border border-dashed border-gray-700 p-4 text-center opacity-50 mt-4 h-24 flex items-center justify-center">
                <span className="text-xs uppercase tracking-widest">INVENTORY EMPTY</span>
            </div>
        );
    }

    return (
        <div className="mt-4">
            <h4 className="text-xs uppercase tracking-widest mb-2 opacity-70">TACTICAL INVENTORY</h4>
            <div className="flex flex-wrap gap-2">
                {perks.map((perk, index) => (
                    <button
                        key={`${perk}-${index}`}
                        onClick={() => onActivatePerk(perk)}
                        disabled={!isCurrentTurn}
                        className={`border px-3 py-2 text-xs uppercase tracking-widest font-bold transition-all
                            ${!isCurrentTurn ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}
                        `}
                        style={{
                            borderColor: getPerkColor(perk),
                            color: getPerkColor(perk),
                            backgroundColor: 'rgba(0,0,0,0.5)'
                        }}
                    >
                        {perk}
                    </button>
                ))}
            </div>
        </div>
    );
};
