/**
 * Distribution.gs - Saaman baantna. Save hote hi stock automatically kam ho jaata hai,
 * kyunki Remaining = StockIn - Distributions (Inventory.gs mein calculate hota hai).
 */

function checkDistribution(d) {
  required(d, ['beneficiary', 'item', 'unit', 'qty', 'date', 'purpose']);
  if (d.mobile) checkMobile(d.mobile);
  checkPositive(d.qty, 'Quantity');
  checkDate(d.date);
  checkNotFuture(d.date);
}

function api_addDistribution(d) {
  checkDistribution(d);
  const left = stockLeft(d.item, d.unit);
  if (toNumber(d.qty) > left) {
    throw new Error('Stock kam hai. ' + d.item + ' ke sirf ' + left + ' ' + d.unit + ' bache hain.');
  }
  const rec = {
    ID: nextId('DIS'), Beneficiary: String(d.beneficiary).trim(), Mobile: String(d.mobile || '').trim(),
    Item: String(d.item).trim(), Qty: toNumber(d.qty), Unit: String(d.unit).trim(),
    Date: d.date, Purpose: String(d.purpose).trim()
  };
  addRow('Distributions', rec);
  return { distribution: rec, remaining: stockLeft(rec.Item, rec.Unit) };
}

function api_listDistributions(d) {
  return newestFirst(readAll('Distributions').filter(function (x) {
    return inRange(x.Date, d.from, d.to) && (!d.item || x.Item === d.item) && matches(x, d.search);
  }));
}

function api_updateDistribution(d) {
  required(d, ['id']);
  checkDistribution(d);
  const old = readAll('Distributions').find(function (x) { return x.ID === d.id; });
  if (!old) throw new Error('Distribution record nahi mila.');
  const same = itemKey(old.Item, old.Unit) === itemKey(d.item, d.unit);
  const available = stockLeft(d.item, d.unit) + (same ? toNumber(old.Qty) : 0);
  if (toNumber(d.qty) > available) {
    throw new Error('Stock kam hai. Sirf ' + available + ' ' + d.unit + ' available hai.');
  }
  updateById('Distributions', d.id, {
    Beneficiary: d.beneficiary, Mobile: d.mobile || '', Item: d.item, Qty: d.qty,
    Unit: d.unit, Date: d.date, Purpose: d.purpose
  });
  return 'Distribution update ho gaya.';
}

// Delete karne par stock wapas jud jaata hai
function api_deleteDistribution(d) {
  required(d, ['id']);
  deleteById('Distributions', d.id);
  return 'Distribution delete ho gaya. Stock wapas jud gaya.';
}