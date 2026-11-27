/**
 * Helpers.gs - Search, date filter, sorting aur config padhne ke helpers.
 */

function getConfig(key, defaultValue) {
  const row = readAll('Config').find(function (r) { return r.Key === key; });
  return row ? row.Value : defaultValue;
}

// Record ki kisi bhi value mein search text mile to true
function matches(rec, text) {
  return !text || JSON.stringify(rec).toLowerCase().indexOf(String(text).toLowerCase()) > -1;
}

function inRange(date, from, to) {
  return (!from || date >= from) && (!to || date <= to);
}

// Nayi entries pehle (Date ke hisaab se, phir ID ke hisaab se)
function newestFirst(list, idField) {
  const id = idField || 'ID';
  return list.sort(function (a, b) {
    return b.Date.localeCompare(a.Date) || b[id].localeCompare(a[id]);
  });
}

function checkNotFuture(date) {
  if (date > today()) throw new Error('Date aaj se aage ki nahi ho sakti.');
}
