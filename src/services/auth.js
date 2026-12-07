import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { jwtSecret } from '../config/security.js';
import { HttpError } from '../middleware/errorHandler.js';

const publicFields = { id: true, email: true, name: true, role: true };

function session(user) {
  const accessToken = jwt.sign({}, jwtSecret, { subject: String(user.id), algorithm: 'HS256', expiresIn: '1h' });
  return { user, accessToken };
}

export async function register(email, name, password) {
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.user.create({ data: { email, name, passwordHash, role: 'user' }, select: publicFields });
    return session(user);
  } catch (error) {
    if (error.code === 'P2002') throw new HttpError(409, 'Этот email уже зарегистрирован');
    throw error;
  }
}

export async function login(email, password) {
  const record = await prisma.user.findUnique({ where: { email }, select: { ...publicFields, passwordHash: true } });
  if (!record || !(await bcrypt.compare(password, record.passwordHash))) throw new HttpError(401, 'Неверный email или пароль');
  const { passwordHash, ...user } = record;
  return session(user);
}
