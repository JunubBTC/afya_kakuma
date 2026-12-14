const allowedRoles = new Set([
  'Facility administrator',
  'Healthcare professional',
  'IT or digital health lead',
  'Program or organization lead',
  'Other',
]);

function sendJson(response, status, payload) {
  response.status(status);
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.json(payload);
}

function cleanText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength
    ? value.trim()
    : null;
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validTime(value) {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validTimeZone(value) {
  if (typeof value !== 'string' || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function validateSubmission(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;

  const submission = {
    name: cleanText(body.name, 120),
    email: cleanText(body.email, 180),
    country: cleanText(body.country, 100),
    phone: cleanText(body.phone, 32),
    facility: cleanText(body.facility, 160),
    role: cleanText(body.role, 80),
    date: body.date,
    time: body.time,
    timeZone: body.timeZone,
    consent: body.consent,
  };
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = typeof submission.phone === 'string' ? submission.phone.replace(/\D/g, '') : '';

  if (!submission.name
    || !submission.email || !emailPattern.test(submission.email)
    || !submission.country
    || !submission.phone || !/^[+()\d\s.-]+$/.test(submission.phone) || phoneDigits.length < 7 || phoneDigits.length > 15
    || !submission.facility
    || !allowedRoles.has(submission.role)
    || !validDate(submission.date)
    || !validTime(submission.time)
    || !validTimeZone(submission.timeZone)
    || submission.consent !== true) {
    return null;
  }

  return {
    name: submission.name,
    email: submission.email,
    country: submission.country,
    phone: submission.phone,
    facility: submission.facility,
    role: submission.role,
    preferredDate: submission.date,
    preferredTime: submission.time,
    timeZone: submission.timeZone,
    consent: true,
  };
}

module.exports = async function demoRequestHandler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return sendJson(response, 405, { error: 'Use POST to submit a demo request.' });
  }

  const origin = request.headers.origin;
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const requestHost = request.headers['x-forwarded-host'] || request.headers.host;
      if (!requestHost || originUrl.host.toLowerCase() !== requestHost.toLowerCase()) {
        return sendJson(response, 403, { error: 'This request is not allowed.' });
      }
    } catch {
      return sendJson(response, 403, { error: 'This request is not allowed.' });
    }
  }

  const contentLength = Number(request.headers['content-length'] || 0);
  if (contentLength > 20_000) {
    return sendJson(response, 413, { error: 'The request is too large.' });
  }

  let body = request.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(response, 400, { error: 'The form data is invalid.' });
    }
  }
  const submission = validateSubmission(body);
  if (!submission) {
    return sendJson(response, 400, { error: 'Please check the required form fields and consent, then try again.' });
  }

  const endpoint = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET;
  if (!endpoint || !secret || secret.length < 32) {
    console.error('Demo request endpoint is not configured');
    return sendJson(response, 503, { error: 'Demo requests are temporarily unavailable. Please try again later.' });
  }

  let endpointUrl;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    console.error('Demo request endpoint configuration is invalid');
    return sendJson(response, 503, { error: 'Demo requests are temporarily unavailable. Please try again later.' });
  }
  if (endpointUrl.protocol !== 'https:' || endpointUrl.hostname !== 'script.google.com' || !endpointUrl.pathname.startsWith('/macros/s/')) {
    console.error('Demo request endpoint configuration is invalid');
    return sendJson(response, 503, { error: 'Demo requests are temporarily unavailable. Please try again later.' });
  }

  try {
    const upstreamResponse = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...submission, secret }),
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    });
    const responseText = await upstreamResponse.text();
    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      result = null;
    }

    if (!upstreamResponse.ok || result?.ok !== true) {
      const knownReasons = new Set([
        'Receiver is not configured',
        'Invalid request body',
        'Unauthorized',
        'Required fields are missing',
        'Could not save request',
      ]);
      const reason = knownReasons.has(result?.error) ? result.error : 'Unexpected Apps Script response';
      console.error('Demo request spreadsheet submission was rejected', {
        status: upstreamResponse.status,
        contentType: upstreamResponse.headers.get('content-type') || 'unknown',
        reason,
      });
      return sendJson(response, 502, { error: 'We could not save your request right now. Please try again shortly.' });
    }

    return sendJson(response, 201, {
      message: 'Thank you. Your demo request has been received. Our team will contact you to confirm a suitable time.',
    });
  } catch (error) {
    console.error('Demo request spreadsheet submission failed:', {
      name: error?.name || 'unknown',
      code: error?.cause?.code || error?.code || 'unknown',
    });
    return sendJson(response, 502, { error: 'We could not save your request right now. Please try again shortly.' });
  }
};
