/**
 * Utils.gs - Chhote helper functions jo baaki saari files use karengi.
 * Sabhi cells text ('@') format mein save hote hain, taaki dates aur
 * mobile numbers Google Sheets kharab na kare.
 */

function getSheet(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" nahi mili. Pehle setupDatabase() chalao.');
  return sh;
}

// Poori sheet ko objects ki list ki tarah padho: [{DonorID:'DON-0001', Name:'..'}, ...]
function readAll(name) {
  const values = getSheet(name).getDataRange().getDisplayValues();
  const headers = values[0];
  return values.slice(1)
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) {
      const o = {};
      headers.forEach(function (h, i) { o[h] = r[i]; });
      return o;
    });
}

function getHeaders(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
}

// Nayi row jodo
function addRow(name, obj) {
  const sh = getSheet(name);
  const headers = getHeaders(sh);
  const range = sh.getRange(sh.getLastRow() + 1, 1, 1, headers.length);
  range.setNumberFormat('@');
  range.setValues([headers.map(function (h) { return obj[h] === undefined ? '' : String(obj[h]); })]);
  return obj;
}

// Pehle column (ID) se row dhundo (row number lautata hai, na mile to 0)
function findRowById(sh, id) {
  const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getDisplayValues();
  for (let i = 1; i < ids.length; i++) {
    if (ids[i][0] === String(id)) return i + 1;
  }
  return 0;
}

// Sirf bheje gaye fields badlo
function updateById(name, id, changes) {
  const sh = getSheet(name);
  const row = findRowById(sh, id);
  if (!row) throw new Error('Record nahi mila: ' + id);
  const headers = getHeaders(sh);
  headers.forEach(function (h, i) {
    if (changes[h] !== undefined) {
      const cell = sh.getRange(row, i + 1);
      cell.setNumberFormat('@');
      cell.setValue(String(changes[h]));
    }
  });
}

function deleteById(name, id) {
  const sh = getSheet(name);
  const row = findRowById(sh, id);
  if (!row) throw new Error('Record nahi mila: ' + id);
  sh.deleteRow(row);
}

// Automatic ID: nextId('DON') -> DON-0001, DON-0002 ...
function nextId(prefix, startFrom) {
  const props = PropertiesService.getScriptProperties();
  const key = 'counter_' + prefix;
  const n = Number(props.getProperty(key) || (startFrom || 1) - 1) + 1;
  props.setProperty(key, String(n));
  return prefix + '-' + ('0000' + n).slice(-4);
}

function today() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function toNumber(v) {
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

// ---------- Validation ----------
function required(data, fields) {
  fields.forEach(function (f) {
    if (data[f] === undefined || data[f] === null || String(data[f]).trim() === '') {
      throw new Error('"' + f + '" bharna zaroori hai.');
    }
  });
}

function checkMobile(m) {
  if (!/^[6-9]\d{9}$/.test(String(m).trim())) throw new Error('Mobile number 10 digit ka hona chahiye.');
}

function checkEmail(e) {
  if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e).trim())) throw new Error('Email sahi nahi hai.');
}

function checkPositive(v, label) {
  if (!(Number(v) > 0)) throw new Error((label || 'Value') + ' 0 se zyada honi chahiye.');
}

function checkDate(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d))) throw new Error('Date sahi format (YYYY-MM-DD) mein do.');
}

// ---------- Password ----------
function hashPassword(password) {
  const salt = PropertiesService.getScriptProperties().getProperty('SALT') || '';
  return Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + password)
  );
}