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

  const requiredFields = ['name', 'email', 'country', 'phone', 'facility', 'role', 'preferredDate', 'preferredTime', 'timeZone'];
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

      const headers = [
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
        'Preferred time zone',
        'Request status',
      ];
      let existingHeaders;
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(headers);
        sheet.setFrozenRows(1);
        existingHeaders = headers;
      } else {
        existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
        const missingHeaders = headers.filter((header) => !existingHeaders.includes(header));
        if (missingHeaders.length > 0) {
          sheet.getRange(1, existingHeaders.length + 1, 1, missingHeaders.length).setValues([missingHeaders]);
          existingHeaders.push(...missingHeaders);
        }
      }

      const valuesByHeader = {
        'Submitted at (UTC)': new Date(),
        'Full name': safeCell(submission.name),
        'Work email': safeCell(submission.email),
        'Country': safeCell(submission.country),
        'Phone': safeCell(submission.phone),
        'Healthcare facility': safeCell(submission.facility),
        'Role': safeCell(submission.role),
        'Preferred date': safeCell(submission.preferredDate),
        'Preferred time': safeCell(submission.preferredTime),
        'Contact consent': 'Yes',
        'Preferred time zone': safeCell(submission.timeZone),
        'Request status': 'Pending review',
      };
      sheet.appendRow(existingHeaders.map((header) => valuesByHeader[header] || ''));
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
