import { prisma } from '../config/database.js';
import { HttpError } from '../middleware/errorHandler.js';

export function listAccounts(userId) {
  return prisma.account.findMany({ where: { userId }, orderBy: { id: 'asc' } });
}
export function createAccount(userId, name, currency) {
  return prisma.account.create({ data: { userId, name, currency } });
}
export async function accountById(userId, id, db = prisma) {
  const account = await db.account.findUnique({ where: { id_userId: { id, userId } } });
  if (!account) throw new HttpError(404, 'Счёт не найден');
  return account;
}

export function listCategories(userId, type) {
  return prisma.category.findMany({ where: { userId, type }, orderBy: { id: 'asc' } });
}
export function createCategory(userId, name, type) {
  return prisma.category.create({ data: { userId, name, type } });
}
export async function categoryById(userId, id, db = prisma) {
  const category = await db.category.findUnique({ where: { id_userId: { id, userId } } });
  if (!category) throw new HttpError(404, 'Категория не найдена');
  return category;
}
