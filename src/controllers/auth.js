import * as auth from '../services/auth.js';
import { fields, label } from './validation.js';
import { HttpError } from '../middleware/errorHandler.js';

function credentials(body) {
  const email = label(body.email, 'email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Некорректный email');
  if (typeof body.password !== 'string' || !body.password.length || Buffer.byteLength(body.password) > 72) {
    throw new HttpError(400, 'Пароль должен занимать от 1 до 72 байт');
  }
  return { email, password: body.password };
}

export async function register(req, res) {
  fields(req.body, ['email', 'password', 'name', 'role'], ['email', 'password', 'name']);
  const { email, password } = credentials(req.body);
  res.status(201).json(await auth.register(email, label(req.body.name, 'name'), password));
}

export async function login(req, res) {
  fields(req.body, ['email', 'password'], ['email', 'password']);
  const { email, password } = credentials(req.body);
  res.json(await auth.login(email, password));
}
