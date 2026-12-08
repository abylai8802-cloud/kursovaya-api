const el = id => document.getElementById(id);
const login = el('login'), expense = el('expense'), account = el('account');
let token = '', accounts = [], history = [];

function signOut() {
  token = '';
  accounts = [];
  history = [];
  login.reset();
  expense.reset();
  el('desk').hidden = el('logout').hidden = true;
  el('entry').hidden = false;
  el('history').replaceChildren();
  el('status').textContent = '';
}

async function api(path, data) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (data) headers['Content-Type'] = 'application/json';
  const res = await fetch('/api/' + path, {
    method: data ? 'POST' : 'GET', headers, body: JSON.stringify(data)
  });
  const result = await res.json();
  if (!res.ok) {
    if (res.status === 401 && token) signOut();
    throw Error(result.error?.message || 'Ошибка сервера');
  }
  return result;
}

function money(value, currency) {
  const [whole, fraction = ''] = String(value).split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + fraction.padEnd(2, '0') + ' ' + currency;
}

function render() {
  const selected = accounts.find(a => a.id === Number(account.value));
  el('balance').textContent = selected ? money(selected.balance, selected.currency) : 'Нет счетов';
  const list = el('history');
  list.replaceChildren();
  const rows = history.filter(t => t.accountId === selected?.id);
  for (const t of rows) {
    const li = document.createElement('li'), title = document.createElement('div');
    title.textContent = t.description || t.category.name;
    const detail = document.createElement('small');
    detail.textContent = t.date + ' · ' + t.category.name;
    title.append(detail);
    const sum = document.createElement('b');
    sum.textContent = (t.category.type === 'expense' ? '−' : '+') + money(t.amount, selected.currency);
    li.append(title, sum);
    list.append(li);
  }
  if (!rows.length) list.textContent = 'На этом счёте пока нет операций.';
}

function submit(form, action) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    el('logout').disabled = true;
    el('status').textContent = '';
    try { await action(form.elements); }
    catch (error) { el('status').textContent = error.message; }
    finally { button.disabled = false; el('logout').disabled = false; }
  });
}

submit(login, async fields => {
  token = (await api('auth/login', {email: fields.email.value, password: fields.password.value})).accessToken;
  let categories;
  try {
    [accounts, categories, history] = await Promise.all([
      api('accounts'), api('categories?type=expense'), api('transactions')
    ]);
  } catch (error) { signOut(); throw error; }
  account.replaceChildren(...accounts.map(a => new Option(a.name, a.id)));
  expense.elements.category.replaceChildren(...categories.map(c => new Option(c.name, c.id)));
  const today = new Date();
  expense.elements.date.value = new Date(today.getTime() - today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  expense.querySelector('button').disabled = !accounts.length || !categories.length;
  if (expense.querySelector('button').disabled) el('status').textContent = 'Для записи расхода создайте счёт и категорию расходов через API.';
  login.reset();
  el('entry').hidden = true;
  el('desk').hidden = el('logout').hidden = false;
  render();
});

submit(expense, async fields => {
  const row = await api('transactions', {
    accountId: Number(account.value), categoryId: Number(fields.category.value),
    amount: fields.amount.value.replace(',', '.'), date: fields.date.value,
    ...(fields.description.value.trim() && {description: fields.description.value.trim()})
  });
  accounts = accounts.map(a => a.id === row.accountId ? row.account : a);
  history.push(row);
  history.sort((a,b) => b.date.localeCompare(a.date) || b.id-a.id);
  fields.amount.value = fields.description.value = '';
  render();
  el('status').textContent = 'Расход сохранён.';
});
account.addEventListener('change', render);
el('logout').addEventListener('click', signOut);
