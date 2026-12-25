/**
 * Backend for the deployed site. Paste into Extensions > Apps Script inside a
 * Google Sheet on your PERSONAL account, run setup() once, then deploy as a web app.
 * Mirrors the rules in server.py.
 */
const FIELDS = ['phone', 'firstName', 'lastName', 'guestType', 'attending', 'count', 'stay',
  'travelPlan', 'travel', 'arrivalDate', 'arrivalTime', 'note', 'submitted'];

function setup() {
  const book = SpreadsheetApp.getActive();
  const sheet = book.getSheetByName('Responses') || book.insertSheet('Responses');
  sheet.getRange(1, 1, 1, FIELDS.length).setValues([FIELDS]).setFontWeight('bold');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let result;
  try {
    lock.waitLock(20000);
    if (e.postData.contents.length > 10000) throw new Error('too large');
    result = handle(JSON.parse(e.postData.contents));
  } catch (err) {
    console.error(err);
    result = fail('Something went wrong. Please try again.');
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function handle(body) {
  if (body.hp_check) return { ok: true }; // hidden field that only bots fill in

  const sheet = SpreadsheetApp.getActive().getSheetByName('Responses');
  const rows = sheet.getDataRange().getDisplayValues().slice(1);
  const phone = phoneKey(body.phone);
  const first = clean(body.firstName, 60);
  const index = rows.findIndex(function (r) { return r[0] === phone; });
  const samePerson = index !== -1 && rows[index][1].toLowerCase() === first.toLowerCase();

  if (body.action === 'lookup') {
    // Earlier answers are only shown when both the number and first name match.
    if (!phone || !samePerson) return { ok: true, reply: null };
    const reply = {};
    FIELDS.forEach(function (field, i) { reply[field] = rows[index][i]; });
    return { ok: true, reply: reply };
  }

  const last = clean(body.lastName, 60);
  if (!first || !last) return fail('Please tell us your first and last name.');
  if (!phone) return fail('Please enter a phone number with at least 10 digits.');
  if (index !== -1 && !samePerson) return fail('That number already has a reply under a different first name.');
  if (['bachelor', 'family'].indexOf(body.guestType) === -1) return fail('Please choose Bachelor or Family.');
  if (['yes', 'no'].indexOf(body.attending) === -1) return fail("Please tell us whether you're coming.");

  let count = '', stay = '', plan = '', travel = '', date = '', time = '';
  if (body.attending === 'yes') {
    count = body.guestType === 'bachelor' ? '1' : String(body.count);
    if (['1', '2', '3', '4'].indexOf(count) === -1) return fail('Please choose how many are coming.');
    stay = body.stay;
    if (['yes', 'no'].indexOf(stay) === -1) return fail('Please tell us whether you need a stay.');
    plan = body.travelPlan;
    if (['planned', 'later'].indexOf(plan) === -1) return fail('Have you planned your travel yet?');
    if (plan === 'planned') {
      travel = body.travel;
      if (['road', 'flight', 'train'].indexOf(travel) === -1) return fail("Please tell us how you're getting here.");
      date = clean(body.arrivalDate, 10);
      time = clean(body.arrivalTime, 5);
      if (!date || !time) return fail("Please tell us when you'll arrive.");
    }
  }

  // One reply per phone number: a second submission replaces the first.
  const row = [phone, first, last, body.guestType, body.attending, count, stay, plan, travel, date, time,
    clean(body.note, 1000), new Date().toISOString()];
  const line = index === -1 ? sheet.getLastRow() + 1 : index + 2;
  sheet.getRange(line, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  return { ok: true };
}

/** The last ten digits identify a guest, however the number was typed. */
function phoneKey(value) {
  const digits = String(value || '').replace(/[^0-9]/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

/** Trim, and stop guest text being read as a spreadsheet formula. */
function clean(value, limit) {
  const text = String(value || '').trim().slice(0, limit);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function fail(message) {
  return { ok: false, error: message };
}
