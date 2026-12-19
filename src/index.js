import {app} from './app.js';
import {cfg} from './config.js';
import {startWorker} from './tryon/worker.js';
app.listen(cfg.port,()=>console.log(`MANTO server on :${cfg.port} (${cfg.prod?'production':'development'}, try-on provider: ${cfg.falKey?'fal':'MOCK'})`));
if(process.env.RUN_WORKER!=='0')startWorker(); // run `RUN_WORKER=0` on API nodes and a dedicated worker elsewhere
process.on('unhandledRejection',e=>console.error('unhandledRejection',String(e?.message||e).slice(0,200)));
