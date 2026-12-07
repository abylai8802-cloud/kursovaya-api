import { once } from 'node:events';
import { app } from './app.js';
import { prisma } from './config/database.js';

const port = Number(process.env.PORT ?? 3000);
try {
  await prisma.$connect();
  const server = app.listen(port, '127.0.0.1');
  await once(server, 'listening');
  console.log('REST API: http://127.0.0.1:' + server.address().port + '/api');
  const stop = () => server.close(() => prisma.$disconnect());
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('Ошибка запуска:', error.errorCode ?? error.code ?? error.name);
  await prisma.$disconnect();
  process.exitCode = 1;
}
