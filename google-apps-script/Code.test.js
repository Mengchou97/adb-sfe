const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scriptPath = path.join(__dirname, 'Code.gs');
const htmlPath = path.join(__dirname, '..', 'registration.html');
const source = fs.readFileSync(scriptPath, 'utf8') +
  '\nglobalThis.testApi = { FIELD_IDS, CHECKBOX_IDS, validateSubmission, doPost };';
const context = {
  console: { error() {} },
  HtmlService: {
    XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
    createHtmlOutput(content) {
      return { content, setXFrameOptionsMode() { return this; } };
    }
  }
};
vm.runInNewContext(source, context);

const { FIELD_IDS, CHECKBOX_IDS, validateSubmission, doPost } = context.testApi;
const html = fs.readFileSync(htmlPath, 'utf8');
const submission = Object.fromEntries(
  FIELD_IDS.map(id => [id, CHECKBOX_IDS.has(id) ? false : 'valid'])
);

for (const id of FIELD_IDS) {
  assert.equal((html.match(new RegExp(`\\bid="${id}"`, 'g')) || []).length, 1, id);
}

submission.nameEn = '=IMPORTXML("https://example.invalid", "data")';
const values = validateSubmission(submission);
assert.equal(values[FIELD_IDS.indexOf('nameEn')], "'=IMPORTXML(\"https://example.invalid\", \"data\")");
assert.throws(
  () => validateSubmission({ ...submission, lvlShort: 'false' }),
  /Invalid checkbox/
);
assert.throws(
  () => validateSubmission({ ...submission, address: 'x'.repeat(1001) }),
  /Invalid field/
);

const missingPayload = doPost({ parameter: { requestId: 'test', payload: '' } });
assert.match(missingPayload.content, /មិនទទួលបានទិន្នន័យ/);
