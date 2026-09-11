import express from 'express';
import farmersRouter from './routes/farmers.routes.js';
import centersRouter from './routes/centers.routes.js';
import bookingsRouter from './routes/bookings.routes.js';
import adminRouter from './routes/admin.routes.js';

const app = express();
app.use(express.json());
app.use((req,res,next)=>{res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,OPTIONS');req.method==='OPTIONS'?res.sendStatus(204):next()});
app.get('/',(_,res)=>res.json({ok:true,service:'Smart Mandi API'}));
app.get('/api/health',(_,res)=>res.json({ok:true}));
app.use('/api/farmers',farmersRouter);
app.use('/api/centers',centersRouter);
app.use('/api/bookings',bookingsRouter);
app.use('/api/admin',adminRouter);

const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log(`Smart Mandi API running on :${PORT}`));
export default app;
