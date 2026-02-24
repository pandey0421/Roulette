import React, { useState } from 'react';

const PERKS = [
    { name: 'Shield', color: '#1E90FF', chance: 15 },    // Dodger Blue
    { name: 'Glass', color: '#E0FFFF', chance: 15 },     // Light Cyan
    { name: 'Extra Life', color: '#FFD700', chance: 10 },// Gold
    { name: 'The Thief', color: '#8A2BE2', chance: 10 }, // Blue Violet
    { name: 'The Force', color: '#FF4500', chance: 10 }, // Orange Red
    { name: 'Skip', color: '#A9A9A9', chance: 15 },      // Dark Gray
    { name: 'The Jam', color: '#8B0000', chance: 5 },    // Dark Red
    { name: 'Reverse', color: '#FF1493', chance: 5 },    // Deep Pink
    { name: 'Free Spin', color: '#00FA9A', chance: 15 }  // Medium Spring Green
];

interface WheelOfFateProps {
    onSpinComplete: (result: string) => void;
    disabled?: boolean;
}

export const WheelOfFate: React.FC<WheelOfFateProps> = ({ onSpinComplete, disabled }) => {
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [resultPerk, setResultPerk] = useState<{ name: string, color: string } | null>(null);

    // Audio context (mocked for now, but ready for actual sound)
    const playTick = () => {
        // In a real app, you'd play a short, sharp tick sound here
        // const audio = new Audio('/sounds/tick.mp3');
        // audio.play().catch(() => {});
    };

    const spin = () => {
        if (isSpinning || disabled) return;
        setIsSpinning(true);
        setResultPerk(null);

        // Calculate weighted random perk
        const totalWeight = PERKS.reduce((acc, p) => acc + p.chance, 0);
        let randomNum = Math.random() * totalWeight;
        let selectedPerk = PERKS[0]; // Fallback

        for (const perk of PERKS) {
            if (randomNum < perk.chance) {
                selectedPerk = perk;
                break;
            }
            randomNum -= perk.chance;
        }

        const selectedIndex = PERKS.findIndex(p => p.name === selectedPerk.name);

        // Calculate rotation needed to land on the selected perk
        // 360 / 9 perks = 40 degrees per slice
        const sliceAngle = 360 / PERKS.length;
        const targetRotation = 360 - (selectedIndex * sliceAngle) - (sliceAngle / 2);

        // Add multiple full rotations (e.g., 5-8) for suspense
        const extraRotations = (Math.floor(Math.random() * 4) + 5) * 360;
        const newRotation = rotation + extraRotations + targetRotation - (rotation % 360);

        setRotation(newRotation);

        // Simulate ticking sounds (visualized in console for now)
        let ticks = 0;
        const tickInterval = setInterval(() => {
            playTick();
            ticks++;
            if (ticks > 20) clearInterval(tickInterval);
        }, 150);

        // The CSS transition is set to 4 seconds
        setTimeout(() => {
            clearInterval(tickInterval);
            setIsSpinning(false);
            setResultPerk(selectedPerk);
            onSpinComplete(selectedPerk.name);
        }, 4000);
    };

    return (
        <div className="flex flex-col items-center justify-center my-8">
            <div className="relative w-64 h-64 mb-8">
                {/* Pointer overlay */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[20px] border-transparent border-t-white z-20 drop-shadow-[0_0_5px_rgba(255,255,255,0.8)]"></div>

                {/* The Wheel itself */}
                <div
                    className="w-full h-full rounded-full border-4 border-[#39ff14] overflow-hidden relative shadow-[0_0_15px_rgba(57,255,20,0.5)]"
                    style={{
                        transform: `rotate(${rotation}deg)`,
                        transition: isSpinning ? 'transform 4s cubic-bezier(0.1, 0, 0, 1)' : 'none'
                    }}
                >
                    {PERKS.map((perk, index) => {
                        const angle = index * (360 / PERKS.length);
                        return (
                            <div
                                key={perk.name}
                                className="absolute w-full h-full flex justify-center items-start origin-center"
                                style={{ transform: `rotate(${angle}deg)` }}
                            >
                                {/* Slice styling */}
                                <div
                                    className="w-16 h-1/2 origin-bottom pb-4 text-center leading-none uppercase tracking-tighter text-[10px] sm:text-xs font-bold pt-2 border-r border-[#111]"
                                    style={{
                                        backgroundColor: perk.color,
                                        clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                                        color: '#000' // High contrast text
                                    }}
                                >
                                    <span style={{
                                        writingMode: 'vertical-rl',
                                        textOrientation: 'mixed',
                                        marginTop: '10px'
                                    }}>
                                        {perk.name}
                                    </span>
                                </div>
                            </div>
                        );
                    })}

                    {/* Inner mechanical hub */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-black rounded-full border-2 border-gray-600 z-10 flex items-center justify-center">
                        <div className="w-4 h-4 bg-gray-400 rounded-full"></div>
                    </div>
                </div>
            </div>

            {/* Spin action button */}
            <button
                onClick={spin}
                disabled={isSpinning || disabled}
                className={`uppercase tracking-widest font-bold px-8 py-3 w-64 border-2 transition-all duration-300
                    ${isSpinning || disabled
                        ? 'border-gray-700 text-gray-500 cursor-not-allowed opacity-50'
                        : 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black shadow-[0_0_10px_rgba(57,255,20,0.3)] hover:shadow-[0_0_20px_rgba(57,255,20,0.6)]'
                    }`}
            >
                {isSpinning ? 'CALCULATING FATE...' : disabled ? 'INSUFFICIENT FUNDS' : 'INITIATE SPIN'}
            </button>

            {/* Ritual Result Flashing Card */}
            {resultPerk && !isSpinning && (
                <div
                    className="mt-6 border p-4 text-center animate-pulse shadow-xl w-64"
                    style={{ borderColor: resultPerk.color, color: resultPerk.color, backgroundColor: 'rgba(0,0,0,0.8)' }}
                >
                    <p className="text-xs uppercase tracking-widest opacity-80 mb-1">PAYLOAD DELIVERED</p>
                    <h3 className="text-xl font-bold uppercase tracking-widest">{resultPerk.name}</h3>
                </div>
            )}
        </div>
    );
};
