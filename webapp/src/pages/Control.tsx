import React, { useState } from 'react';
import { BiJoystick, BiUpArrow, BiDownArrow, BiLeftArrow, BiRightArrow, BiStopCircle } from 'react-icons/bi';

export const Control: React.FC = () => {
    const [status, setStatus] = useState<string>('Disconnected');

    const sendCommand = (cmd: string) => {
        // This is a placeholder for the WebSocket connection to the ESP32 server
        console.log(`Sending command: ${cmd}`);
    };

    return (
        <div className="w-full flex flex-col gap-6 animate-fade-in flex-grow items-center">

            <div className="glass-panel p-6 w-full max-w-2xl text-center">
                <h2 className="text-2xl font-bold flex items-center justify-center gap-3 mb-2">
                    <BiJoystick className="text-agri-accent text-3xl" /> Manual Override
                </h2>
                <p className="text-emerald-700 text-sm">Direct low-latency control of the Agribot motors.</p>

                <div className="mt-6 p-4 bg-emerald-50/80 rounded-xl border border-emerald-200/80 inline-flex items-center gap-3">
                    <span className="text-emerald-800 font-medium">Link Status:</span>
                    <span className={`px-3 py-1 rounded-md text-xs font-bold uppercase ${status === 'Connected' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {status}
                    </span>
                </div>
            </div>

            <div className="glass-panel p-10 flex flex-col items-center justify-center gap-6 select-none max-w-2xl w-full">
                <div className="grid grid-cols-3 gap-4">

                    <div className="col-start-2">
                        <button
                            onMouseDown={() => sendCommand('forward')}
                            onMouseUp={() => sendCommand('stop')}
                            onTouchStart={() => sendCommand('forward')}
                            onTouchEnd={() => sendCommand('stop')}
                            className="w-20 h-20 bg-white hover:bg-agri-accent border border-emerald-200/80 text-emerald-900 hover:text-white rounded-2xl shadow-xl flex items-center justify-center transition-all duration-150 active:scale-90 active:bg-blue-400"
                        >
                            <BiUpArrow className="text-3xl" />
                        </button>
                    </div>

                    <div className="col-start-1 row-start-2">
                        <button
                            onMouseDown={() => sendCommand('left')}
                            onMouseUp={() => sendCommand('stop')}
                            onTouchStart={() => sendCommand('left')}
                            onTouchEnd={() => sendCommand('stop')}
                            className="w-20 h-20 bg-white hover:bg-agri-accent border border-emerald-200/80 text-emerald-900 hover:text-white rounded-2xl shadow-xl flex items-center justify-center transition-all duration-150 active:scale-90 active:bg-blue-400"
                        >
                            <BiLeftArrow className="text-3xl" />
                        </button>
                    </div>

                    <div className="col-start-2 row-start-2">
                        <button
                            onClick={() => sendCommand('stop')}
                            className="w-20 h-20 bg-rose-500/80 hover:bg-rose-500 text-white rounded-2xl shadow-xl flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                            <BiStopCircle className="text-4xl" />
                        </button>
                    </div>

                    <div className="col-start-3 row-start-2">
                        <button
                            onMouseDown={() => sendCommand('right')}
                            onMouseUp={() => sendCommand('stop')}
                            onTouchStart={() => sendCommand('right')}
                            onTouchEnd={() => sendCommand('stop')}
                            className="w-20 h-20 bg-white hover:bg-agri-accent border border-emerald-200/80 text-emerald-900 hover:text-white rounded-2xl shadow-xl flex items-center justify-center transition-all duration-150 active:scale-90 active:bg-blue-400"
                        >
                            <BiRightArrow className="text-3xl" />
                        </button>
                    </div>

                    <div className="col-start-2 row-start-3">
                        <button
                            onMouseDown={() => sendCommand('backward')}
                            onMouseUp={() => sendCommand('stop')}
                            onTouchStart={() => sendCommand('backward')}
                            onTouchEnd={() => sendCommand('stop')}
                            className="w-20 h-20 bg-white hover:bg-agri-accent border border-emerald-200/80 text-emerald-900 hover:text-white rounded-2xl shadow-xl flex items-center justify-center transition-all duration-150 active:scale-90 active:bg-blue-400"
                        >
                            <BiDownArrow className="text-3xl" />
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};
