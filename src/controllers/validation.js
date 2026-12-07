import { HttpError } from '../middleware/errorHandler.js';

function invalid(message) { throw new HttpError(400, message); }

export function fields(value, allowed, required = []) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Ожидается объект JSON');
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) invalid('Недопустимое поле: ' + key);
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) invalid('Обязательное поле: ' + key);
  }
  return value;
}

export function label(value, field) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) invalid('Некорректное поле: ' + field);
  return value.trim();
}

export function id(value) {
  if (!['string', 'number'].includes(typeof value) || !/^[1-9]\d*$/.test(String(value)) || Number(value) > 2147483647) {
    invalid('Ожидается положительный целочисленный ID');
  }
  return Number(value);
}

export function categoryType(value) {
  if (!['income', 'expense'].includes(value)) invalid('Тип должен быть income или expense');
  return value;
}

function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) invalid('Формат даты: YYYY-MM-DD');
  const result = new Date(value);
  if (Number.isNaN(result.getTime()) || result.toISOString().slice(0, 10) !== value) invalid('Несуществующая дата');
  return result;
}

export function filters(query) {
  fields(query, ['dateFrom', 'dateTo', 'type']);
  const where = {};
  if (query.type !== undefined) where.category = { type: categoryType(query.type) };
  const range = {};
  if (query.dateFrom !== undefined) range.gte = date(query.dateFrom);
  if (query.dateTo !== undefined) range.lte = date(query.dateTo);
  if (range.gte > range.lte) invalid('Начало периода позже конца');
  if (Object.keys(range).length) where.date = range;
  return where;
}

export function operation(body, partial = false) {
  const required = ['amount', 'accountId', 'categoryId', 'date'];
  fields(body, [...required, 'description'], partial ? [] : required);
  if (!Object.keys(body).length) invalid('Укажите хотя бы одно поле');
  const data = {};
  if ('amount' in body) {
    if (typeof body.amount !== 'string' || !/^(0|[1-9]\d{0,15})(\.\d{1,2})?$/.test(body.amount) || !/[1-9]/.test(body.amount)) {
      invalid('amount — положительная денежная сумма в виде строки с точностью до сотых');
    }
    data.amount = body.amount;
  }
  for (const key of ['accountId', 'categoryId']) {
    if (key in body) {
      if (typeof body[key] !== 'number') invalid(key + ' должен быть числом');
      data[key] = id(body[key]);
    }
  }
  if ('date' in body) data.date = date(body.date);
  if ('description' in body) {
    if (body.description !== null && (typeof body.description !== 'string' || body.description.includes('\0'))) invalid('Некорректное описание');
    data.description = body.description;
  }
  return data;
}
