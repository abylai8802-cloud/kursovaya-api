export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = 500;
  let message = 'Внутренняя ошибка сервера';
  if (error instanceof HttpError) {
    ({ status, message } = error);
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Некорректный JSON';
  } else if (error.type === 'entity.too.large') {
    status = 400;
    message = 'Слишком большое тело запроса';
  } else if (error.code === 'P2020') {
    status = 400;
    message = 'Сумма выходит за допустимый диапазон';
  }
  if (status === 500) console.error('Ошибка сервера', error.code ?? error.name);
  res.status(status).json({ error: { message } });
}
