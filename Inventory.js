/**
 * Inventory.gs - Stock hamesha calculate hota hai (kabhi haath se type nahi hota):
 * Remaining = StockIn ka total - Distributions ka total
 * Har item + unit ka alag stock hai (jaise "Rice kg").
 */

const CATEGORIES = ['Food', 'Clothes', 'Books', 'Stationery', 'Medicines', 'Other'];

function itemKey(item, unit) {
  return String(item).trim().toLowerCase() + '|' + String(unit).trim().toLowerCase();
}

function getStock() {
  const map = {};
  readAll('StockIn').forEach(function (s) {
    const k = itemKey(s.Item, s.Unit);
    if (!map[k]) map[k] = { Item: s.Item.trim(), Category: s.Category, Unit: s.Unit.trim(), Received: 0, Used: 0 };
    map[k].Received += toNumber(s.Qty);
  });
  readAll('Distributions').forEach(function (x) {
    const k = itemKey(x.Item, x.Unit);
    if (map[k]) map[k].Used += toNumber(x.Qty);
  });
  const limit = toNumber(getConfig('LowStockLimit', 10));
  return Object.keys(map).map(function (k) {
    const s = map[k];
    s.Remaining = Math.round((s.Received - s.Used) * 1000) / 1000;
    s.Low = s.Remaining <= limit;
    return s;
  }).sort(function (a, b) { return a.Item.localeCompare(b.Item); });
}

function stockLeft(item, unit) {
  const k = itemKey(item, unit);
  const found = getStock().find(function (s) { return itemKey(s.Item, s.Unit) === k; });
  return found ? found.Remaining : 0;
}

// Stock mein maal jodo (donation ya purchase se). StockIn ID lautata hai.
function addStockIn(item, category, unit, qty, date, source, refId) {
  const id = nextId('STK');
  addRow('StockIn', {
    ID: id, Item: String(item).trim(), Category: category, Unit: String(unit).trim(),
    Qty: qty, Date: date, Source: source, RefID: refId
  });
  return id;
}

// Received wali entry badalne / hatane se stock minus na ho jaye
// o = purani {item, unit, qty}, n = nayi {item, unit, qty} (delete ke liye qty: 0)
function checkStockChange(o, n) {
  const same = itemKey(o.item, o.unit) === itemKey(n.item, n.unit);
  const left = stockLeft(o.item, o.unit) - toNumber(o.qty) + (same ? toNumber(n.qty) : 0);
  if (left < 0) {
    throw new Error('Is badlav se stock minus ho jayega, kyunki is item ka kuch maal pehle hi distribute ho chuka hai.');
  }
}
function api_getInventory(d)
 {
  const items = getStock().filter(function (s) {
    return (!d.category || s.Category === d.category) && matches(s, d.search);
  });
  return {
    items: items,
    lowStockLimit: toNumber(getConfig('LowStockLimit', 10)),
    lowCount: items.filter(function (s) { return s.Low; }).length
  };
}

function api_setLowStockLimit(d) {
  checkPositive(d.limit, 'Limit');
  updateById('Config', 'LowStockLimit', { Value: d.limit });
  return 'Low stock limit save ho gayi.';
}

// Dropdown ke liye: abhi stock mein kaun se items hain
function api_getItemList() {
  return { categories: CATEGORIES, items: getStock() };
}
