import React from 'react';
import type { Room } from '../hooks/useRoom';

interface PostGameProps {
    room: Room;
    currentUid: string;
    onRematch: () => void;
    onReturnLobby: () => void;
}

export const PostGame: React.FC<PostGameProps> = ({ room, currentUid, onRematch, onReturnLobby }) => {
    if (!room.gameState) return null;

    const myHearts = room.gameState.hearts[currentUid] || 0;
    const isWinner = myHearts > 0;

    // Safety check just in case both died or something weird happened, but logic states 0 triggers finish.

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] text-center w-full max-w-2xl mx-auto px-4">

            <div className="mb-12">
                <h1 className={`text-5xl md:text-7xl uppercase tracking-widest font-bold mb-4 ${isWinner ? 'text-[#39ff14]' : 'text-red-600'}`}>
                    {isWinner ? 'SURVIVOR' : 'DECEASED'}
                </h1>
                <p className="text-xl opacity-60 uppercase tracking-widest">
                    {isWinner ? 'Contract fulfilled.' : 'End of the line.'}
                </p>
            </div>

            <div className="w-full border border-gray-800 bg-[#0a0a0a] p-8 mb-12 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gray-500 to-transparent opacity-20"></div>

                <h2 className="text-2xl uppercase tracking-widest mb-6 opacity-80 border-b border-gray-800 pb-2">Coroner's Report</h2>

                <div className="grid grid-cols-2 gap-8 text-left mb-8">
                    <div>
                        <p className="text-xs uppercase tracking-widest opacity-50 mb-1">YOUR HP</p>
                        <p className={`text-3xl font-mono ${myHearts > 0 ? 'text-[#39ff14]' : 'text-red-500'}`}>{myHearts}</p>
                    </div>
                    <div>
                        <p className="text-xs uppercase tracking-widest opacity-50 mb-1">ROUNDS FIRED</p>
                        <p className="text-3xl font-mono text-white">{room.gameState.current_index}</p>
                    </div>
                </div>

                {/* Show the original cylinder sequence */}
                <div className="mt-8 border-t border-gray-800 pt-6">
                    <p className="text-xs uppercase tracking-widest opacity-50 mb-4">CONFISCATED CYLINDER SEQUENCE</p>
                    <div className="flex justify-center space-x-2">
                        {room.gameState.cylinder.map((shell, idx) => (
                            <div
                                key={idx}
                                className={`w-8 h-12 border ${shell === 1 ? 'bg-red-900 border-red-500' :
                                    shell === 0 ? 'bg-gray-800 border-gray-500' : 'border-gray-800'
                                    } flex items-center justify-center opacity-80`}
                            >
                                <span className="text-xs font-mono">{shell === 1 ? 'LIVE' : shell === 0 ? 'BLNK' : '?'}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-8 w-full">
                <button
                    onClick={onRematch}
                    className="flex-1 border-2 border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black py-4 uppercase tracking-widest font-bold transition-all shadow-[0_0_15px_rgba(57,255,20,0.2)] hover:shadow-[0_0_30px_rgba(57,255,20,0.6)]"
                >
                    DOUBLE OR NOTHING
                </button>
                <button
                    onClick={onReturnLobby}
                    className="flex-1 border-2 border-gray-700 text-gray-400 hover:border-white hover:text-white py-4 uppercase tracking-widest transition-all"
                >
                    FLEE TO LOBBY
                </button>
            </div>

        </div>
    );
};
