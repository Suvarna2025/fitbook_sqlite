import React,{useEffect,useState} from 'react';
import { api } from '../lib/api';
import Card from '../components/Card';
function useAuth(){const [token,setToken]=useState(localStorage.getItem('token')||'');
 const login=async(e,p)=>{const {token}=await api('/api/auth/login',{method:'POST',body:{email:e,password:p}}); localStorage.setItem('token',token); setToken(token)};
 const register=async(n,e,p)=>{const {token}=await api('/api/auth/register',{method:'POST',body:{name:n,email:e,password:p}}); localStorage.setItem('token',token); setToken(token)};
 const logout=()=>{localStorage.removeItem('token'); setToken('')}; return {token,login,register,logout};}
export default function App(){const {token,login,register,logout}=useAuth();
 const [tab,setTab]=useState('classes'); const [classes,setClasses]=useState([]); const [recs,setRecs]=useState([]); const [bookings,setBookings]=useState([]); const [email,setEmail]=useState('demo@fitbook.app'); const [pass,setPass]=useState('demo123');
 useEffect(()=>{api('/api/classes?upcoming=true').then(setClasses).catch(console.error)},[]);
 useEffect(()=>{if(token) api('/api/bookings/mine',{token}).then(setBookings).catch(console.error)},[token]);
 const book=async(id)=>{ if(!token){alert('Logging in as demo...'); await login(email,pass);} await api('/api/bookings',{method:'POST',token,body:{class_id:id}}).then(()=>alert('Booked!')).catch(e=>alert(e.message)); const b=await api('/api/bookings/mine',{token}); setBookings(b)}
 return (<div className='max-w-5xl mx-auto p-4 space-y-4'>
 <header className='flex items-center justify-between'><h1 className='text-2xl font-bold'>FitBook (SQLite)</h1>
 <div className='space-x-2'>{!token? (<>
 <input className='border rounded px-2 py-1' value={email} onChange={e=>setEmail(e.target.value)} />
 <input type='password' className='border rounded px-2 py-1' value={pass} onChange={e=>setPass(e.target.value)} />
 <button className='px-3 py-1 rounded bg-black text-white' onClick={()=>login(email,pass)}>Login</button>
 <button className='px-3 py-1 rounded bg-gray-800 text-white' onClick={()=>register('New User',email,pass)}>Sign Up</button>
 </>):(<button className='px-3 py-1 rounded bg-gray-200' onClick={logout}>Logout</button>)}</div></header>
 <nav className='flex gap-2'>{['classes','bookings'].map(k=>(<button key={k} onClick={()=>setTab(k)} className={`px-3 py-1 rounded-full border ${tab===k?'bg-black text-white':'bg-white'}`}>{k}</button>))}</nav>
 {tab==='classes' && (<div className='grid md:grid-cols-2 gap-3'>
 {classes.map(c=>(<Card key={c.id} title={`${c.title} — ${c.trainer_name}`} footer={`${new Date(c.start_time).toLocaleString()} • ₹${c.price} • Level: ${c.level}`}>
 <p className='text-sm text-gray-700'>{c.description}</p>
 <div className='mt-2'><button onClick={()=>book(c.id)} className='px-3 py-1 rounded bg-green-600 text-white'>Book</button></div>
 </Card>))}
 </div>)}
 {tab==='bookings' && (<div className='grid md:grid-cols-2 gap-3'>
 {bookings.map(b=>(<Card key={b.id} title={`${b.title} — ${b.trainer_name}`} footer={`${new Date(b.start_time).toLocaleString()} • Booking #${b.id}`}>
 <p className='text-sm text-gray-700'>Status: {b.status}</p>
 </Card>))}
 {bookings.length===0 && <p className='text-gray-600'>No bookings yet.</p>}
 </div>)}
 </div>);}
