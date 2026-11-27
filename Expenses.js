/**
 * Expenses.gs - Kharche. Remaining money = Money donations - Expenses.
 * Agar donation ke paise se saaman kharida gaya ho, to d.purchase bhejo:
 *   { item, category, unit, qty }
 * Tab ek Expense AUR ek StockIn (Source = Purchase) dono ban jaate hain.
 */

function moneyTotals() {
  const donations = readAll('MoneyDonations').reduce(function (s, r) { return s + toNumber(r.Amount); }, 0);
  const expenses = readAll('Expenses').reduce(function (s, r) { return s + toNumber(r.Amount); }, 0);
  return { donations: donations, expenses: expenses, remaining: donations - expenses };
}

function api_addExpense(d) {
  required(d, ['amount', 'category', 'description', 'date']);
  checkPositive(d.amount, 'Amount');
  checkDate(d.date);
  checkNotFuture(d.date);
  const left = moneyTotals().remaining;
  if (toNumber(d.amount) > left) throw new Error('Paise kam hain. Abhi sirf ₹' + left + ' bache hain.');

  const p = d.purchase;
  if (p) {
    required(p, ['item', 'category', 'unit', 'qty']);
    checkPositive(p.qty, 'Quantity');
    if (CATEGORIES.indexOf(p.category) === -1) throw new Error('Item category sahi nahi hai.');
  }

  const rec = {
    ExpenseID: nextId('EXP'), Amount: toNumber(d.amount), Category: String(d.category).trim(),
    Description: String(d.description).trim(), Date: d.date, LinkedStockID: ''
  };
  if (p) rec.LinkedStockID = addStockIn(p.item, p.category, p.unit, p.qty, d.date, 'Purchase', rec.ExpenseID);
  addRow('Expenses', rec);
  return { expense: rec, totals: moneyTotals() };
}

function api_listExpenses(d) {
  return newestFirst(readAll('Expenses').filter(function (e) {
    return inRange(e.Date, d.from, d.to) && (!d.category || e.Category === d.category) && matches(e, d.search);
  }), 'ExpenseID');
}

function api_updateExpense(d) {
  required(d, ['id', 'amount', 'category', 'description', 'date']);
  checkPositive(d.amount, 'Amount');
  checkDate(d.date);
  checkNotFuture(d.date);
  const old = readAll('Expenses').find(function (e) { return e.ExpenseID === d.id; });
  if (!old) throw new Error('Expense nahi mila.');
  if (toNumber(d.amount) > moneyTotals().remaining + toNumber(old.Amount)) {
    throw new Error('Itne paise available nahi hain.');
  }
  updateById('Expenses', d.id, {
    Amount: d.amount, Category: d.category, Description: d.description, Date: d.date
  });
  if (old.LinkedStockID) updateById('StockIn', old.LinkedStockID, { Date: d.date });
  return { totals: moneyTotals() };
}

function api_deleteExpense(d) {
  required(d, ['id']);
  const old = readAll('Expenses').find(function (e) { return e.ExpenseID === d.id; });
  if (!old) throw new Error('Expense nahi mila.');
  if (old.LinkedStockID) {
    const stock = readAll('StockIn').find(function (s) { return s.ID === old.LinkedStockID; });
    if (stock) {
      const o = { item: stock.Item, unit: stock.Unit, qty: stock.Qty };
      checkStockChange(o, { item: stock.Item, unit: stock.Unit, qty: 0 });
      deleteById('StockIn', stock.ID);
    }
  }
  deleteById('Expenses', d.id);
  return { totals: moneyTotals() };
}