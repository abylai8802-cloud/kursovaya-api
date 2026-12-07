import * as catalog from '../services/catalog.js';
import { fields, label, id, categoryType } from './validation.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function listAccounts(req, res) {
  res.json(await catalog.listAccounts(req.user.id));
}
export async function getAccount(req, res) {
  res.json(await catalog.accountById(req.user.id, id(req.params.id)));
}
export async function createAccount(req, res) {
  fields(req.body, ['name', 'currency'], ['name', 'currency']);
  const currency = label(req.body.currency, 'currency').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new HttpError(400, 'Нужен трёхбуквенный код валюты');
  res.status(201).json(await catalog.createAccount(req.user.id, label(req.body.name, 'name'), currency));
}
export async function listCategories(req, res) {
  fields(req.query, ['type']);
  const type = req.query.type === undefined ? undefined : categoryType(req.query.type);
  res.json(await catalog.listCategories(req.user.id, type));
}
export async function getCategory(req, res) {
  res.json(await catalog.categoryById(req.user.id, id(req.params.id)));
}
export async function createCategory(req, res) {
  fields(req.body, ['name', 'type'], ['name', 'type']);
  res.status(201).json(await catalog.createCategory(req.user.id, label(req.body.name, 'name'), categoryType(req.body.type)));
}
