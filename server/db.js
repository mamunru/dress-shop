import mysql from 'mysql2/promise';
import {cfg} from './config.js';
export const pool=mysql.createPool({...cfg.db,waitForConnections:true,connectionLimit:10,charset:'utf8mb4',timezone:'Z',dateStrings:false,namedPlaceholders:false});
pool.pool.on('connection',c=>c.query("SET time_zone='+00:00'")); // every connection works in UTC
// Parameterised queries only: callers pass values separately, never string-concatenated.
export const q=async(sql,p=[])=>(await pool.execute(sql,p))[0];
export const one=async(sql,p=[])=>(await q(sql,p))[0]||null;
export async function tx(fn){const c=await pool.getConnection();try{await c.beginTransaction();const r=await fn({q:async(s,p=[])=>(await c.execute(s,p))[0]});await c.commit();return r}catch(e){await c.rollback();throw e}finally{c.release()}}
