/**
 * HTML parsers for live Vietnam retail fuel price tables (Petrolimex standard).
 */

const FUEL_MAPPINGS = [
  {
    match: /ron\s*95.*(?:v|mức\s*5|-v)/i,
    id: 'ron95-v',
    name: 'Xăng E10 RON 95-V',
    shortName: 'RON 95-V',
    category: 'gasoline'
  },
  {
    match: /ron\s*95.*(?:iii|mức\s*3|-iii)/i,
    id: 'ron95-iii',
    name: 'Xăng E10 RON 95-III',
    shortName: 'RON 95-III',
    category: 'gasoline'
  },
  {
    match: /ron\s*95/i,
    id: 'ron95-iii',
    name: 'Xăng RON 95-III',
    shortName: 'RON 95-III',
    category: 'gasoline'
  },
  {
    match: /e5\s*ron\s*92|ron\s*92/i,
    id: 'e5-ron92',
    name: 'Xăng E5 RON 92-II',
    shortName: 'E5 RON 92',
    category: 'gasoline'
  },
  {
    match: /0[,.]001s/i,
    id: 'do-0001s',
    name: 'Dầu DO 0,001S-V',
    shortName: 'DO 0,001S',
    category: 'diesel'
  },
  {
    match: /0[,.]05s/i,
    id: 'do-005s',
    name: 'Dầu DO 0,05S-II',
    shortName: 'DO 0,05S',
    category: 'diesel'
  },
  {
    match: /dầu\s*hỏa|2-k/i,
    id: 'kerosene',
    name: 'Dầu hỏa 2-K',
    shortName: 'Dầu hỏa',
    category: 'kerosene'
  }
];

const PREFERRED_ORDER = ['ron95-v', 'ron95-iii', 'e5-ron92', 'do-0001s', 'do-005s', 'kerosene'];

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses Vietnamese formatted integers like "18,390", "18.390", "-1,560", "+200".
 * Returns null if the input does not contain a valid integer.
 */
export function parseVnNumber(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.round(raw);
  }
  const cleaned = String(raw || '').replace(/[^\d+-]/g, '');
  if (!cleaned || cleaned === '+' || cleaned === '-') {
    return null;
  }
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Normalizes a raw fuel product label to canonical ID, display name, and category.
 */
export function normalizeFuelItem(rawName) {
  const clean = stripTags(rawName);
  for (const mapping of FUEL_MAPPINGS) {
    if (mapping.match.test(clean)) {
      return {
        id: mapping.id,
        name: mapping.name,
        shortName: mapping.shortName,
        category: mapping.category
      };
    }
  }
  return null;
}

function extractTableRows(tableHtml) {
  const rows = [];
  const trMatches = tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const trMatch of trMatches) {
    const cells = [];
    const cellMatches = trMatch[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi);
    for (const cellMatch of cellMatches) {
      cells.push(stripTags(cellMatch[1]));
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }
  return rows;
}

function sortCanonicalItems(items) {
  const seen = new Set();
  const deduped = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      deduped.push(item);
    }
  }
  return deduped.sort((a, b) => {
    const ia = PREFERRED_ORDER.indexOf(a.id);
    const ib = PREFERRED_ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

function extractEffectiveLabel(html) {
  const dateMatch = html.match(/(\d{1,2}h\d{0,2}|\d{1,2}:\d{2})?\s*(?:ngày\s*)?(\d{1,2}\/\d{1,2}\/\d{4})/i);
  if (dateMatch) {
    const timePart = dateMatch[1] ? `${dateMatch[1]} ` : '';
    return `Kỳ điều hành ${timePart}ngày ${dateMatch[2]}`.trim();
  }
  return 'Bảng giá Petrolimex hiện hành';
}

/**
 * Parses the main Petrolimex table from giaxanghomnay.com.
 */
export function parseGiaxanghomnayHtml(html) {
  const tableMatch = html.match(/<table[^>]*class="[^"]*table-petro[^"]*"[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) {
    throw new Error('Không tìm thấy bảng giá table-petro trên giaxanghomnay.com');
  }

  const rows = extractTableRows(tableMatch[1]);
  const items = [];

  for (const cells of rows) {
    if (cells.length < 5) continue;
    const meta = normalizeFuelItem(cells[0]);
    if (!meta) continue;

    const zone1Price = parseVnNumber(cells[3]);
    const zone2Price = parseVnNumber(cells[4]);
    if (!zone1Price || zone1Price < 5000) continue;

    items.push({
      ...meta,
      unit: 'VNĐ/lít',
      zone1Price,
      zone2Price: zone2Price && zone2Price >= zone1Price ? zone2Price : zone1Price,
      changeCurrent: parseVnNumber(cells[1]) ?? 0,
      changePrevious: parseVnNumber(cells[2]) ?? 0
    });
  }

  const sorted = sortCanonicalItems(items);
  if (sorted.length < 4) {
    throw new Error(`Số mặt hàng phân tích từ giaxanghomnay.com không đủ (${sorted.length})`);
  }

  return {
    source: 'giaxanghomnay.com (theo Petrolimex)',
    effectiveLabel: extractEffectiveLabel(html),
    items: sorted
  };
}

/**
 * Parses the Petrolimex table from webgia.com/gia-xang-dau/petrolimex/.
 */
export function parseWebgiaHtml(html) {
  const tableMatch = html.match(/<table[^>]*class="[^"]*table-radius[^"]*"[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) {
    throw new Error('Không tìm thấy bảng giá trên webgia.com');
  }

  const rows = extractTableRows(tableMatch[1]);
  const items = [];

  for (const cells of rows) {
    if (cells.length < 3) continue;
    const meta = normalizeFuelItem(cells[0]);
    if (!meta) continue;

    const zone1Price = parseVnNumber(cells[1]);
    const zone2Price = parseVnNumber(cells[2]);
    if (!zone1Price || zone1Price < 5000) continue;

    items.push({
      ...meta,
      unit: 'VNĐ/lít',
      zone1Price,
      zone2Price: zone2Price && zone2Price >= zone1Price ? zone2Price : zone1Price,
      changeCurrent: 0,
      changePrevious: 0
    });
  }

  const sorted = sortCanonicalItems(items);
  if (sorted.length < 4) {
    throw new Error(`Số mặt hàng phân tích từ webgia.com không đủ (${sorted.length})`);
  }

  return {
    source: 'webgia.com (theo Petrolimex)',
    effectiveLabel: extractEffectiveLabel(html),
    items: sorted
  };
}
