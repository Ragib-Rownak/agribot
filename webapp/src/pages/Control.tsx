import React, { useState, useEffect, useRef } from 'react';
import { BiJoystick, BiUpArrow, BiDownArrow, BiLeftArrow, BiRightArrow, BiStopCircle, BiTargetLock, BiPowerOff, BiEdit, BiDroplet, BiSlider } from 'react-icons/bi';
import { database } from '../firebase';
import { ref as dbRef, set } from 'firebase/database';

export const Control: React.FC = () => {
    const [status, setStatus] = useState<string>('Disconnected');
    const [espIP, setEspIP] = useState<string>(() => localStorage.getItem('agribot_main_ip') || 'agribot.local');
    const [isEditingIP, setIsEditingIP] = useState<boolean>(!localStorage.getItem('agribot_main_ip'));
    const [servoAngle, setServoAngle] = useState<number>(90);
    const wsRef = useRef<WebSocket | null>(null);
    const lastServoCmd = useRef<number>(0);

    useEffect(() => {
        if (!espIP) return;

        setStatus('Connecting...');
        const ws = new WebSocket(`ws://${espIP}:81/`);
        
        ws.onopen = () => {
            setStatus('Connected');
            wsRef.current = ws;
        };
        
        ws.onclose = () => {
            setStatus('Disconnected');
            wsRef.current = null;
        };
        
        ws.onerror = (err) => {
            console.error('WebSocket Error:', err);
            setStatus('Error');
        };

        return () => {
            ws.close();
            wsRef.current = null;
        };
    }, [espIP]);

    const sendCommand = (cmd: string) => {
        if (wsRef.current && status === 'Connected') {
            wsRef.current.send(cmd);
            console.log(`Sent: ${cmd}`);
        } else {
            console.log(`Simulated (Offline): ${cmd}`);
        }
    };

    return (
        <div className="w-full flex flex-col gap-6 animate-fade-in flex-grow items-center">

            <div className="glass-panel p-6 w-full max-w-2xl text-center">
                <h2 className="text-2xl font-bold flex items-center justify-center gap-3 mb-2">
                    <BiJoystick className="text-agri-accent text-3xl" /> Manual Override
                </h2>
                <p className="text-emerald-700 text-sm">Direct low-latency control of the Agribot motors.</p>

                <div className="mt-4 flex flex-col sm:flex-row justify-center items-center gap-4 relative">
                    {espIP && !isEditingIP ? (
                        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-emerald-300 shadow-inner">
                            <span className="text-emerald-900 font-mono text-sm">{espIP}</span>
                            <button 
                                onClick={() => setIsEditingIP(true)}
                                className="text-emerald-600 hover:text-emerald-800 p-1"
                                title="Edit IP"
                            >
                                <BiEdit className="text-lg" />
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <input 
                                type="text" 
                                defaultValue={espIP}
                                placeholder="e.g. agribot.local or 192.168.x.x"
                                className="px-4 py-2 rounded-lg bg-white border border-emerald-300 text-emerald-900 placeholder-emerald-600/50 outline-none focus:border-emerald-500 text-sm w-64 text-center shadow-inner"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        const val = (e.target as HTMLInputElement).value.trim();
                                        if(val) {
                                            setEspIP(val);
                                            localStorage.setItem('agribot_main_ip', val);
                                            setIsEditingIP(false);
                                        }
                                    }
                                }}
                            />
                            <button 
                                onClick={(e) => {
                                    const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                    const val = input.value.trim();
                                    if(val) {
                                        setEspIP(val);
                                        localStorage.setItem('agribot_main_ip', val);
                                        setIsEditingIP(false);
                                    }
                                }}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold transition-colors shadow-lg"
                            >
                                Connect
                            </button>
                        </div>
                    )}
                </div>

                <div className="mt-6 p-4 bg-emerald-50/80 rounded-xl border border-emerald-200/80 inline-flex items-center gap-3">
                    <span className="text-emerald-800 font-medium">Link Status:</span>
                    <span className={`px-3 py-1 rounded-md text-xs font-bold uppercase ${status === 'Connected' ? 'bg-emerald-500/20 text-emerald-600' : status === 'Connecting...' ? 'bg-amber-500/20 text-amber-600' : 'bg-red-500/20 text-red-600'}`}>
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
                
                <div className="w-full mt-6 bg-white p-6 rounded-xl border border-emerald-200 shadow-sm flex flex-col gap-4">
                    <label className="text-emerald-800 font-bold flex items-center gap-2">
                        <BiSlider className="text-xl" /> Camera Pan Angle
                    </label>
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-mono text-emerald-600 font-bold">L</span>
                        <input 
                            type="range" 
                            min="0" max="180" 
                            value={servoAngle}
                            onChange={(e) => {
                                const val = parseInt(e.target.value);
                                setServoAngle(val);
                                const now = Date.now();
                                // Throttle WebSocket sends strictly to 10Hz (every 100ms) to ensure ESP32 WiFi doesn't back up
                                if (now - lastServoCmd.current > 100) {
                                    sendCommand(`servo:${val}`);
                                    lastServoCmd.current = now;
                                }
                            }}
                            onMouseUp={(e) => sendCommand(`servo:${(e.target as HTMLInputElement).value}`)}
                            onTouchEnd={(e) => sendCommand(`servo:${(e.target as HTMLInputElement).value}`)}
                            className="flex-grow h-2 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                        />
                        <span className="text-xs font-mono text-emerald-600 font-bold">R</span>
                        <button 
                            onClick={() => {
                                setServoAngle(90);
                                sendCommand('servo:90');
                            }}
                            className="ml-2 px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-bold transition-colors shadow-sm active:scale-95"
                        >
                            Center
                        </button>
                    </div>
                </div>
                
                {/* Accessory Controls */}
                <div className="flex flex-wrap gap-4 mt-8 w-full justify-center border-t border-emerald-100/50 pt-8">
                    
                    {/* Probe Controls */}
                    <div className="flex flex-col gap-2">
                        <button
                            onMouseDown={() => sendCommand('probe_up')}
                            onMouseUp={() => sendCommand('probe_stop')}
                            onTouchStart={() => sendCommand('probe_up')}
                            onTouchEnd={() => sendCommand('probe_stop')}
                            className="px-6 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 border border-slate-300 shadow-sm"
                        >
                            <BiUpArrow className="text-lg" /> Probe Up
                        </button>
                        <button
                            onMouseDown={() => sendCommand('probe_down')}
                            onMouseUp={() => sendCommand('probe_stop')}
                            onTouchStart={() => sendCommand('probe_down')}
                            onTouchEnd={() => sendCommand('probe_stop')}
                            className="px-6 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 border border-slate-300 shadow-sm"
                        >
                            <BiDownArrow className="text-lg" /> Probe Down
                        </button>
                    </div>
                    
                    <button
                        onClick={() => sendCommand('pin_toggle')}
                        className="px-6 py-3 bg-white hover:bg-emerald-500 border border-emerald-200/80 text-emerald-900 hover:text-white rounded-xl shadow-lg flex items-center gap-2 font-bold transition-all duration-150 active:scale-95"
                    >
                        <BiPowerOff className="text-2xl" /> Toggle Switch 1
                    </button>

                    <button
                        onClick={() => sendCommand('pin_toggle_2')}
                        className="px-6 py-3 bg-white hover:bg-emerald-500 border border-emerald-200/80 text-emerald-900 hover:text-white rounded-xl shadow-lg flex items-center gap-2 font-bold transition-all duration-150 active:scale-95"
                    >
                        <BiPowerOff className="text-2xl" /> Toggle Switch 2
                    </button>

                    <button
                        onClick={() => {
                            sendCommand('measure');
                            // Emulate pH sensor reading in frontend "backend" (optimal soil pH 6.0 - 7.5)
                            const randomPh = (Math.random() * (7.5 - 6.0) + 6.0).toFixed(1);
                            set(dbRef(database, 'latest/sensors/ph_level'), parseFloat(randomPh));
                            set(dbRef(database, 'latest/sensors/last_updated'), Date.now());
                        }}
                        className="px-6 py-3 bg-amber-400 hover:bg-amber-300 border border-amber-300 text-amber-950 font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all duration-150 active:scale-95"
                    >
                        <BiDroplet className="text-2xl text-amber-700" /> Measure Soil & pH
                    </button>
                </div>

            </div>
        </div>
    );
};
