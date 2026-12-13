function doPost(event) {
  const properties = PropertiesService.getScriptProperties();
  const expectedSecret = properties.getProperty('DEMO_FORM_SHARED_SECRET');
  const spreadsheetId = properties.getProperty('DEMO_REQUESTS_SPREADSHEET_ID');

  if (!expectedSecret || !spreadsheetId) {
    return jsonResponse({ ok: false, error: 'Receiver is not configured' });
  }

  let submission;
  try {
    submission = JSON.parse(event.postData.contents);
  } catch (error) {
    return jsonResponse({ ok: false, error: 'Invalid request body' });
  }

  if (!submission || typeof submission !== 'object' || submission.secret !== expectedSecret) {
    return jsonResponse({ ok: false, error: 'Unauthorized' });
  }

  const requiredFields = ['name', 'email', 'country', 'phone', 'facility', 'role', 'preferredDate', 'preferredTime'];
  if (requiredFields.some((field) => typeof submission[field] !== 'string' || !submission[field].trim())
    || submission.consent !== true) {
    return jsonResponse({ ok: false, error: 'Required fields are missing' });
  }

  try {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      let sheet = spreadsheet.getSheetByName('Demo Requests');
      if (!sheet) sheet = spreadsheet.insertSheet('Demo Requests');

      if (sheet.getLastRow() === 0) {
        sheet.appendRow([
          'Submitted at (UTC)',
          'Full name',
          'Work email',
          'Country',
          'Phone',
          'Healthcare facility',
          'Role',
          'Preferred date',
          'Preferred time',
          'Contact consent',
        ]);
        sheet.setFrozenRows(1);
      }

      sheet.appendRow([
        new Date(),
        safeCell(submission.name),
        safeCell(submission.email),
        safeCell(submission.country),
        safeCell(submission.phone),
        safeCell(submission.facility),
        safeCell(submission.role),
        safeCell(submission.preferredDate),
        safeCell(submission.preferredTime),
        'Yes',
      ]);
    } finally {
      lock.releaseLock();
    }

    return jsonResponse({ ok: true });
  } catch (error) {
    console.error('Demo request row could not be saved', {
      name: error && error.name ? error.name : 'unknown',
      message: String(error && error.message ? error.message : 'unknown').slice(0, 200),
    });
    return jsonResponse({ ok: false, error: 'Could not save request' });
  }
}

function safeCell(value) {
  const cell = String(value).trim();
  return /^[=+\-@]/.test(cell) ? `'${cell}` : cell;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
