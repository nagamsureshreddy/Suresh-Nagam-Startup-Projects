/** US state sales tax rates (state portion) — percent applied to food subtotal. */
const STATE_TAX_PERCENT = {
  alabama: 4,
  arizona: 5.6,
  arkansas: 6.5,
  california: 7.25,
  colorado: 2.9,
  connecticut: 6.35,
  florida: 6,
  georgia: 4,
  hawaii: 4,
  idaho: 6,
  illinois: 6.25,
  indiana: 7,
  iowa: 6,
  kansas: 6.5,
  kentucky: 6,
  louisiana: 4.45,
  maine: 5.5,
  maryland: 6,
  massachusetts: 6.25,
  michigan: 6,
  minnesota: 6.875,
  mississippi: 7,
  missouri: 4.225,
  nebraska: 5.5,
  nevada: 6.85,
  'new jersey': 6.625,
  'new mexico': 4.875,
  'new york': 4,
  'north carolina': 4.75,
  'north dakota': 5,
  ohio: 5.75,
  oklahoma: 4.5,
  pennsylvania: 6,
  'rhode island': 7,
  'south carolina': 6,
  'south dakota': 4.2,
  tennessee: 7,
  texas: 6.25,
  utah: 6.1,
  vermont: 6,
  virginia: 4.3,
  washington: 6.5,
  'west virginia': 6,
  wisconsin: 5,
  wyoming: 4
};

const STATE_ABBREV = {
  al: 'alabama',
  az: 'arizona',
  ar: 'arkansas',
  ca: 'california',
  co: 'colorado',
  ct: 'connecticut',
  fl: 'florida',
  ga: 'georgia',
  hi: 'hawaii',
  id: 'idaho',
  il: 'illinois',
  in: 'indiana',
  ia: 'iowa',
  ks: 'kansas',
  ky: 'kentucky',
  la: 'louisiana',
  me: 'maine',
  md: 'maryland',
  ma: 'massachusetts',
  mi: 'michigan',
  mn: 'minnesota',
  ms: 'mississippi',
  mo: 'missouri',
  ne: 'nebraska',
  nv: 'nevada',
  nj: 'new jersey',
  nm: 'new mexico',
  ny: 'new york',
  nc: 'north carolina',
  nd: 'north dakota',
  oh: 'ohio',
  ok: 'oklahoma',
  pa: 'pennsylvania',
  ri: 'rhode island',
  sc: 'south carolina',
  sd: 'south dakota',
  tn: 'tennessee',
  tx: 'texas',
  ut: 'utah',
  vt: 'vermont',
  va: 'virginia',
  wa: 'washington',
  wv: 'west virginia',
  wi: 'wisconsin',
  wy: 'wyoming'
};

function roundMoney(amount) {
  return Math.round(Number(amount) * 100) / 100;
}

function normalizeStateKey(stateInput) {
  const raw = String(stateInput || '').trim().toLowerCase();
  if (!raw) return '';
  if (STATE_ABBREV[raw]) return STATE_ABBREV[raw];
  if (STATE_TAX_PERCENT[raw] != null) return raw;
  const compact = raw.replace(/\./g, '').replace(/\s+/g, ' ').trim();
  if (STATE_TAX_PERCENT[compact] != null) return compact;
  return compact;
}

export function getStateTaxRatePercent(stateInput) {
  const key = normalizeStateKey(stateInput);
  if (!key) return 0;
  const rate = STATE_TAX_PERCENT[key];
  return rate != null ? rate : 0;
}

export function formatTaxRateLabel(ratePercent) {
  const n = Number(ratePercent);
  if (!Number.isFinite(n) || n <= 0) return '0%';
  const decimals = Number.isInteger(n) ? 0 : n % 1 === 0 ? 0 : 3;
  return `${n.toFixed(decimals).replace(/\.?0+$/, '')}%`;
}

/**
 * @param {number} subtotal — sum of line items before tax
 * @param {string} stateInput — restaurant address.state (name or abbreviation)
 */
export function calculateSalesTax(subtotal, stateInput) {
  const subtotalAmount = roundMoney(subtotal);
  const taxRatePercent = getStateTaxRatePercent(stateInput);
  const taxAmount = roundMoney(subtotalAmount * (taxRatePercent / 100));
  const totalAmount = roundMoney(subtotalAmount + taxAmount);
  const taxState = normalizeStateKey(stateInput);

  return {
    subtotalAmount,
    taxRatePercent,
    taxAmount,
    totalAmount,
    taxState
  };
}
