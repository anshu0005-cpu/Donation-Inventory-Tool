/**
 * Setup.gs - Ek baar run karne wali setup functions.
 * 1) setupDatabase()  -> saari sheet tabs bana deta hai
 * 2) createAdmin()    -> admin user bana deta hai
 * 3) testLogin()      -> check karta hai ki login chal raha hai
 */

// ====== YAHAN APNA ADMIN USERNAME / PASSWORD LIKHO ======
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'Anshu@2425'; // createAdmin chalane ke baad ise hata do
// =========================================================

const SHEETS = {
  Donors:            ['DonorID', 'Name', 'Mobile', 'Email', 'Address', 'CreatedOn'],
  MoneyDonations:    ['ID', 'DonorID', 'DonorName', 'Amount', 'Date', 'Method', 'TransactionID', 'ReceiptNo'],
  MaterialDonations: ['ID', 'DonorID', 'DonorName', 'Mobile', 'Item', 'Category', 'Qty', 'Unit', 'Date'],
  StockIn:           ['ID', 'Item', 'Category', 'Unit', 'Qty', 'Date', 'Source', 'RefID'],
  Distributions:     ['ID', 'Beneficiary', 'Mobile', 'Item', 'Qty', 'Unit', 'Date', 'Purpose'],
  Expenses:          ['ExpenseID', 'Amount', 'Category', 'Description', 'Date', 'LinkedStockID'],
  Users:             ['Username', 'PasswordHash', 'Role'],
  Config:            ['Key', 'Value']
};

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(SHEETS).forEach(function (name) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      const headers = SHEETS[name];
      sh.appendRow(headers);
      sh.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold').setBackground('#1B6B45').setFontColor('#FFFFFF');
      sh.setFrozenRows(1);
    }
  });

  // Khaali default "Sheet1" hata do
  const first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);

  // Default settings
  const cfg = ss.getSheetByName('Config');
  if (cfg.getLastRow() === 1) {
    cfg.appendRow(['OrgName', 'Donate & Track']);
    cfg.appendRow(['LowStockLimit', '10']);
  }
  Logger.log('Database tayyar hai!');
}

function createAdmin() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SALT')) props.setProperty('SALT', Utilities.getUuid());

  const hash = hashPassword(ADMIN_PASSWORD);
  const existing = readAll('Users').find(function (u) { return u.Username === ADMIN_USERNAME; });

  if (existing) {
    updateById('Users', ADMIN_USERNAME, { PasswordHash: hash });
    Logger.log('Admin ka password update ho gaya.');
  } else {
    addRow('Users', { Username: ADMIN_USERNAME, PasswordHash: hash, Role: 'admin' });
    Logger.log('Admin user ban gaya.');
  }
}

function testLogin() {
  const res = handleRequest({ action: 'login', data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD } });
  Logger.log(JSON.stringify(res));
}
