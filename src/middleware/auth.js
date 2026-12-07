import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { jwtSecret } from '../config/security.js';
import { HttpError } from './errorHandler.js';

export async function requireAuth(req, res, next) {
  const token = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '')?.[1];
  let claims;
  try {
    claims = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Требуется действительный токен');
  }
  const id = Number(claims.sub);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(401, 'Некорректный токен');
  req.user = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!req.user) throw new HttpError(401, 'Пользователь не найден');
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'Недостаточно прав');
    next();
  };
}
