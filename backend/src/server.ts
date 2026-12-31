import { config } from './config.js';
import { createDatabase } from './db/database.js';
import { seedIfEmpty } from './db/seed.js';
import { createApp } from './app.js';

const db = createDatabase(config.dbPath);
seedIfEmpty(db);

const app = createApp(db);

app.listen(config.port, () => {
  console.log(`BillSplit backend listening on http://localhost:${config.port}/api`);
});
