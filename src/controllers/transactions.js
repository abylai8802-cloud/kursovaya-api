import * as transactions from '../services/transactions.js';
import { filters, id, operation } from './validation.js';

export async function list(req, res) {
  res.json(await transactions.list({ ...filters(req.query), userId: req.user.id }));
}
export async function get(req, res) {
  res.json(await transactions.get(req.user.id, id(req.params.id)));
}
export async function create(req, res) {
  res.status(201).json(await transactions.create(req.user.id, operation(req.body)));
}
export async function update(req, res) {
  res.json(await transactions.update(req.user.id, id(req.params.id), operation(req.body, true)));
}
export async function remove(req, res) {
  res.json(await transactions.remove({ userId: req.user.id, id: id(req.params.id) }));
}
export async function listAll(req, res) {
  res.json(await transactions.list(filters(req.query)));
}
export async function removeAny(req, res) {
  res.json(await transactions.remove({ id: id(req.params.id) }));
}
