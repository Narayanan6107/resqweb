import { parsePortal, parseShutdowns, sourceUrl } from './portal.js';

export async function collectShutdowns() {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model) throw new Error('Configure GEMINI_API_KEY and GEMINI_MODEL on the backend to enable automatic collection.');
  const cookies = new Map();
  async function request(url, options = {}, redirects = 0) {
    const target = new URL(url, sourceUrl);
    if (target.origin !== new URL(sourceUrl).origin) throw new Error('Unexpected portal redirect');
    const response = await fetch(target, {
      ...options, redirect: 'manual', signal: AbortSignal.timeout(30000),
      headers: { 'User-Agent': 'GridResQ schedule collector', Cookie: [...cookies].map(([k,v]) => k + '=' + v).join('; '), ...options.headers },
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0];
      cookies.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1));
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (redirects >= 4) throw new Error('Too many portal redirects');
      const location = response.headers.get('location');
      if (!location) throw new Error('Portal redirect has no location');
      const redirected = new URL(location, target);
      return request(redirected, [307, 308].includes(response.status) ? options : {}, redirects + 1);
    }
    if (!response.ok) throw new Error('TNPDCL returned HTTP ' + response.status);
    return response;
  }
  const page = await request(sourceUrl);
  const html = await page.text();
  const form = parsePortal(html);
  if (!form.captcha || !form.circle || !form.captchaField || !form.submit || !form.action) throw new Error('Portal form changed; collector needs an update.');
  const image = await request(form.captcha);
  const mimeType = image.headers.get('content-type')?.split(';')[0];
  if (!mimeType?.startsWith('image/')) throw new Error('Portal verification image is unavailable');
  const bytes = await image.arrayBuffer();
  if (bytes.byteLength > 1000000) throw new Error('Unexpected verification image size');
  const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      contents: [{ parts: [
        { text: 'Transcribe the characters in this verification image exactly. Return only the characters, without punctuation or explanation.' },
        { inline_data: { mime_type: mimeType, data: Buffer.from(bytes).toString('base64') } },
      ] }],
      generationConfig: { temperature: 0, maxOutputTokens: 100 },
    }),
  });
  if (!result.ok) throw new Error('Image reader returned HTTP ' + result.status);
  const data = await result.json();
  const answer = data.candidates?.[0]?.content?.parts?.map(part => part.text ?? '').join('').trim();
  if (!/^[a-zA-Z0-9]{4,6}$/.test(answer ?? '')) throw new Error('Image reader did not return a valid verification code');
  const body = new FormData();
  for (const [name, value] of Object.entries(form.fields)) body.set(name, value);
  body.set(form.circle, 'A');
  body.set(form.captchaField, answer);
  body.set(form.submit, form.submit);
  const response = await request(form.action, { method: 'POST', body });
  return parseShutdowns(await response.text());
}
