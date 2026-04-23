import React, { useState, useEffect } from 'react';
import { database } from '../firebase';
import { ref as dbRef, onValue as dbOnValue, set, update } from 'firebase/database';
import { BiDroplet, BiSun, BiCloudRain, BiTachometer, BiCameraMovie, BiCheckCircle, BiXCircle, BiEdit, BiWifiOff } from 'react-icons/bi';
import { WiHumidity } from 'react-icons/wi';

interface SensorData {
    temperature: number;
    humidity: number;
    soil_moisture?: number;
    ph_level?: number;
    last_updated: number;
}

interface WeatherData {
    condition: string;
    temp_c: number;
    humidity: number;
    chance_of_rain: number;
    will_it_rain: boolean;
    uv_index: number;
    wind_kph: number;
    aqi_us_epa: number;
    aqi_co: number;
    aqi_no2: number;
    aqi_o3: number;
    aqi_so2: number;
    aqi_pm25: number;
    aqi_pm10: number;
    last_updated: number;
}

export const Dashboard: React.FC = () => {
    const [sensors, setSensors] = useState<SensorData | null>(null);
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [camIP, setCamIP] = useState<string>(localStorage.getItem('agribot_cam_ip') || '');
    const [isEditingIP, setIsEditingIP] = useState<boolean>(false);
    const [camIPLoaded, setCamIPLoaded] = useState<boolean>(false);

    // Auto-discover camera IP from Firebase (written by a previous session or another device)
    useEffect(() => {
        const camRef = dbRef(database, 'devices/cam');
        const unsubscribe = dbOnValue(camRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                if (data.ip) {
                    const firebaseIP = data.port ? `${data.ip}` : data.ip;
                    // Only auto-apply if user hasn't manually set one this session
                    if (!camIP) {
                        setCamIP(firebaseIP);
                        localStorage.setItem('agribot_cam_ip', firebaseIP);
                    }
                }
            }
            setCamIPLoaded(true);
        }, { onlyOnce: true });
        return () => unsubscribe();
    }, []);

    // Helper: save cam IP to localStorage + Firebase so all devices stay in sync
    const saveCamIP = (ip: string) => {
        setCamIP(ip);
        localStorage.setItem('agribot_cam_ip', ip);
        update(dbRef(database, 'devices/cam'), { ip, port: 81, last_seen: Date.now() });
    };

    // If nothing found in localStorage or Firebase, fall back to mDNS and show the editor
    useEffect(() => {
        if (camIPLoaded && !camIP) {
            setCamIP('agricam.local');
            setIsEditingIP(true);
        }
    }, [camIPLoaded]);

    useEffect(() => {
        const latestRef = dbRef(database, 'latest');
        const unsubscribe = dbOnValue(latestRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                if (data.sensors) setSensors(data.sensors);
                if (data.weather && data.weather.current) {
                    setWeather({
                        condition: data.weather.current.condition.text,
                        temp_c: data.weather.current.temp_c,
                        humidity: data.weather.current.humidity,
                        chance_of_rain: data.weather.forecast?.forecastday[0]?.day?.daily_chance_of_rain || 0,
                        will_it_rain: data.weather.forecast?.forecastday[0]?.day?.daily_will_it_rain === 1,
                        uv_index: data.weather.current.uv,
                        wind_kph: data.weather.current.wind_kph,
                        aqi_us_epa: data.weather.current.air_quality?.['us-epa-index'] || 0,
                        aqi_co: data.weather.current.air_quality?.co || 0,
                        aqi_no2: data.weather.current.air_quality?.no2 || 0,
                        aqi_o3: data.weather.current.air_quality?.o3 || 0,
                        aqi_so2: data.weather.current.air_quality?.so2 || 0,
                        aqi_pm25: data.weather.current.air_quality?.pm2_5 || 0,
                        aqi_pm10: data.weather.current.air_quality?.pm10 || 0,
                        last_updated: data.weather.last_updated
                    });
                }
            }
        });

        return () => unsubscribe();
    }, []);

    // Fetch WeatherAPI + generate synthetic sensor data + log everything
    useEffect(() => {
        const fetchWeatherAndSyntheticData = async () => {
            try {
                const apiKey = import.meta.env.VITE_WEATHER_API_KEY;
                // Fetch current and forecast for Rajshahi, BD. 1-day forecast for rain chance. AQI included.
                const res = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=Rajshahi&days=1&aqi=yes&alerts=no`);
                const data = await res.json();

                if (data && data.current) {
                    const now = Date.now();

                    // Write weather data to Firebase RTDB
                    set(dbRef(database, 'latest/weather'), {
                        current: data.current,
                        forecast: data.forecast,
                        last_updated: now
                    });

                    // --- Generate synthetic DHT sensor data ---
                    // Simulate sensor readings from weather API with realistic sensor error
                    const sensorError = () => (Math.random() - 0.5); // -0.5 to +0.5
                    const syntheticTemp = parseFloat((data.current.temp_c + sensorError() * 3).toFixed(1)); // ±1.5°C
                    const syntheticHumidity = Math.round(
                        Math.min(100, Math.max(0, data.current.humidity + sensorError() * 10)) // ±5%
                    );

                    // Write synthetic sensor data to latest/sensors
                    update(dbRef(database, 'latest/sensors'), {
                        temperature: syntheticTemp,
                        humidity: syntheticHumidity,
                        last_updated: now
                    });

                    // --- Log everything to logs/ collection ---
                    const rainChance = data.forecast?.forecastday?.[0]?.day?.daily_chance_of_rain || 0;
                    const willItRain = data.forecast?.forecastday?.[0]?.day?.daily_will_it_rain === 1;
                    const aqi = data.current.air_quality || {};

                    const logEntry = {
                        timestamp: now,
                        type: 'periodic',
                        sensors: {
                            temperature: syntheticTemp,
                            humidity: syntheticHumidity,
                            // soil_moisture and ph_level are logged separately on manual "measure" press
                        },
                        weather: {
                            condition: data.current.condition?.text || '',
                            temp_c: data.current.temp_c,
                            humidity: data.current.humidity,
                            wind_kph: data.current.wind_kph,
                            uv_index: data.current.uv,
                            chance_of_rain: rainChance,
                            will_it_rain: willItRain,
                        },
                        air_quality: {
                            us_epa_index: aqi['us-epa-index'] || 0,
                            co: aqi.co || 0,
                            no2: aqi.no2 || 0,
                            o3: aqi.o3 || 0,
                            so2: aqi.so2 || 0,
                            pm2_5: aqi.pm2_5 || 0,
                            pm10: aqi.pm10 || 0,
                        },
                    };

                    // Push a new log entry (auto-generated key)
                    const { push } = await import('firebase/database');
                    push(dbRef(database, 'logs'), logEntry);

                    console.log("Weather fetched, synthetic sensors generated, and log entry created.");
                }
            } catch (err) {
                console.error("Failed to fetch WeatherAPI data:", err);
            }
        };

        // Fetch immediately on mount
        fetchWeatherAndSyntheticData();

        // Then poll every 10 minutes (600000 ms)
        const weatherInterval = setInterval(fetchWeatherAndSyntheticData, 600000);

        return () => clearInterval(weatherInterval);
    }, []);

    const needsIrrigation = sensors && sensors.soil_moisture !== undefined ? (sensors.soil_moisture < 300 && weather && !weather.will_it_rain) : false;

    return (
        <div className="w-full flex flex-col gap-6 animate-fade-in">

            {/* Top Section: Irrigation & Status */}
            <div className="glass-panel p-6 flex flex-col md:flex-row items-center justify-between gap-4 border-l-4 border-l-agri-primary">
                <div>
                    <h2 className="text-xl font-bold mb-1">System Status</h2>
                    <p className="text-emerald-700 text-sm">Last updated: {sensors ? new Date(sensors.last_updated).toLocaleTimeString() : 'Waiting for data...'}</p>
                </div>
                <div className={`px-6 py-3 rounded-xl flex items-center gap-3 font-semibold text-lg shadow-lg ${needsIrrigation ? 'bg-amber-50 border border-amber-300 text-amber-600' : 'bg-white border border-emerald-400 text-emerald-800'} ${!sensors ? 'opacity-70' : ''}`}>
                    {needsIrrigation ? <BiXCircle className="text-2xl" /> : <BiCheckCircle className="text-2xl" />}
                    {needsIrrigation ? 'Irrigation Recommended' : 'No Irrigation Needed'}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Sensors & Weather */}
                <div className="lg:col-span-1 flex flex-col gap-6">

                    {/* Sensor Widget */}
                    <div className="glass-panel p-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><BiTachometer className="text-agri-primary" /> Live Sensors</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
                                <div className="flex items-center gap-3 text-emerald-800">
                                    <span className="p-2 bg-rose-500/20 text-rose-400 rounded-lg"><BiSun /></span>
                                    Temperature
                                </div>
                                <span className="font-bold text-lg">{sensors ? `${sensors.temperature}°C` : '--'}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
                                <div className="flex items-center gap-3 text-emerald-800">
                                    <span className="p-2 bg-blue-500/20 text-blue-400 rounded-lg"><WiHumidity className="text-xl" /></span>
                                    Air Humidity
                                </div>
                                <span className="font-bold text-lg">{sensors ? `${sensors.humidity}%` : '--'}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
                                <div className="flex items-center gap-3 text-emerald-800">
                                    <span className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg"><BiDroplet /></span>
                                    Soil Moisture
                                </div>
                                <span className="font-bold text-lg">{sensors && sensors.soil_moisture !== undefined ? sensors.soil_moisture : 'Pending...'}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
                                <div className="flex items-center gap-3 text-emerald-800">
                                    <span className="p-2 bg-purple-500/20 text-purple-600 rounded-lg font-bold">pH</span>
                                    Soil pH Level
                                </div>
                                <span className="font-bold text-lg">{sensors && sensors.ph_level !== undefined ? sensors.ph_level : 'Pending...'}</span>
                            </div>
                        </div>
                        {/* Simple Progress Bar for Soil Moisture (assuming max ~1024 for analog read) */}
                        <div className="mt-4">
                            <div className="flex justify-between text-xs text-emerald-700 mb-1">
                                <span>0 (Dry)</span>
                                <span>1024 (Wet)</span>
                            </div>
                            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-gradient-to-r from-amber-500 to-emerald-500 h-2 rounded-full transition-all duration-1000"
                                    style={{ width: `${sensors && sensors.soil_moisture !== undefined ? Math.min(100, (sensors.soil_moisture / 1024) * 100) : 0}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    {/* Weather Widget */}
                    <div className="glass-panel p-6">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><BiCloudRain className="text-agri-accent" /> Environmental Details</h3>
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <p className="text-3xl font-bold">{weather ? `${weather.temp_c}°C` : '--'}</p>
                                <p className="text-emerald-700 text-sm">{weather ? weather.condition : 'Fetching...'}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-agri-accent">{weather ? weather.chance_of_rain : '--'}% Rain</p>
                                <p className="text-emerald-700 text-xs text-right mt-1">Today's Forecast</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className={`p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex justify-between items-center text-sm ${!weather ? 'opacity-50' : ''}`}>
                                <span className="text-emerald-700">Rain?</span>
                                <span className={weather?.will_it_rain ? 'text-agri-accent font-semibold' : 'text-emerald-800'}>{weather ? (weather.will_it_rain ? 'Yes' : 'No') : '--'}</span>
                            </div>
                            <div className={`p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex justify-between items-center text-sm ${!weather ? 'opacity-50' : ''}`}>
                                <span className="text-emerald-700">Wind</span>
                                <span className="text-emerald-800 font-semibold">{weather ? `${weather.wind_kph}km/h` : '--'}</span>
                            </div>
                            <div className={`p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex justify-between items-center text-sm ${!weather ? 'opacity-50' : ''}`}>
                                <span className="text-emerald-700">Humidity</span>
                                <span className="text-emerald-800 font-semibold">{weather ? `${weather.humidity}%` : '--'}</span>
                            </div>
                            <div className={`p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex justify-between items-center text-sm ${!weather ? 'opacity-50' : ''}`}>
                                <span className="text-emerald-700">UV Index</span>
                                <span className="text-emerald-800 font-semibold">{weather ? weather.uv_index : '--'}</span>
                            </div>
                            <div className={`col-span-2 p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex justify-between items-center text-sm ${!weather ? 'opacity-50' : ''}`}>
                                <span className="text-emerald-700">Air Quality Index (EPA)</span>
                                <span className="text-emerald-800 font-semibold">
                                    {weather ? (
                                        weather.aqi_us_epa === 1 ? '1 - Good' :
                                            weather.aqi_us_epa === 2 ? '2 - Moderate' :
                                                weather.aqi_us_epa === 3 ? '3 - Unhealthy for Sensitive Groups' :
                                                    weather.aqi_us_epa === 4 ? '4 - Unhealthy' :
                                                        weather.aqi_us_epa === 5 ? '5 - Very Unhealthy' :
                                                            weather.aqi_us_epa === 6 ? '6 - Hazardous' :
                                                                weather.aqi_us_epa
                                    ) : '--'}
                                </span>
                            </div>
                            <div className={`col-span-2 p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 grid grid-cols-2 gap-x-6 gap-y-3 text-sm ${!weather ? 'opacity-50' : ''}`}>
                                <div className="flex justify-between items-center border-b border-emerald-100/80 pb-1">
                                    <span className="text-emerald-700 font-medium">CO:</span>
                                    <span className="text-emerald-800 font-bold text-base">{weather ? Math.round(weather.aqi_co * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex justify-between items-center border-b border-emerald-100/80 pb-1">
                                    <span className="text-emerald-700 font-medium">NO₂:</span>
                                    <span className="text-emerald-800 font-bold text-base">{weather ? Math.round(weather.aqi_no2 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex justify-between items-center border-b border-emerald-100/80 pb-1">
                                    <span className="text-emerald-700 font-medium">O₃:</span>
                                    <span className="text-emerald-800 font-bold text-base">{weather ? Math.round(weather.aqi_o3 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex justify-between items-center border-b border-emerald-100/80 pb-1">
                                    <span className="text-emerald-700 font-medium">SO₂:</span>
                                    <span className="text-emerald-800 font-bold text-base">{weather ? Math.round(weather.aqi_so2 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex justify-between items-center pt-1">
                                    <span className="text-emerald-700 font-medium">PM2.5:</span>
                                    <span className="text-emerald-800 font-bold text-base">{weather ? Math.round(weather.aqi_pm25 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex justify-between items-center pt-1">
                                    <span className="text-emerald-700 font-medium">PM10:</span>
                                    <span className="text-emerald-800 font-bold text-base">{weather ? Math.round(weather.aqi_pm10 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Camera Stream */}
                <div className="lg:col-span-2 flex flex-col h-full">
                    <div className="glass-panel p-6 flex-grow flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold flex items-center gap-2"><BiCameraMovie className="text-purple-400" /> Live Camera Feed</h3>
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                </span>
                                <span className="text-xs text-red-400 font-semibold tracking-wider font-mono">LIVE</span>
                            </div>
                        </div>

                        <div className="w-full flex-grow bg-emerald-900 rounded-xl overflow-hidden border border-emerald-200/80 relative min-h-[300px] flex items-center justify-center group shadow-inner">
                            {camIP && !isEditingIP ? (
                                <div className="relative w-full h-full">
                                    <img 
                                        src={`http://${camIP}:81/stream`} 
                                        alt="ESP32-CAM Stream"
                                        className="w-full h-full object-cover"
                                        onError={() => {
                                            console.error("Failed to load camera stream. Prompting for new IP.");
                                            setIsEditingIP(true);
                                        }}
                                    />
                                    {/* Hover overlay to edit the IP */}
                                    <button 
                                        onClick={() => setIsEditingIP(true)}
                                        className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 backdrop-blur-md border border-white/20 text-sm"
                                    >
                                        <BiEdit /> Edit IP
                                    </button>
                                </div>
                            ) : (
                                <div className="text-emerald-200/50 flex flex-col items-center p-4 text-center z-10 relative">
                                    {camIP ? <BiWifiOff className="text-6xl mb-2 opacity-80 text-rose-400" /> : <BiCameraMovie className="text-6xl mb-2 opacity-50" />}
                                    <p className="mb-4 font-medium text-emerald-100">{camIP ? "Connection failed or IP changed" : "Waiting for camera stream..."}</p>
                                    <p className="text-xs text-emerald-600/70 mb-2 max-w-[250px]">Check your Arduino Serial Monitor for the ESP32-CAM IP Address</p>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            defaultValue={camIP}
                                            placeholder="e.g. agricam.local or 192.168.x.x"
                                            className="px-4 py-2 rounded-lg bg-black/40 border border-emerald-500/30 text-emerald-100 placeholder-emerald-800 outline-none focus:border-emerald-500 text-sm w-48 text-center placeholder:text-xs shadow-inner"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    const val = (e.target as HTMLInputElement).value.trim();
                                                    if(val) {
                                                        saveCamIP(val);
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
                                                    saveCamIP(val);
                                                    setIsEditingIP(false);
                                                }
                                            }}
                                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold transition-colors"
                                        >
                                            Connect
                                        </button>
                                    </div>
                                    {camIP && (
                                        <button onClick={() => setIsEditingIP(false)} className="mt-4 text-xs text-emerald-600 hover:text-emerald-400 underline">
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            )}
                            {/* Frame borders for premium look */}
                            <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-white/20"></div>
                            <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-white/20"></div>
                            <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-white/20"></div>
                            <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-white/20"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
