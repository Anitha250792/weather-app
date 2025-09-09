/*
Weather App (React) — Improved styling, plain CSS, API key included

Features:
- Search a city and fetch weather data from OpenWeatherMap
- Display temperature, humidity, wind, description, and icon
- Loading spinner while fetching
- Toggle between Celsius and Fahrenheit using React Context
- Detect user's geolocation
- Improved modern styles using plain CSS
*/

import React, { useEffect, useState, createContext, useContext } from 'react';

const API_KEY = '6b1b04291cf7f6047fcc66e4201a380a';

const UnitContext = createContext();
function UnitProvider({ children }) {
  const [unit, setUnit] = useState('metric');
  const toggle = () => setUnit(u => (u === 'metric' ? 'imperial' : 'metric'));
  return <UnitContext.Provider value={{ unit, toggle }}>{children}</UnitContext.Provider>;
}
function useUnit() { return useContext(UnitContext); }

function Loader() {
  return <div style={{ textAlign: 'center', padding: '20px', fontSize: '18px', color: '#555' }}>Loading...</div>;
}

function SearchForm({ onSearch, onUseLocation }) {
  const [value, setValue] = useState('');
  return (
    <form onSubmit={e => { e.preventDefault(); if(value.trim()) onSearch(value.trim()); }} style={{ marginBottom: '20px', textAlign:'center' }}>
      <input type="text" placeholder="Enter city" value={value} onChange={e => setValue(e.target.value)} style={{ padding: '10px', width: '250px', borderRadius:'8px', border:'1px solid #ccc', marginRight:'10px', fontSize:'16px' }} />
      <button type="submit" style={{ padding: '10px 15px', borderRadius:'8px', background:'#007bff', color:'#fff', border:'none', fontSize:'16px', cursor:'pointer', marginRight:'10px' }}>Search</button>
      <button type="button" onClick={onUseLocation} style={{ padding: '10px 15px', borderRadius:'8px', background:'#6c757d', color:'#fff', border:'none', fontSize:'16px', cursor:'pointer' }}>Use my location</button>
    </form>
  );
}

function UnitToggle() {
  const { unit, toggle } = useUnit();
  return (
    <div style={{ textAlign:'center', marginBottom: '20px' }}>
      <label style={{ fontSize:'16px', cursor:'pointer' }}>
        <input type="checkbox" checked={unit === 'imperial'} onChange={toggle} style={{ marginRight:'8px' }} /> Toggle °F/°C
      </label>
    </div>
  );
}

function WeatherCard({ data }) {
  const { unit } = useUnit();
  if (!data) return null;
  const t = Math.round(data.main.temp);
  const feels = Math.round(data.main.feels_like);
  const hum = data.main.humidity;
  const wind = data.wind?.speed;
  const desc = data.weather?.[0]?.description ?? '';
  const icon = data.weather?.[0]?.icon;
  const iconUrl = icon ? `https://openweathermap.org/img/wn/${icon}@2x.png` : null;

  return (
    <div style={{ maxWidth:'450px', margin:'20px auto', padding:'25px', borderRadius:'12px', background:'linear-gradient(145deg, #e0f7fa, #ffffff)', boxShadow:'0 4px 15px rgba(0,0,0,0.1)' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <h2 style={{ fontSize:'24px', margin:'0 0 5px 0' }}>{data.name}, {data.sys?.country}</h2>
          <p style={{ textTransform:'capitalize', color:'#555', margin:0 }}>{desc}</p>
        </div>
        {iconUrl && <img src={iconUrl} alt={desc} style={{ width:'80px', height:'80px' }} />}
      </div>
      <div style={{ marginTop:'20px', fontSize:'18px', lineHeight:'1.5' }}>
        <div style={{ fontSize:'36px', fontWeight:'bold' }}>{t}{unit === 'metric' ? '°C' : '°F'}</div>
        <div>Feels like: {feels}{unit === 'metric' ? '°C' : '°F'}</div>
        <div>Humidity: {hum}%</div>
        <div>Wind: {wind} {unit === 'metric' ? 'm/s' : 'mph'}</div>
        <div style={{ fontSize:'12px', color:'#666' }}>Last updated: {new Date(data.dt*1000).toLocaleString()}</div>
      </div>
    </div>
  );
}

export default function App() {
  const [queryCity, setQueryCity] = useState('');
  const [coords, setCoords] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { unit } = useUnitContextFallback();

  useEffect(() => {
    if (!queryCity && !coords) return;
    const controller = new AbortController();
    async function fetchWeather() {
      setLoading(true);
      setError(null);
      try {
        const base = 'https://api.openweathermap.org/data/2.5/weather';
        const params = new URLSearchParams();
        params.set('appid', API_KEY);
        params.set('units', unit);
        if(queryCity) params.set('q', queryCity);
        else if(coords){ params.set('lat', coords.lat); params.set('lon', coords.lon); }
        const res = await fetch(`${base}?${params.toString()}`, { signal: controller.signal });
        if(!res.ok){
          const body = await res.json().catch(()=>({}));
          throw new Error(body.message||'Failed to fetch weather');
        }
        const data = await res.json();
        setWeather(data);
      } catch(err){ if(err.name !== 'AbortError') setError(err.message); }
      finally { setLoading(false); }
    }
    fetchWeather();
    return ()=>controller.abort();
  }, [queryCity, coords, unit]);

  useEffect(()=>{
    if(queryCity) return;
    if(!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(p => setCoords({lat:p.coords.latitude, lon:p.coords.longitude}));
  }, []);

  return (
    <UnitProvider>
      <div style={{ fontFamily:'Arial, sans-serif', padding:'20px', background:'#c36fb7ff', minHeight:'100vh', color: 'black' }}>
        <h1 style={{ textAlign:'center', fontSize:'32px', color: 'black', marginBottom:'15px' }}>Weather App</h1>
        <UnitToggle />
        <SearchForm onSearch={city=>{ setCoords(null); setQueryCity(city); }}
                    onUseLocation={()=>{ setQueryCity(''); navigator.geolocation.getCurrentPosition(p=>setCoords({lat:p.coords.latitude, lon:p.coords.longitude}), ()=>setError('Unable to retrieve location')) }} />
        {loading && <Loader />}
        {error && <div style={{ color:'red', textAlign:'center', marginTop:'10px' }}>{error}</div>}
        {!loading && !error && weather && <WeatherCard data={weather} />}
        {!loading && !weather && !error && <div style={{ textAlign:'center', marginTop:'20px', color:'#555' }}>Search for a city or use your location to see weather info.</div>}
      </div>
    </UnitProvider>
  );
}

function useUnitContextFallback(){
  try{ const ctx = useContext(UnitContext); if(ctx) return ctx; } catch(e){}
  const [unit,setUnit]=useState('metric');
  const toggle=()=>setUnit(u=>(u==='metric'?'imperial':'metric'));
  return {unit,toggle};
}