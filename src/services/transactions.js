import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { HttpError } from '../middleware/errorHandler.js';
import { accountById, categoryById } from './catalog.js';

const include = { account: true, category: true };

function present(row) {
  return { ...row, date: row.date.toISOString().slice(0, 10) };
}

async function atomic(work) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(work, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error.code !== 'P2034') throw error;
      if (attempt >= 4) throw new HttpError(409, 'Конфликт одновременных изменений. Повторите запрос');
    }
  }
}

function signed(amount, type) {
  const value = new Prisma.Decimal(amount);
  return type === 'income' ? value : value.negated();
}

async function adjust(db, account, delta) {
  if (delta.isZero()) return;
  if (account.balance.plus(delta).abs().gte('10000000000000000')) {
    throw new HttpError(400, 'Баланс выходит за допустимый диапазон');
  }
  await db.account.update({ where: { id: account.id }, data: { balance: { increment: delta } } });
}

async function find(db, where) {
  const row = await db.transaction.findFirst({ where, include });
  if (!row) throw new HttpError(404, 'Операция не найдена');
  return row;
}

export async function list(where) {
  const rows = await prisma.transaction.findMany({ where, include, orderBy: [{ date: 'desc' }, { id: 'desc' }] });
  return rows.map(present);
}

export async function get(userId, id) {
  return present(await find(prisma, { userId, id }));
}

export function create(userId, data) {
  return atomic(async db => {
    const account = await accountById(userId, data.accountId, db);
    const category = await categoryById(userId, data.categoryId, db);
    await adjust(db, account, signed(data.amount, category.type));
    return present(await db.transaction.create({ data: { ...data, userId }, include }));
  });
}

export function update(userId, id, data) {
  return atomic(async db => {
    const old = await find(db, { id, userId });
    const account = data.accountId && data.accountId !== old.accountId
      ? await accountById(userId, data.accountId, db) : old.account;
    const category = data.categoryId && data.categoryId !== old.categoryId
      ? await categoryById(userId, data.categoryId, db) : old.category;
    if (old.account.currency !== account.currency) throw new HttpError(400, 'Валюты счетов должны совпадать');
    const previous = signed(old.amount, old.category.type);
    const next = signed(data.amount ?? old.amount, category.type);
    if (account.id === old.accountId) {
      await adjust(db, account, next.minus(previous));
    } else {
      await adjust(db, old.account, previous.negated());
      await adjust(db, account, next);
    }
    return present(await db.transaction.update({ where: { id }, data, include }));
  });
}

export function remove(where) {
  return atomic(async db => {
    const row = await find(db, where);
    await adjust(db, row.account, signed(row.amount, row.category.type).negated());
    await db.transaction.delete({ where: { id: row.id } });
    return { id: row.id };
  });
}
