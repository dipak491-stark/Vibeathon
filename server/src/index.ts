import express from 'express';
import cors from 'cors';
import { initSchema } from './db.js';
import { seedIfEmpty } from './seed.js';
import { router } from './routes.js';

const PORT = Number(process.env.PORT || 4000);

initSchema();
seedIfEmpty(false);

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api', router);

app.listen(PORT, () => {
  console.log(`TableFlow API server running on http://localhost:${PORT}`);
});
