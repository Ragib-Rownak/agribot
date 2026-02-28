import React, { useState, useEffect } from 'react';
import { database } from '../firebase';
import { ref as dbRef, onValue as dbOnValue, set } from 'firebase/database';
import { BiDroplet, BiSun, BiCloudRain, BiTachometer, BiCameraMovie, BiCheckCircle, BiXCircle } from 'react-icons/bi';
import { WiHumidity } from 'react-icons/wi';

interface SensorData {
    temperature: number;
    humidity: number;
    soil_moisture: number;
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

    // Fetch WeatherAPI directly from React
    useEffect(() => {
        const fetchWeather = async () => {
            try {
                const apiKey = import.meta.env.VITE_WEATHER_API_KEY;
                // Fetch current and forecast for Rajshahi, BD. Fetching 1 day forecast for rain chance. Air Quality included.
                const res = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=Rajshahi&days=1&aqi=yes&alerts=no`);
                const data = await res.json();

                if (data && data.current) {
                    // Write the new weather data to Firebase RTDB so the logs and other clients can see it
                    set(dbRef(database, 'latest/weather'), {
                        current: data.current,
                        forecast: data.forecast,
                        last_updated: Date.now()
                    });
                    console.log("WeatherAPI Data successfully fetched and synced to Firebase.");
                }
            } catch (err) {
                console.error("Failed to fetch WeatherAPI data:", err);
            }
        };

        // Fetch immediately on mount
        fetchWeather();

        // Then poll every 30 minutes (1800000 ms) while the dashboard is open
        const weatherInterval = setInterval(fetchWeather, 1800000);

        return () => clearInterval(weatherInterval);
    }, []);

    const needsIrrigation = sensors ? (sensors.soil_moisture < 300 && weather && !weather.will_it_rain) : false;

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
                                <span className="font-bold text-lg">{sensors ? sensors.soil_moisture : '--'}</span>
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
                                    style={{ width: `${sensors ? Math.min(100, (sensors.soil_moisture / 1024) * 100) : 0}%` }}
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
                            <div className={`col-span-2 p-4 rounded-xl bg-emerald-50/80 border border-emerald-200/80 grid grid-cols-2 gap-4 text-sm text-center ${!weather ? 'opacity-50' : ''}`}>
                                <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-white/50 border border-emerald-100/50">
                                    <span className="text-emerald-700 font-medium mb-1">CO</span>
                                    <span className="text-emerald-900 font-bold text-lg">{weather ? Math.round(weather.aqi_co * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-white/50 border border-emerald-100/50">
                                    <span className="text-emerald-700 font-medium mb-1">NO₂</span>
                                    <span className="text-emerald-900 font-bold text-lg">{weather ? Math.round(weather.aqi_no2 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-white/50 border border-emerald-100/50">
                                    <span className="text-emerald-700 font-medium mb-1">O₃</span>
                                    <span className="text-emerald-900 font-bold text-lg">{weather ? Math.round(weather.aqi_o3 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-white/50 border border-emerald-100/50">
                                    <span className="text-emerald-700 font-medium mb-1">SO₂</span>
                                    <span className="text-emerald-900 font-bold text-lg">{weather ? Math.round(weather.aqi_so2 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-white/50 border border-emerald-100/50">
                                    <span className="text-emerald-700 font-medium mb-1">PM2.5</span>
                                    <span className="text-emerald-900 font-bold text-lg">{weather ? Math.round(weather.aqi_pm25 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                                <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-white/50 border border-emerald-100/50">
                                    <span className="text-emerald-700 font-medium mb-1">PM10</span>
                                    <span className="text-emerald-900 font-bold text-lg">{weather ? Math.round(weather.aqi_pm10 * 10) / 10 : '--'} <span className="text-xs font-normal text-emerald-600">μg/m³</span></span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Camera Stream */}
                <div className="lg:col-span-2 flex flex-col h-full">
                    <div className="glass-panel p-6 flex-grow flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold flex items-center gap-2"><BiCameraMovie className="text-purple-400" /> ESP32-CAM Feed</h3>
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                </span>
                                <span className="text-xs text-red-400 font-semibold tracking-wider font-mono">LIVE</span>
                            </div>
                        </div>

                        <div className="w-full flex-grow bg-emerald-900 rounded-xl overflow-hidden border border-emerald-200/80 relative min-h-[300px] flex items-center justify-center group shadow-inner">
                            {/* This will be an actual <img> tag pointing to the ESP32-CAM MJPEG stream later */}
                            <div className="text-emerald-200/50 flex flex-col items-center group-hover:opacity-50 transition-opacity">
                                <BiCameraMovie className="text-6xl mb-2 opacity-50" />
                                <p>Waiting for esp32-cam stream...</p>
                            </div>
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
