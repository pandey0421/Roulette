import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, updateDoc, runTransaction, increment } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

export type RoomStatus = 'waiting' | 'loading' | 'active' | 'finished';

export interface GameState {
    phase: 'LOADING' | 'GAMBLE';
    hearts: Record<string, number>;
    spins: Record<string, number>;
    hasShield: Record<string, boolean>;
    nextShotForced: string | null;
    perks: Record<string, string[]>;
    current_turn: string;
    current_index: number;
    cylinder: (number | null)[];
}

export interface Room {
    id: string;
    status: RoomStatus;
    players: string[];
    roles: {
        orderer: string;
        decider: string;
    };
    gameState?: GameState;
}

export const useRoom = (roomId: string | null) => {
    const [room, setRoom] = useState<Room | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { user } = useAuth();

    useEffect(() => {
        if (!roomId) {
            setRoom(null);
            setLoading(false);
            return;
        }

        setLoading(true);

        const unsubscribe = onSnapshot(
            doc(db, 'rooms', roomId),
            (docSnap) => {
                if (docSnap.exists()) {
                    setRoom({ id: docSnap.id, ...docSnap.data() } as Room);
                } else {
                    setError('Room not found');
                    setRoom(null);
                }
                setLoading(false);
            },
            (err) => {
                console.error('Error listening to room:', err);
                setError(err.message);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [roomId]);

    // Actions
    const createRoom = async (newRoomId: string) => {
        if (!user) return;

        const newRoomRef = doc(db, 'rooms', newRoomId);

        // Initial creator becomes Orderer. Decider is empty for now until second player joins.
        const initialRoomData = {
            status: 'waiting',
            players: [user.uid],
            roles: {
                orderer: user.uid,
                decider: ''
            },
            // GameState will be populated when active
        };

        await setDoc(newRoomRef, initialRoomData);
    };

    const joinRoom = async (existingRoomId: string) => {
        if (!user || !room) return;

        // Only join if waiting and not already in players list
        if (room.status === 'waiting' && !room.players.includes(user.uid)) {
            const roomRef = doc(db, 'rooms', existingRoomId);

            const newPlayers = [...room.players, user.uid];
            const orderer = room.roles.orderer;
            const decider = user.uid;

            const initialGameState: GameState = {
                phase: 'LOADING',
                hearts: {
                    [orderer]: 3,
                    [decider]: 3
                },
                spins: {
                    [orderer]: 0,
                    [decider]: 0
                },
                hasShield: {
                    [orderer]: false,
                    [decider]: false
                },
                nextShotForced: null,
                perks: {
                    [orderer]: [],
                    [decider]: []
                },
                current_turn: orderer,
                current_index: 0,
                cylinder: [null, null, null, null, null, null]
            };

            await updateDoc(roomRef, {
                players: newPlayers,
                roles: { orderer, decider },
                status: 'active',
                gameState: initialGameState
            });
        }
    };

    const lockCylinder = async (roomId: string, sequence: number[]) => {
        if (!user || !room || room.status !== 'active') return;

        // Only the orderer can lock the cylinder
        if (user.uid !== room.roles.orderer) return;

        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
            'gameState.cylinder': sequence,
            'gameState.phase': 'GAMBLE'
        });
    };

    const tradeHeartForSpins = async (roomId: string) => {
        if (!user || !room || room.status !== 'active') return;

        const roomRef = doc(db, 'rooms', roomId);
        const uid = user.uid;

        try {
            await runTransaction(db, async (transaction) => {
                const roomDoc = await transaction.get(roomRef);
                if (!roomDoc.exists()) throw new Error("Room does not exist");

                const data = roomDoc.data() as Room;
                if (!data.gameState) throw new Error("Game state not initialized");

                const currentHearts = data.gameState.hearts[uid] || 0;

                // Rule: Cannot trade if you only have 1 heart left
                if (currentHearts <= 1) {
                    throw new Error("Insufficient hearts to trade");
                }

                const currentSpins = data.gameState.spins[uid] || 0;

                transaction.update(roomRef, {
                    [`gameState.hearts.${uid}`]: currentHearts - 1,
                    [`gameState.spins.${uid}`]: currentSpins + 2
                });
            });
        } catch (err) {
            console.error("Trade failed:", err);
            throw err;
        }
    };

    const processSpin = async (roomId: string, rawPerkResult: string) => {
        if (!user || !room || room.status !== 'active' || !room.gameState) return;

        const roomRef = doc(db, 'rooms', roomId);
        const uid = user.uid;
        const opponentUid = room.roles.orderer === uid ? room.roles.decider : room.roles.orderer;

        // Ensure player has a spin
        const currentSpins = room.gameState.spins[uid] || 0;
        if (currentSpins <= 0) return;

        let finalPerk = rawPerkResult;
        const updates: any = {
            [`gameState.spins.${uid}`]: currentSpins - 1
        };

        const currentHearts = room.gameState.hearts[uid] || 0;
        const opponentPerks = room.gameState.perks[opponentUid] || [];

        // Waste-Proof Logic
        if (finalPerk === 'Extra Life' && currentHearts >= 3) {
            finalPerk = 'Shield';
        }
        if (finalPerk === 'The Thief' && opponentPerks.length === 0) {
            finalPerk = 'Glass';
        }

        // Apply Immediate Effects (Skip, Reverse, Free Spin, Jam) vs Inventory Perks
        if (finalPerk === 'Free Spin') {
            updates[`gameState.spins.${uid}`] = currentSpins; // Revert spin cost
        } else if (finalPerk === 'Extra Life') {
            updates[`gameState.hearts.${uid}`] = Math.min(3, currentHearts + 1);
        } else if (finalPerk === 'The Jam') {
            updates[`gameState.perks.${uid}`] = []; // Clear inventory
        } else if (finalPerk === 'The Thief') {
            // Take opponent's perks, clear theirs
            const myPerks = [...(room.gameState.perks[uid] || [])];
            updates[`gameState.perks.${uid}`] = [...myPerks, ...opponentPerks];
            updates[`gameState.perks.${opponentUid}`] = [];
        } else if (finalPerk === 'Reverse') {
            updates['gameState.current_turn'] = opponentUid;
        } else {
            // Inventory Perks (Shield, Glass, The Force, Skip)
            const myPerks = [...(room.gameState.perks[uid] || [])];
            myPerks.push(finalPerk);
            updates[`gameState.perks.${uid}`] = myPerks;
        }

        await updateDoc(roomRef, updates);
        return finalPerk; // Return final applied perk for the UI "Perk Card"
    };

    const activatePerk = async (roomId: string, perk: string) => {
        if (!user || !room || room.status !== 'active' || !room.gameState) return;

        const roomRef = doc(db, 'rooms', roomId);
        const uid = user.uid;
        const opponentUid = room.roles.orderer === uid ? room.roles.decider : room.roles.orderer;

        const currentPerks = [...(room.gameState.perks[uid] || [])];
        const perkIndex = currentPerks.indexOf(perk);

        // Ensure they actually have the perk
        if (perkIndex === -1) return;

        // Remove from inventory
        currentPerks.splice(perkIndex, 1);
        const updates: any = {
            [`gameState.perks.${uid}`]: currentPerks
        };

        // Apply specific perk effect
        if (perk === 'Shield') {
            updates[`gameState.hasShield.${uid}`] = true;
        } else if (perk === 'The Force') {
            updates['gameState.nextShotForced'] = opponentUid;
        } else if (perk === 'Skip') {
            updates['gameState.current_turn'] = opponentUid;
        }
        // 'Glass' doesn't need a DB update, it just reveals info locally in the UI.

        await updateDoc(roomRef, updates);
    };

    const finalizeGame = async (roomId: string, winnerUid: string, loserUid: string) => {
        try {
            await runTransaction(db, async (transaction) => {
                const roomRef = doc(db, 'rooms', roomId);
                const winnerRef = doc(db, 'users', winnerUid);
                const loserRef = doc(db, 'users', loserUid);

                // Ensure documents exist
                const roomDoc = await transaction.get(roomRef);
                if (!roomDoc.exists()) throw new Error("Room missing");

                // Update Room status
                transaction.update(roomRef, {
                    status: 'finished'
                });

                // Update Winner Stats (using increment for safety, though transaction guarantees atomicity)
                transaction.update(winnerRef, {
                    wins: increment(1),
                    games_played: increment(1)
                });

                // Update Loser Stats
                transaction.update(loserRef, {
                    losses: increment(1),
                    games_played: increment(1)
                });
            });
        } catch (err) {
            console.error("Finalize game failed:", err);
            throw err;
        }
    };

    const fireShell = async (roomId: string, targetId: string) => {
        if (!user || !room || room.status !== 'active' || !room.gameState) return;
        if (room.gameState.phase !== 'GAMBLE') return;
        if (room.gameState.current_turn !== user.uid) return; // Must be your turn

        const roomRef = doc(db, 'rooms', roomId);
        const uid = user.uid;
        const opponentUid = room.roles.orderer === uid ? room.roles.decider : room.roles.orderer;

        // Force check: if The Force is active, you MUST target the specified person
        if (room.gameState.nextShotForced && room.gameState.nextShotForced !== targetId) return;

        const currentIndex = room.gameState.current_index;
        const shellIsLive = room.gameState.cylinder[currentIndex] === 1;

        const updates: any = {};
        let nextTurn = opponentUid; // Default: turn passes
        let damage = 1;

        if (shellIsLive) {
            // Check for Shield
            if (room.gameState.hasShield[targetId]) {
                // Shield intercepts the bullet
                updates[`gameState.hasShield.${targetId}`] = false;
            } else {
                // Target takes damage
                const currentHearts = room.gameState.hearts[targetId];
                const newHearts = Math.max(0, currentHearts - damage);
                updates[`gameState.hearts.${targetId}`] = newHearts;

                // Death Check!
                if (newHearts === 0) {
                    updates['gameState.current_index'] = currentIndex + 1; // Show they fired the last shot
                    await updateDoc(roomRef, updates); // Save the death state

                    const winnerUid = targetId === uid ? opponentUid : uid;
                    const loserUid = targetId;
                    await finalizeGame(roomId, winnerUid, loserUid);

                    return { isLive: shellIsLive, target: targetId };
                }
            }
        } else {
            // Blank
            if (targetId === uid) {
                // COMBO: Shooting yourself with a blank keeps your turn
                nextTurn = uid;
            }
        }

        // Advance index
        const nextIndex = currentIndex + 1;
        updates['gameState.current_index'] = nextIndex;
        // Clear forced shot if it was used
        updates['gameState.nextShotForced'] = null;

        // Check if cylinder is empty
        if (nextIndex >= 6) {
            // Reload phase triggered
            updates['gameState.phase'] = 'LOADING';
            updates['gameState.current_index'] = 0;
            // Swap roles for next round
            updates['roles.orderer'] = opponentUid;
            updates['roles.decider'] = uid;
            updates['gameState.cylinder'] = [null, null, null, null, null, null];
        } else {
            // Normal turn continuation
            updates['gameState.current_turn'] = nextTurn;
        }

        await updateDoc(roomRef, updates);

        // Return result for UI animation handling
        return { isLive: shellIsLive, target: targetId };
    };

    const requestRematch = async (roomId: string) => {
        if (!user || !room || room.status !== 'finished') return;

        const roomRef = doc(db, 'rooms', roomId);

        // Roles swap to keep it fair (Loser goes first logically, or just flip-flop)
        const newOrderer = room.roles.decider;
        const newDecider = room.roles.orderer;

        // Reset to initial game state
        const resetGameState: GameState = {
            phase: 'LOADING',
            hearts: {
                [newOrderer]: 3,
                [newDecider]: 3
            },
            spins: {
                [newOrderer]: 0,
                [newDecider]: 0
            },
            hasShield: {
                [newOrderer]: false,
                [newDecider]: false
            },
            nextShotForced: null,
            perks: {
                [newOrderer]: [],
                [newDecider]: []
            },
            current_turn: newOrderer,
            current_index: 0,
            cylinder: [null, null, null, null, null, null]
        };

        await updateDoc(roomRef, {
            status: 'active',
            roles: {
                orderer: newOrderer,
                decider: newDecider
            },
            gameState: resetGameState
        });
    };

    return { room, loading, error, createRoom, joinRoom, lockCylinder, tradeHeartForSpins, processSpin, activatePerk, fireShell, requestRematch };
};
