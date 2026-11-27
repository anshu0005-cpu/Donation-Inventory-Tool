
/**
 * Reports.gs
 * Dashboard summary + daily/monthly/yearly reports.
 */

// ================= DASHBOARD =================

function api_getDashboard(d) {
  const money = readAll('MoneyDonations');
  const material = readAll('MaterialDonations');
  const expenses = readAll('Expenses');
  const donors = readAll('Donors');
  const distributions = readAll('Distributions');
  const inventory = getStock();

  const totals = moneyTotals();

  const categoryStock = {};
  inventory.forEach(function (item) {
    const category = item.Category || 'Other';

    if (!categoryStock[category]) {
      categoryStock[category] = {
        category: category,
        received: 0,
        used: 0,
        remaining: 0
      };
    }

    categoryStock[category].received += item.Received;
    categoryStock[category].used += item.Used;
    categoryStock[category].remaining += item.Remaining;
  });

  return {
    money: {
      totalReceived: totals.donations,
      totalSpent: totals.expenses,
      balance: totals.remaining
    },

    counts: {
      donors: donors.length,
      moneyDonations: money.length,
      materialDonations: material.length,
      distributions: distributions.length,
      expenses: expenses.length
    },

    inventory: {
      totalItems: inventory.length,
      lowStockCount: inventory.filter(function (x) {
        return x.Low;
      }).length,
      items: inventory
    },

    categoryStock: Object.keys(categoryStock).map(function (key) {
      return categoryStock[key];
    }),

    recentMoneyDonations: newestFirst(money.slice()).slice(0, 5),
    recentMaterialDonations: newestFirst(material.slice()).slice(0, 5),
    recentDistributions: newestFirst(distributions.slice()).slice(0, 5),
    recentExpenses: newestFirst(expenses.slice(), 'ExpenseID').slice(0, 5)
  };
}


// ================= REPORTS =================

function api_getReport(d) {
  required(d, ['type']);

  const type = String(d.type).toLowerCase();

  const from = d.from || '';
  const to = d.to || '';

  function filterDates(list) {
    return list.filter(function (x) {
      return inRange(x.Date, from, to);
    });
  }

  let rows = [];
  let totals = {};

  if (type === 'money') {
    rows = filterDates(readAll('MoneyDonations'));

    totals.totalAmount = rows.reduce(function (sum, x) {
      return sum + toNumber(x.Amount);
    }, 0);

    totals.count = rows.length;
  }

  else if (type === 'material') {
    rows = filterDates(readAll('MaterialDonations'));

    totals.totalQuantity = rows.reduce(function (sum, x) {
      return sum + toNumber(x.Qty);
    }, 0);

    totals.count = rows.length;
  }

  else if (type === 'distribution') {
    rows = filterDates(readAll('Distributions'));

    totals.totalQuantity = rows.reduce(function (sum, x) {
      return sum + toNumber(x.Qty);
    }, 0);

    totals.count = rows.length;
  }

  else if (type === 'expenses') {
    rows = filterDates(readAll('Expenses'));

    totals.totalAmount = rows.reduce(function (sum, x) {
      return sum + toNumber(x.Amount);
    }, 0);

    totals.count = rows.length;
  }

  else if (type === 'donors') {
    rows = readAll('Donors');

    totals.count = rows.length;
  }

  else if (type === 'inventory') {
    rows = getStock();

    totals.totalItems = rows.length;
    totals.lowStockCount = rows.filter(function (x) {
      return x.Low;
    }).length;
  }

  else {
    throw new Error(
      'Invalid report type. Use money, material, distribution, expenses, donors or inventory.'
    );
  }

  if (d.search) {
    rows = rows.filter(function (x) {
      return matches(x, d.search);
    });
  }

  return {
    type: type,
    from: from,
    to: to,
    totals: totals,
    rows: rows
  };
}


// ================= PERIOD SUMMARY =================

// Daily, monthly or yearly summary of money donations and expenses.

function api_getPeriodSummary(d) {
  required(d, ['period']);

  const period = String(d.period).toLowerCase();

  if (['daily', 'monthly', 'yearly'].indexOf(period) === -1) {
    throw new Error('Period daily, monthly ya yearly hona chahiye.');
  }

  const money = readAll('MoneyDonations');
  const expenses = readAll('Expenses');

  const summary = {};

  function getKey(date) {
    if (period === 'daily') return date;
    if (period === 'monthly') return date.substring(0, 7);
    return date.substring(0, 4);
  }

  function addRecord(list, field) {
    list.forEach(function (record) {
      if (!record.Date) return;

      const key = getKey(record.Date);

      if (!summary[key]) {
        summary[key] = {
          period: key,
          donations: 0,
          expenses: 0,
          balance: 0
        };
      }

      summary[key][field] += field === 'donations'
        ? toNumber(record.Amount)
        : toNumber(record.Amount);
    });
  }

  addRecord(money, 'donations');
  addRecord(expenses, 'expenses');

  const result = Object.keys(summary).sort().map(function (key) {
    const item = summary[key];
    item.balance = item.donations - item.expenses;
    return item;
  });

  return result;
}
