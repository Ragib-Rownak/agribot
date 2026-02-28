import React, { useState, useEffect } from 'react';
import { BiHistory, BiServer } from 'react-icons/bi';
import { ref as dbRef, onValue as dbOnValue, query, orderByChild, limitToLast } from 'firebase/database';
import { database } from '../firebase';

interface LogEntry {
    id: string;
    timestamp: number;
    type: string;
    temperature: number;
    humidity: number;
    soil_moisture: number;
}

export const Logs: React.FC = () => {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Fetch the last 100 logs from Firebase, ordered by time
        const logsQuery = query(dbRef(database, 'logs'), orderByChild('timestamp'), limitToLast(100));

        const unsubscribe = dbOnValue(logsQuery, (snapshot) => {
            if (snapshot.exists()) {
                const fetchedLogs: LogEntry[] = [];
                snapshot.forEach((childSnapshot) => {
                    const data = childSnapshot.val();
                    fetchedLogs.push({
                        id: childSnapshot.key as string,
                        timestamp: data.timestamp,
                        type: data.type || 'periodic',
                        temperature: data.sensors?.temperature || 0,
                        humidity: data.sensors?.humidity || 0,
                        soil_moisture: data.sensors?.soil_moisture || 0
                    });
                });
                // Reverse so newest is at the top
                setLogs(fetchedLogs.reverse());
            } else {
                setLogs([]);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    return (
        <div className="w-full flex flex-col gap-6 animate-fade-in flex-grow">

            <div className="glass-panel p-6 border-b border-b-agri-primary/30 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2"><BiHistory className="text-agri-primary" /> Historical Data</h2>
                    <p className="text-emerald-700 text-sm mt-1">Sensor readings spanning across time.</p>
                </div>
                <div className="p-3 bg-emerald-50/80 rounded-xl border border-slate-700 flex items-center gap-3">
                    <BiServer className="text-emerald-700 text-xl" />
                    <span className="text-sm font-semibold">{logs.length} Entries</span>
                </div>
            </div>

            <div className="glass-panel p-1 flex-grow overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-emerald-800">
                        <thead className="text-xs text-emerald-700 uppercase bg-emerald-100/80 sticky top-0 border-b border-emerald-200/80">
                            <tr>
                                <th scope="col" className="px-6 py-4 font-semibold">Date & Time</th>
                                <th scope="col" className="px-6 py-4 font-semibold">Type</th>
                                <th scope="col" className="px-6 py-4 font-semibold text-center">Temp (°C)</th>
                                <th scope="col" className="px-6 py-4 font-semibold text-center">Humidity (%)</th>
                                <th scope="col" className="px-6 py-4 font-semibold text-center">Soil Moisture</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-emerald-200/80">
                            {logs.map((log) => (
                                <tr key={log.id} className="hover:bg-emerald-50/80 transition-colors">
                                    <td className="px-6 py-4 font-mono white-space-nowrap">
                                        {new Date(log.timestamp).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-md text-xs font-semibold ${log.type === 'manual' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                            {log.type.toUpperCase()}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium">
                                        {log.temperature.toFixed(1)}
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium opacity-80">
                                        {log.humidity}
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium">
                                        <span className={log.soil_moisture < 300 ? 'text-amber-400' : 'text-emerald-400'}>
                                            {log.soil_moisture}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {loading ? (
                        <div className="text-center py-12 text-emerald-700">Loading historical data...</div>
                    ) : logs.length === 0 ? (
                        <div className="text-center py-12 text-emerald-600">No historical data found.</div>
                    ) : null}
                </div>
            </div>
        </div>
    );
};
