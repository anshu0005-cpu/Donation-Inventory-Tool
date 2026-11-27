/**
 * Donors.gs - Donor add / list / history / edit / delete.
 */

function createDonor(d) {
  required(d, ['name', 'mobile']);
  checkMobile(d.mobile);
  checkEmail(d.email);
  const rec = {
    DonorID: nextId('DON'),
    Name: String(d.name).trim(),
    Mobile: String(d.mobile).trim(),
    Email: String(d.email || '').trim(),
    Address: String(d.address || '').trim(),
    CreatedOn: today()
  };
  addRow('Donors', rec);
  return rec;
}

// Donation form ke liye: donorId diya ho to wahi donor, warna mobile se dhundo, warna naya banao
function getOrCreateDonor(d) {
  const donors = readAll('Donors');
  if (d.donorId) {
    const found = donors.find(function (x) { return x.DonorID === d.donorId; });
    if (!found) throw new Error('Donor nahi mila: ' + d.donorId);
    return found;
  }
  required(d, ['donorName', 'mobile']);
  checkMobile(d.mobile);
  const byMobile = donors.find(function (x) { return x.Mobile === String(d.mobile).trim(); });
  if (byMobile) return byMobile;
  return createDonor({ name: d.donorName, mobile: d.mobile, email: d.email, address: d.address });
}

function api_addDonor(d) {
  required(d, ['mobile']);
  if (readAll('Donors').some(function (x) { return x.Mobile === String(d.mobile).trim(); })) {
    throw new Error('Is mobile number ka donor pehle se maujood hai.');
  }
  return createDonor(d);
}

function api_listDonors(d) {
  const money = readAll('MoneyDonations');
  const material = readAll('MaterialDonations');
  return readAll('Donors')
    .map(function (x) {
      x.TotalMoney = money.filter(function (m) { return m.DonorID === x.DonorID; })
        .reduce(function (s, m) { return s + toNumber(m.Amount); }, 0);
      x.MaterialCount = material.filter(function (m) { return m.DonorID === x.DonorID; }).length;
      return x;
    })
    .filter(function (x) { return matches(x, d.search); })
    .sort(function (a, b) { return b.DonorID.localeCompare(a.DonorID); });
}

// Donor : donation history
function api_getDonor(d) {
  required(d, ['id']);
  const donor = readAll('Donors').find(function (x) { return x.DonorID === d.id; });
  if (!donor) throw new Error('Donor nahi mila.');
  const money = newestFirst(readAll('MoneyDonations').filter(function (m) { return m.DonorID === d.id; }));
  const material = newestFirst(readAll('MaterialDonations').filter(function (m) { return m.DonorID === d.id; }));
  return {
    donor: donor, money: money, material: material,
    totalMoney: money.reduce(function (s, m) { return s + toNumber(m.Amount); }, 0)
  };
}

function api_updateDonor(d) {
  required(d, ['id', 'name', 'mobile']);
  checkMobile(d.mobile);
  checkEmail(d.email);
  const donors = readAll('Donors');
  if (!donors.some(function (x) { return x.DonorID === d.id; })) throw new Error('Donor nahi mila.');
  if (donors.some(function (x) { return x.DonorID !== d.id && x.Mobile === String(d.mobile).trim(); })) {
    throw new Error('Ye mobile number kisi aur donor ka hai.');
  }
  const name = String(d.name).trim(), mobile = String(d.mobile).trim();
  updateById('Donors', d.id, { Name: name, Mobile: mobile, Email: d.email || '', Address: d.address || '' });

  // Donation records new name / mobile 
  readAll('MoneyDonations').filter(function (m) { return m.DonorID === d.id; })
    .forEach(function (m) { updateById('MoneyDonations', m.ID, { DonorName: name }); });
  readAll('MaterialDonations').filter(function (m) { return m.DonorID === d.id; })
    .forEach(function (m) { updateById('MaterialDonations', m.ID, { DonorName: name, Mobile: mobile }); });
  return 'Donor update ho gaya.';
}

function api_deleteDonor(d) {
  required(d, ['id']);
  const hasMoney = readAll('MoneyDonations').some(function (m) { return m.DonorID === d.id; });
  const hasMaterial = readAll('MaterialDonations').some(function (m) { return m.DonorID === d.id; });
  if (hasMoney || hasMaterial) {
    throw new Error('Is donor ki donations record mein hain, isliye delete nahi ho sakta. Pehle unki donations delete karo.');
  }
  deleteById('Donors', d.id);
  return 'Donor delete ho gaya.';
}