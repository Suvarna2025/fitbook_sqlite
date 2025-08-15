import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db, { init } from './db.js';
import { z } from 'zod';

dotenv.config();
init();
const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

function auth(req,res,next){
  const h=req.headers.authorization; if(!h) return res.status(401).json({error:'Missing Authorization'});
  try{req.user = jwt.verify(h.replace('Bearer ',''), JWT_SECRET); next();}catch{ return res.status(401).json({error:'Invalid token'});}
}

app.post('/api/auth/register',(req,res)=>{
  const schema = z.object({name:z.string().min(2), email:z.string().email(), password:z.string().min(6), goal:z.string().optional(), skill_level:z.string().optional()});
  const p = schema.safeParse(req.body); if(!p.success) return res.status(400).json(p.error);
  const {name,email,password,goal='general',skill_level='beginner'} = p.data;
  try{
    const hash=bcrypt.hashSync(password,10);
    const info=db.prepare('INSERT INTO users (name,email,passwordHash,goal,skill_level) VALUES (?,?,?,?,?)').run(name,email,hash,goal,skill_level);
    const token=jwt.sign({id:info.lastInsertRowid,email},JWT_SECRET,{expiresIn:'7d'});
    res.json({token});
  }catch(e){
    if(String(e).includes('UNIQUE')) return res.status(409).json({error:'Email already in use'});
    res.status(500).json({error:'Server error'});
  }
});

app.post('/api/auth/login',(req,res)=>{
  const {email,password} = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if(!user) return res.status(401).json({error:'Invalid credentials'});
  if(!bcrypt.compareSync(password,user.passwordHash)) return res.status(401).json({error:'Invalid credentials'});
  const token = jwt.sign({id:user.id,email:user.email},JWT_SECRET,{expiresIn:'7d'});
  res.json({token});
});

app.get('/api/trainers',(_,res)=>{ res.json(db.prepare('SELECT * FROM trainers').all()); });

app.get('/api/classes',(req,res)=>{
  const {goal,level,upcoming='true'} = req.query;
  let sql = 'SELECT classes.*, trainers.name as trainer_name FROM classes JOIN trainers ON classes.trainer_id = trainers.id';
  const where=[]; const params=[];
  if(goal){where.push('classes.goal=?'); params.push(goal)}
  if(level){where.push('classes.level=?'); params.push(level)}
  if(upcoming==='true'){where.push('datetime(start_time) >= datetime("now")')}
  if(where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY datetime(start_time) ASC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/bookings',auth,(req,res)=>{
  const s = z.object({class_id:z.number()}); const p=s.safeParse(req.body); if(!p.success) return res.status(400).json(p.error);
  const klass = db.prepare('SELECT capacity,(SELECT COUNT(*) FROM bookings WHERE class_id=classes.id) as booked FROM classes WHERE id=?').get(p.data.class_id);
  if(!klass) return res.status(404).json({error:'Class not found'});
  if(klass.booked>=klass.capacity) return res.status(409).json({error:'Class full'});
  try{
    const info=db.prepare('INSERT INTO bookings (user_id,class_id) VALUES (?,?)').run(req.user.id,p.data.class_id);
    res.json({id:info.lastInsertRowid});
  }catch(e){
    if(String(e).includes('UNIQUE')) return res.status(409).json({error:'Already booked'});
    res.status(500).json({error:'Server error'});
  }
});

app.get('/api/bookings/mine',auth,(req,res)=>{
  const rows = db.prepare(`
    SELECT b.*, c.title, c.start_time, c.end_time, t.name as trainer_name
    FROM bookings b
    JOIN classes c ON b.class_id = c.id
    JOIN trainers t ON c.trainer_id = t.id
    WHERE b.user_id = ?
    ORDER BY datetime(c.start_time) ASC
  `).all(req.user.id);
  res.json(rows);
});

app.listen(PORT, ()=> console.log('API on http://localhost:'+PORT));
