/**
 * Donations.gs - Money aur material donations.
 * Material donation save hote hi stock mein automatically jud jaata hai.
 */

const METHODS = ['Cash', 'UPI', 'Bank Transfer'];

// ================= MONEY =================
function checkMoney(d, ignoreId) {
  required(d, ['amount', 'date', 'method']);
  checkPositive(d.amount, 'Amount');
  checkDate(d.date);
  checkNotFuture(d.date);
  if (METHODS.indexOf(d.method) === -1) throw new Error('Payment method Cash, UPI ya Bank Transfer hi ho sakta hai.');
  if (d.method !== 'Cash') {
    required(d, ['transactionId']);
    const dup = readAll('MoneyDonations').some(function (m) {
      return m.ID !== ignoreId && m.TransactionID.toLowerCase() === String(d.transactionId).trim().toLowerCase();
    });
    if (dup) throw new Error('Ye Transaction ID pehle se record mein hai.');
  }
}

function api_addMoneyDonation(d) {
  checkMoney(d);
  const donor = getOrCreateDonor(d);
  const rec = {
    ID: nextId('MON'), DonorID: donor.DonorID, DonorName: donor.Name, Amount: toNumber(d.amount),
    Date: d.date, Method: d.method, TransactionID: d.method === 'Cash' ? '' : String(d.transactionId).trim(),
    ReceiptNo: nextId('RCP', 1001)
  };
  addRow('MoneyDonations', rec);
  return { donation: rec, totals: moneyTotals() };
}

function api_listMoneyDonations(d) {
  return newestFirst(readAll('MoneyDonations').filter(function (m) {
    return inRange(m.Date, d.from, d.to) && (!d.method || m.Method === d.method) && matches(m, d.search);
  }));
}

function api_updateMoneyDonation(d) {
  required(d, ['id']);
  checkMoney(d, d.id);
  const old = readAll('MoneyDonations').find(function (m) { return m.ID === d.id; });
  if (!old) throw new Error('Donation nahi mili.');
  if (moneyTotals().remaining - toNumber(old.Amount) + toNumber(d.amount) < 0) {
    throw new Error('Is badlav se remaining paise minus ho jayenge (kharche pehle hi ho chuke hain).');
  }
  updateById('MoneyDonations', d.id, {
    Amount: d.amount, Date: d.date, Method: d.method,
    TransactionID: d.method === 'Cash' ? '' : String(d.transactionId).trim()
  });
  return { totals: moneyTotals() };
}

function api_deleteMoneyDonation(d) {
  required(d, ['id']);
  const old = readAll('MoneyDonations').find(function (m) { return m.ID === d.id; });
  if (!old) throw new Error('Donation nahi mili.');
  if (moneyTotals().remaining - toNumber(old.Amount) < 0) {
    throw new Error('Ye donation delete nahi ho sakti, kyunki iske paise kharch ho chuke hain.');
  }
  deleteById('MoneyDonations', d.id);
  return { totals: moneyTotals() };
}

// Receipt print karne ke liye saara data
function api_getReceipt(d) {
  required(d, ['id']);
  const rec = readAll('MoneyDonations').find(function (m) { return m.ID === d.id; });
  if (!rec) throw new Error('Donation nahi mili.');
  const donor = readAll('Donors').find(function (x) { return x.DonorID === rec.DonorID; }) || {};
  return { donation: rec, donor: donor, orgName: getConfig('OrgName', 'Donate & Track') };
}

// ================= MATERIAL =================
function checkMaterial(d) {
  required(d, ['item', 'category', 'qty', 'unit', 'date']);
  checkPositive(d.qty, 'Quantity');
  checkDate(d.date);
  checkNotFuture(d.date);
  if (CATEGORIES.indexOf(d.category) === -1) throw new Error('Category sahi nahi hai.');
}

function api_addMaterialDonation(d) {
  checkMaterial(d);
  const donor = getOrCreateDonor(d);
  const rec = {
    ID: nextId('MAT'), DonorID: donor.DonorID, DonorName: donor.Name, Mobile: donor.Mobile,
    Item: String(d.item).trim(), Category: d.category, Qty: toNumber(d.qty),
    Unit: String(d.unit).trim(), Date: d.date
  };
  addRow('MaterialDonations', rec);
  addStockIn(rec.Item, rec.Category, rec.Unit, rec.Qty, rec.Date, 'Donation', rec.ID);
  return rec;
}

function api_listMaterialDonations(d) {
  return newestFirst(readAll('MaterialDonations').filter(function (m) {
    return inRange(m.Date, d.from, d.to) && (!d.category || m.Category === d.category) && matches(m, d.search);
  }));
}

function findDonationStock(materialId) {
  return readAll('StockIn').find(function (s) { return s.RefID === materialId && s.Source === 'Donation'; });
}

function api_updateMaterialDonation(d) {
  required(d, ['id']);
  checkMaterial(d);
  const old = readAll('MaterialDonations').find(function (m) { return m.ID === d.id; });
  if (!old) throw new Error('Donation nahi mili.');
  checkStockChange(
    { item: old.Item, unit: old.Unit, qty: old.Qty },
    { item: d.item, unit: d.unit, qty: d.qty }
  );
  const changes = { Item: String(d.item).trim(), Category: d.category, Qty: d.qty, Unit: String(d.unit).trim(), Date: d.date };
  updateById('MaterialDonations', d.id, changes);
  const stock = findDonationStock(d.id);
  if (stock) updateById('StockIn', stock.ID, changes);
  return 'Donation update ho gayi.';
}

function api_deleteMaterialDonation(d) {
  required(d, ['id']);
  const old = readAll('MaterialDonations').find(function (m) { return m.ID === d.id; });
  if (!old) throw new Error('Donation nahi mili.');
  checkStockChange({ item: old.Item, unit: old.Unit, qty: old.Qty }, { item: old.Item, unit: old.Unit, qty: 0 });
  const stock = findDonationStock(d.id);
  if (stock) deleteById('StockIn', stock.ID);
  deleteById('MaterialDonations', d.id);
  return 'Donation delete ho gayi.';
}
