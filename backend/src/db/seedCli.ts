import { createDatabase } from './database.js';
import { seedIfEmpty } from './seed.js';

const db = createDatabase();
seedIfEmpty(db);
console.log('Database initialized and seeded.');
