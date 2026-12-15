import { createHash } from 'node:crypto';
import { load } from 'cheerio';

export const sourceUrl = 'https://www.tnebltd.gov.in/outages/viewshutdown.xhtml';

export function parsePortal(html) {
  const $ = load(html);
  const form = $('form').filter((_, element) => $(element).find('input[name="javax.faces.ViewState"]').length).first();
  const captcha = form.find('img[src*="captcha"]').attr('src');
  const fields = {};
  form.find('input[type="hidden"]').each((_, el) => { fields[$(el).attr('name')] = $(el).attr('value') ?? ''; });
  const formName = form.attr('name');
  if (formName) fields[formName] = formName;
  return {
    action: form.attr('action'), fields, captcha,
    circle: form.find('select').first().attr('name'),
    captchaField: form.find('input[name$=":cap"]').attr('name'),
    submit: form.find('button[type="submit"]').filter((_, el) => $(el).text().trim() === 'Submit').attr('name'),
  };
}

function normalizeDate(value) {
  const match = value.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  const iso = match ? match[3] + '-' + match[2] + '-' + match[1] : value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !Number.isFinite(Date.parse(iso)) ||
      new Date(iso).toISOString().slice(0, 10) !== iso) throw new Error('Unrecognized shutdown date');
  return iso;
}

export function parseShutdowns(html) {
  const $ = load(html);
  const records = [];
  let recognized = false;
  $('table').each((_, table) => {
    const headers = $(table).find('thead th').map((_, el) => $(el).text().toLowerCase().replace(/\s+/g, ' ').trim()).get();
    if (!headers.length) return;
    const index = {
      circle: headers.findIndex(h => /circle/.test(h)),
      date: headers.findIndex(h => /date/.test(h)),
      areas: headers.findIndex(h => /affected|area/.test(h)),
      start: headers.findIndex(h => /start|from time/.test(h)),
      end: headers.findIndex(h => /end|to time/.test(h)),
      substation: headers.findIndex(h => /sub.?station/.test(h)),
      feeder: headers.findIndex(h => /feeder/.test(h)),
    };
    if ([index.circle, index.date, index.areas, index.start, index.end].some(i => i < 0)) return;
    recognized = true;
    $(table).find('tbody tr').each((_, row) => {
      const cells = $(row).children('td').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get();
      if (cells.length !== headers.length) {
        if (/no records|no shutdown|no outages/i.test(cells.join(' '))) return;
        throw new Error('Unexpected shutdown row structure');
      }
      const record = Object.fromEntries(Object.entries(index).map(([key, i]) => [key, i < 0 ? '' : cells[i]]));
      record.date = normalizeDate(record.date);
      for (const key of ['start', 'end']) {
        const time = record[key].match(/^(\d{1,2})[:.](\d{2})(?::(\d{2}))?(?:\s*([AP]M))?$/i);
        if (!time || Number(time[2]) > 59 || Number(time[3] ?? 0) > 59 ||
            Number(time[1]) > (time[4] ? 12 : 23) || (time[4] && Number(time[1]) < 1)) {
          throw new Error('Unrecognized shutdown time');
        }
      }
      if (!record.areas) throw new Error('Missing affected areas');
      record.id = createHash('sha256').update(JSON.stringify(record)).digest('hex').slice(0, 20);
      records.push({ ...record, sourceUrl });
    });
  });
  if (!recognized) throw new Error('Portal returned no recognized shutdown table; verification or parser update required');
  return [...new Map(records.map(record => [record.id, record])).values()];
}
