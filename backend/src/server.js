import { config } from './config.js';
import { connectDatabase } from './db/database.js';
import { ensureDemoStudentSeeded } from './services/seedService.js';
import { createApp } from './app.js';

async function start() {
  const dbInfo = await connectDatabase();
  await ensureDemoStudentSeeded();

  const app = createApp();
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[Skill Nova] Backend listening on http://localhost:${config.port}`);
    console.log(`[Skill Nova] Database mode: ${dbInfo.mode}`);
  });
}

start().catch((err) => {
  console.error('[Skill Nova] Failed to start backend:', err);
  process.exit(1);
});
