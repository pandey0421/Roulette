import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import { useAuth } from '../contexts/AuthContext';
import { Workbench } from '../components/Workbench';
import { DeciderDread } from '../components/DeciderDread';
import { WheelOfFate } from '../components/WheelOfFate';
import { PlayerHand } from '../components/PlayerHand';
import { ActionPanel } from '../components/ActionPanel';
import { PostGame } from '../components/PostGame';

export const Room = () => {
    const { roomId } = useParams<{ roomId: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { room, loading, error, joinRoom, lockCylinder, tradeHeartForSpins, processSpin, activatePerk, fireShell, requestRematch } = useRoom(roomId || null);
    const [hasJoined, setHasJoined] = useState(false);
    const [shotAnimation, setShotAnimation] = useState<'red' | 'white' | null>(null);

    useEffect(() => {
        if (!roomId) {
            navigate('/lobby');
            return;
        }

        // Attempt to join if waiting and we are not in the room yet
        if (room && room.status === 'waiting' && user && !room.players.includes(user.uid) && !hasJoined) {
            setHasJoined(true);
            joinRoom(roomId).catch(err => {
                console.error('Failed to join room', err);
                setHasJoined(false);
            });
        }
    }, [room, roomId, user, joinRoom, navigate, hasJoined]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[80vh]">
                <p className="animate-pulse">{'>'} SECURING LINK...</p>
            </div>
        );
    }

    if (error || !room) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh]">
                <p className="text-red-500 mb-4">{'>'} ERROR: {error || 'ROOM NOT FOUND'}</p>
                <button onClick={() => navigate('/lobby')} className="underline hover:text-white uppercase tracking-widest">
                    RETURN TO LOBBY
                </button>
            </div>
        );
    }

    const isOrderer = user?.uid === room.roles.orderer;
    const isDecider = user?.uid === room.roles.decider;
    const roleDisplay = isOrderer ? 'ORDERER' : isDecider ? 'DECIDER' : 'SPECTATOR';

    return (
        <div className="flex flex-col min-h-[80vh] w-full max-w-4xl mx-auto">
            {/* Header */}
            <div className="w-full flex justify-between items-end border-b border-[var(--color-terminal-green)] pb-2 mb-8">
                <div>
                    <h2 className="text-2xl uppercase tracking-widest text-[#39ff14]">
            // ROOM_{roomId}
                    </h2>
                    <p className="text-sm opacity-70 mt-1">STATUS: {room.status.toUpperCase()}</p>
                </div>
                <div className="text-right flex flex-col items-end">
                    <span className="text-xs opacity-70">UID: {user?.uid.substring(0, 8)}</span>
                    <span className="font-bold border border-[#39ff14] px-2 py-1 mt-1 text-xs tracking-widest bg-[#0a0f0a] text-[#39ff14]">
                        ROLE: {roleDisplay}
                    </span>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">

                {/* Players Sidebar */}
                <div className="col-span-1 border border-[var(--color-terminal-green)] p-4 relative bg-[#050505] flex flex-col h-full">
                    <div className="border-b border-[#39ff14] border-opacity-30 pb-2 mb-4">
                        <h3 className="uppercase tracking-widest text-sm text-white">CONNECTIONS [ {room.players.length}/2 ]</h3>
                    </div>

                    <div className="space-y-4 flex-1">
                        <div className="p-2 border border-dashed border-[#39ff14] opacity-80">
                            <p className="text-xs text-[#39ff14] mb-1">P1 (ORDERER)</p>
                            <p className="font-mono text-sm truncate">{room.roles.orderer}</p>
                        </div>

                        {room.roles.decider ? (
                            <div className="p-2 border border-dashed border-[#39ff14] opacity-80 animate-pulse">
                                <p className="text-xs text-[#39ff14] mb-1">P2 (DECIDER)</p>
                                <p className="font-mono text-sm truncate">{room.roles.decider}</p>
                            </div>
                        ) : (
                            <div className="p-2 border border-dashed border-gray-600 opacity-50">
                                <p className="text-xs text-gray-400 mb-1">P2 (DECIDER)</p>
                                <p className="font-mono text-sm animate-pulse">AWAITING CONNECTION...</p>
                            </div>
                        )}
                    </div>

                    <button onClick={() => navigate('/lobby')} className="mt-auto w-full py-2 border border-red-900 text-red-500 hover:bg-red-900 hover:text-white transition-colors uppercase text-xs tracking-widest">
                        ABORT MISSION
                    </button>
                </div>

                {/* Game Stage Placeholder */}
                <div className="col-span-1 md:col-span-2 border border-[var(--color-terminal-green)] relative p-8 flex items-center justify-center bg-black">
                    {room.status === 'waiting' && (
                        <div className="text-center">
                            <div className="inline-block border border-[#39ff14] p-4 mb-4">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#39ff14] opacity-20 left-0 top-0"></span>
                                <span className="relative text-2xl font-mono tracking-widest">{roomId}</span>
                            </div>
                            <p className="text-sm opacity-70 animate-pulse">TRANSMIT THIS CIPHER TO SECOND PLAYER</p>
                        </div>
                    )}

                    {room.status === 'active' && room.gameState && (
                        <div className="w-full h-full flex flex-col">
                            {room.gameState.phase === 'LOADING' && (
                                <>
                                    {isOrderer ? (
                                        <Workbench
                                            onLock={(seq) => lockCylinder(room.id, seq)}
                                        />
                                    ) : isDecider ? (
                                        <DeciderDread />
                                    ) : (
                                        <div className="text-center mt-20 opacity-50 uppercase tracking-widest text-xs">
                                            Observer mode active. Awaiting sequence generation.
                                        </div>
                                    )}
                                </>
                            )}

                            {room.gameState.phase === 'GAMBLE' && (
                                <div className="flex flex-col h-full w-full relative">
                                    <div className="absolute top-0 right-0 p-4 text-right">
                                        <div className="text-[#ff3939] uppercase tracking-widest text-xs font-bold mb-1 border border-[#ff3939] px-2 py-1 inline-block">
                                            HP: {room.gameState.hearts[user?.uid || ''] || 0}/3
                                        </div>
                                        <div className="text-[#39ff14] uppercase tracking-widest text-xs font-bold border border-[#39ff14] px-2 py-1 inline-block ml-2">
                                            SPINS: {room.gameState.spins[user?.uid || ''] || 0}
                                        </div>
                                    </div>

                                    <h3 className="text-xl mb-4 uppercase tracking-widest text-white shadow-neon text-center pt-4">
                                        PHASE 3: THE RITUAL
                                    </h3>

                                    <div className="flex-1 overflow-y-auto">

                                        {/* Action Panel for Shooting */}
                                        <ActionPanel
                                            gameState={room.gameState}
                                            uid={user?.uid || ''}
                                            opponentUid={isOrderer ? room.roles.decider : room.roles.orderer}
                                            isCurrentTurn={room.gameState.current_turn === user?.uid}
                                            onFireShell={(target) => fireShell(room.id, target)}
                                            onAnimateShot={(result) => {
                                                if (result.isLive) {
                                                    setShotAnimation('red');
                                                } else {
                                                    setShotAnimation('white');
                                                }
                                                setTimeout(() => setShotAnimation(null), 800);
                                            }}
                                        />

                                        {/* Trade Button / Wheel Area */}
                                        <div className="text-center mb-8 border-t border-[#111] pt-6 mx-4">
                                            <button
                                                onClick={() => tradeHeartForSpins(room.id)}
                                                disabled={(room.gameState?.hearts[user?.uid || ''] || 0) <= 1}
                                                className="border border-[#ff3939] text-[#ff3939] px-4 py-2 text-[10px] uppercase tracking-widest hover:bg-[#ff3939] hover:text-black transition-colors disabled:opacity-30 disabled:cursor-not-allowed mb-4"
                                            >
                                                SACRIFICE 1 HP FOR 2 SPINS
                                            </button>

                                            <WheelOfFate
                                                disabled={(room.gameState?.spins[user?.uid || ''] || 0) <= 0}
                                                onSpinComplete={(result) => processSpin(room.id, result)}
                                            />
                                        </div>
                                    </div>

                                    {/* Footer: Hand */}
                                    <div className="border-t border-[#39ff14] p-4 mt-auto w-full bg-[#0a0f0a]">
                                        <PlayerHand
                                            gameState={room.gameState}
                                            uid={user?.uid || ''}
                                            isCurrentTurn={room.gameState.current_turn === user?.uid}
                                            onActivatePerk={(perk) => activatePerk(room.id, perk)}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Post Game Screen */}
            {room.status === 'finished' && (
                <div className="fixed inset-0 z-40 bg-[#050505] flex items-center justify-center pt-8">
                    <PostGame
                        room={room}
                        currentUid={user?.uid || ''}
                        onRematch={() => requestRematch(room.id)}
                        onReturnLobby={() => navigate('/lobby')}
                    />
                </div>
            )}

            {/* Global Screen Flash Overlay */}
            {shotAnimation === 'red' && (
                <div className="fixed inset-0 bg-red-600 z-50 mix-blend-color-burn animate-fade-out pointer-events-none" />
            )}
            {shotAnimation === 'white' && (
                <div className="fixed inset-0 bg-white z-50 mix-blend-overlay animate-fade-out-fast pointer-events-none" />
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                .animate-fade-out {
                    animation: fadeOut 0.8s ease-out forwards;
                }
                .animate-fade-out-fast {
                    animation: fadeOut 0.3s ease-out forwards;
                }
                @keyframes fadeOut {
                    0% { opacity: 0.8; }
                    100% { opacity: 0; }
                }
            `}} />
        </div>
    );
};
