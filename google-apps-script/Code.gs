const FIELD_IDS = [
  'nameKh', 'nameEn', 'gender', 'ethnicity', 'nationality', 'religion',
  'dobDay', 'dobMonth', 'dobYear', 'maritalSingle', 'maritalFamily',
  'pobVillage', 'pobCommune', 'pobDistrict', 'pobProvince',
  'occupation', 'nationalId', 'phone', 'address', 'ayStart', 'ayEnd',
  'faculty', 'major', 'lvlBachelor', 'lvlAssociate', 'lvlShort',
  'attApp', 'attCv', 'attId', 'sigDay', 'sigMonth', 'sigYear'
];

const CHECKBOX_IDS = new Set([
  'maritalSingle', 'maritalFamily', 'lvlBachelor', 'lvlAssociate', 'lvlShort',
  'attApp', 'attCv', 'attId'
]);
const SHEET_NAME = 'Submissions';
const MAX_PAYLOAD_LENGTH = 20000;

function doGet() {
  return HtmlService.createHtmlOutput('Registration submission endpoint is ready.');
}

function authorizeSpreadsheetAccess() {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!spreadsheetId) throw new Error('Set the SPREADSHEET_ID script property first.');
  return SpreadsheetApp.openById(spreadsheetId).getName();
}

function doPost(e) {
  const requestId = e && e.parameter ? String(e.parameter.requestId || '') : '';
  let response = {
    type: 'registration-submit-result',
    requestId,
    ok: false,
    message: 'ផ្ញើមិនបានសម្រេច។ សូមព្យាយាមម្ដងទៀត។'
  };

  try {
    const rawPayload = e && e.parameter ? e.parameter.payload : '';
    if (!rawPayload) {
      response.message = 'មិនទទួលបានទិន្នន័យ។ សូមផ្ញើតាមប៊ូតុងក្នុងគេហទំព័រ។';
      throw new Error('Missing submission payload. Submit through the website, not the editor.');
    }
    if (typeof rawPayload !== 'string' || rawPayload.length > MAX_PAYLOAD_LENGTH) {
      throw new Error('Invalid or oversized submission.');
    }

    const fields = validateSubmission(JSON.parse(rawPayload));
    appendSubmission(fields);
    response = {
      type: 'registration-submit-result',
      requestId,
      ok: true,
      message: 'បានផ្ញើពាក្យសុំដោយជោគជ័យ។'
    };
  } catch (error) {
    console.error(error);
  }

  const message = JSON.stringify(response).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput(
    '<!doctype html><html><body><script>window.top.postMessage(' +
      message + ', "*");</script></body></html>'
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function validateSubmission(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Submission must be an object.');
  }

  return FIELD_IDS.map(id => {
    if (!Object.prototype.hasOwnProperty.call(input, id)) {
      throw new Error('Missing field: ' + id);
    }

    const value = input[id];
    if (CHECKBOX_IDS.has(id)) {
      if (typeof value !== 'boolean') throw new Error('Invalid checkbox: ' + id);
      return value;
    }
    if (typeof value !== 'string' || value.length > 1000) {
      throw new Error('Invalid field: ' + id);
    }
    return /^\s*[=+\-@]/.test(value) ? "'" + value : value;
  });
}

function appendSubmission(values) {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!spreadsheetId) throw new Error('Set the SPREADSHEET_ID script property.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
    const headers = ['Submitted at'].concat(FIELD_IDS);
    if (sheet.getMaxColumns() < headers.length) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
    }
    const lastRow = sheet.getLastRow();

    if (lastRow === 0) {
      sheet.appendRow(headers);
    } else {
      const existingHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
      if (existingHeaders.join('\u0000') !== headers.join('\u0000')) {
        throw new Error('The Submissions sheet headers do not match.');
      }
    }

    sheet.appendRow([new Date()].concat(values));
  } finally {
    lock.releaseLock();
  }
}
