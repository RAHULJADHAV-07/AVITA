/**
 * AVITA contact form -> Google Sheet.
 *
 * Paste this file into the sheet's Extensions > Apps Script editor, then
 * Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * Copy the "/exec" URL into SHEET_ENDPOINT in src/components/website.tsx.
 */
const SHEET_NAME = "Enquiries";
const HEADERS = ["Submitted at", "Name", "Email", "Subject", "How they found us", "Project brief", "Page"];
const FIELDS = ["name", "email", "subject", "source", "brief", "page"];

function doPost(e) {
  const params = (e && e.parameter) || {};
  // Hidden "website" field: people never fill it, spam bots usually do.
  if (params.website) return reply({ ok: true });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    }
    sheet.appendRow([new Date()].concat(FIELDS.map(name => clean(params[name]))));
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Visiting the URL in a browser shows this, which confirms the deployment is live.
function doGet() {
  return reply({ ok: true, message: "AVITA enquiry endpoint is running." });
}

// Trims long input and stops text starting with = + - @ from running as a formula.
function clean(value) {
  const text = String(value || "").trim().slice(0, 6000);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
