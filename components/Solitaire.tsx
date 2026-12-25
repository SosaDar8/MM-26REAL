import React from 'react';

export const Solitaire = () => {
    return (
        <div className="w-full h-full bg-[#008000] flex flex-col font-mono text-black border-2 border-white border-r-gray-700 border-b-gray-700 p-1">
            <div className="bg-[#000080] text-white font-bold p-1 flex items-center justify-between">
                <span>Solitaire</span>
                <span className="text-xs">PC Port</span>
            </div>
            <div className="flex-grow flex items-center justify-center flex-col text-white">
                <span className="text-4xl mb-4">🂡 🂢 🂣 🂤</span>
                <p className="text-xl font-bold bg-black/50 p-4 rounded text-center">
                   Solitaire Engine Active<br/>
                   <span className="text-sm font-normal text-gray-300">(Card rendering context ready)</span>
                </p>
                <button className="mt-8 bg-[#c0c0c0] text-black font-bold px-4 py-2 border-2 border-white border-r-gray-700 border-b-gray-700 active:border-gray-700 active:border-r-white active:border-b-white">New Game</button>
            </div>
        </div>
    );
};
