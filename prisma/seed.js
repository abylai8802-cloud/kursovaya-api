import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const fixtures = [
  {
    email: 'admin@example.test',
    name: 'Администратор',
    role: 'admin',
    passwordVariable: 'SEED_ADMIN_PASSWORD',
    accounts: ['Карта'],
    entries: [
      ['Карта', 'Зарплата', 'income', '200000.00', '2026-11-01', 'Зарплата за октябрь'],
      ['Карта', 'Транспорт', 'expense', '500.00', '2026-11-02', 'Проезд'],
    ],
  },
  {
    email: 'user@example.test',
    name: 'Алия',
    role: 'user',
    passwordVariable: 'SEED_USER_PASSWORD',
    accounts: ['Карта', 'Наличные'],
    entries: [
      ['Карта', 'Зарплата', 'income', '150000.00', '2026-11-01', 'Зарплата за октябрь'],
      ['Карта', 'Еда', 'expense', '3250.50', '2026-11-03', 'Продукты'],
      ['Наличные', 'Подарки', 'income', '10000.00', '2026-11-05', 'Подарок'],
      ['Наличные', 'Транспорт', 'expense', '200.00', '2026-11-06', 'Автобус'],
    ],
  },
];

async function seed() {
  const users = await Promise.all(fixtures.map(async (fixture) => {
    const password = process.env[fixture.passwordVariable];
    if (!password) throw new Error('Задайте ' + fixture.passwordVariable + ' в .env');
    return { ...fixture, passwordHash: await bcrypt.hash(password, 12) };
  }));

  await prisma.$transaction(async (tx) => {
    for (const fixture of users) {
      const existing = await tx.user.findUnique({ where: { email: fixture.email } });
      if (existing) continue; // Повторный запуск сохраняет историю и права существующего пользователя.
      const { id: userId } = await tx.user.create({
        data: { email: fixture.email, name: fixture.name, role: fixture.role, passwordHash: fixture.passwordHash },
      });
      const accounts = new Map();
      const categories = new Map();
      for (const name of fixture.accounts) {
        const account = await tx.account.create({ data: { userId, name, currency: 'KZT' } });
        accounts.set(name, account.id);
      }
      for (const [account, category, type, amount, day, description] of fixture.entries) {
        if (!categories.has(category)) {
          const record = await tx.category.create({ data: { userId, name: category, type } });
          categories.set(category, record.id);
        }
        const accountId = accounts.get(account);
        await tx.transaction.create({
          data: { userId, accountId, categoryId: categories.get(category), amount, date: new Date(day), description },
        });
        await tx.account.update({
          where: { id: accountId },
          data: { balance: type === 'income' ? { increment: amount } : { decrement: amount } },
        });
      }
    }
  });
}

try {
  await seed();
  console.log('Тестовые данные готовы.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
