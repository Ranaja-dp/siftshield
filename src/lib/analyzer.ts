export type ScanKind = 'link' | 'message' | 'qr';
export type RiskLevel = 'low' | 'caution' | 'high' | 'critical';
export type FindingSeverity = 'info' | 'warning' | 'danger';

export const MAX_URL_LENGTH = 2_048;
export const MAX_MESSAGE_LENGTH = 8_000;

export interface Finding {
  id: string;
  title: string;
  detail: string;
  severity: FindingSeverity;
  points: number;
}

export interface AnalysisResult {
  kind: ScanKind;
  score: number;
  level: RiskLevel;
  label: string;
  summary: string;
  subject: string;
  findings: Finding[];
  nextSteps: string[];
  checkedAt: string;
  limitations: string[];
}

const SHORTENERS = new Set([
  'bit.ly', 't.co', 'tinyurl.com', 'cutt.ly', 'rb.gy', 'rebrand.ly',
  'is.gd', 'shorturl.at', 'ow.ly', 'buff.ly', 'lnkd.in', 'goo.gl',
]);

const BRAND_DOMAINS: Record<string, string[]> = {
  google: ['google.com', 'google.co.in', 'googleusercontent.com', 'googleapis.com', 'gstatic.com'],
  microsoft: ['microsoft.com', 'live.com', 'microsoftonline.com'],
  amazon: ['amazon.com', 'amazon.in', 'amazonaws.com'],
  paypal: ['paypal.com'],
  sbi: ['sbi.co.in', 'onlinesbi.sbi'],
  hdfc: ['hdfcbank.com'],
  icici: ['icicibank.com'],
  axis: ['axisbank.com'],
  phonepe: ['phonepe.com'],
  paytm: ['paytm.com'],
  flipkart: ['flipkart.com'],
};

const SUSPICIOUS_TLDS = new Set(['.zip', '.mov', '.click', '.top', '.xyz', '.work', '.loan', '.country']);
const URL_WORDS = /(?:login|log-in|verify|verification|update|kyc|claim|reward|refund|wallet|secure|account|password|otp|payment|invoice|gift)/i;
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>{}\[\]"']+/gi;

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score));
}

function normalizeCandidate(raw: string): string {
  return raw.trim().replace(/^[([{<]+/, '').replace(/[)\]}>,.!?;:'"]+$/, '');
}

function isIpAddress(hostname: string): boolean {
  if (/^\[[0-9a-f:.]+\]$/i.test(hostname)) return true;
  const host = hostname.replace(/^\[|\]$/g, '');
  const parts = host.split('.');
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isOfficialBrandDomain(hostname: string, domains: string[]): boolean {
  return domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
}

function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'caution';
  return 'low';
}

function getLabel(level: RiskLevel, score = 0): string {
  switch (level) {
    case 'critical': return 'Critical warning';
    case 'high': return 'High-risk indicators';
    case 'caution': return 'Needs a closer look';
    case 'low': return score > 0 ? 'Limited warning signs' : 'No strong warning signs found';
  }
}

function buildSummary(level: RiskLevel, count: number): string {
  if (level === 'critical') return `Several strong warning signs were detected (${count} findings). Do not open the link or share personal or payment information.`;
  if (level === 'high') return `This item contains multiple concerning indicators (${count} findings). Treat it as suspicious until independently verified.`;
  if (level === 'caution') return `Some indicators deserve attention (${count} findings). Verify the sender and destination using a trusted channel.`;
  if (count > 0) return `Only limited warning signals were found (${count} findings). This is not proof that the item is safe.`;
  return 'No obvious warning patterns were detected by the local checks. This does not establish that the item is safe or legitimate.';
}

export function extractUrls(text: string): string[] {
  const matches = text.slice(0, MAX_MESSAGE_LENGTH).match(URL_PATTERN) ?? [];
  return [...new Set(matches.map(normalizeCandidate).filter(Boolean))];
}

export function analyzeUrl(rawInput: string, kind: ScanKind = 'link'): AnalysisResult {
  const candidate = normalizeCandidate(rawInput);
  if (candidate.length > MAX_URL_LENGTH) {
    return {
      kind, score: 0, level: 'low', label: 'Input is too long',
      summary: `This address exceeds the ${MAX_URL_LENGTH.toLocaleString()} character inspection limit.`,
      subject: 'Oversized address', findings: [],
      nextSteps: ['Do not open a very long or unfamiliar address.', 'Check the original source and inspect a shorter, complete destination.'],
      checkedAt: new Date().toISOString(),
      limitations: ['The input was not analysed because it exceeded the local size limit.', 'No network request was made.'],
    };
  }
  if (kind === 'qr' && /^upi:\/\/pay(?:\?|$)/i.test(candidate)) {
    return {
      kind, score: 0, level: 'low', label: 'Payment QR destination detected',
      summary: 'This QR code appears to contain a UPI payment request. The request itself is not proof of fraud.',
      subject: 'UPI payment request',
      findings: [{ id: 'upi-payment', title: 'UPI payment URI detected', detail: 'This QR code may start a payment flow in a UPI app. SiftShield does not initiate the payment or verify the payee.', severity: 'warning', points: 0 }],
      nextSteps: ['Check the payee or merchant name carefully inside your trusted UPI app.', 'Verify the amount and purpose before entering your UPI PIN.', 'Remember: a UPI PIN is used to authorise sending money, not to receive it.'],
      checkedAt: new Date().toISOString(),
      limitations: ['The payee identity and payment amount have not been independently verified.', 'SiftShield does not open the payment link or initiate a transaction.'],
    };
  }
  if (kind === 'qr' && !/^https?:\/\//i.test(candidate) && !/^www\./i.test(candidate)) {
    return {
      kind, score: 0, level: 'low', label: 'Non-web QR content detected',
      summary: 'This QR code does not contain a standard web address that SiftShield can inspect.',
      subject: 'Non-web QR payload',
      findings: [{ id: 'non-web-qr', title: 'QR code contains a non-web payload', detail: 'It may contain Wi-Fi setup details, contact information, a payment action or plain text. SiftShield has not acted on the content.', severity: 'info', points: 0 }],
      nextSteps: ['Only continue in an app you trust and confirm what action it is about to perform.', 'For payment QR codes, verify the payee and amount before authorising anything.', 'Never enter a UPI PIN, OTP or password to receive money.'],
      checkedAt: new Date().toISOString(),
      limitations: ['This payload was not interpreted as a website and was not checked against threat-intelligence sources.'],
    };
  }
  const findings: Finding[] = [];
  let score = 0;
  let subject = candidate;

  const add = (finding: Finding) => {
    findings.push(finding);
    score += finding.points;
  };

  let parsed: URL;
  try {
    const withScheme = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    parsed = new URL(withScheme);
    if (!parsed.hostname || (!parsed.hostname.includes('.') && !parsed.hostname.includes(':'))) throw new Error('Invalid hostname');
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported protocol');
  } catch {
    return {
      kind, score: 0, level: 'low', label: 'Unable to assess',
      summary: 'This input could not be interpreted as a web address. Check it and try again.',
      subject: candidate || 'No address provided', findings: [],
      nextSteps: ['Do not open an address you cannot identify.', 'Check the original message for the complete web address.'],
      checkedAt: new Date().toISOString(),
      limitations: ['This local check does not contact the website or verify its reputation.'],
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  subject = hostname;

  if (parsed.username || parsed.password) {
    add({ id: 'userinfo', title: 'Login details embedded in the address', detail: 'The URL contains text before the @ symbol that can make the actual destination harder to recognise.', severity: 'danger', points: 32 });
  }

  if (isIpAddress(hostname)) {
    add({ id: 'ip-host', title: 'The destination uses a raw IP address', detail: 'Public login and payment services normally use recognisable domains. An IP address is not automatically malicious, but it deserves verification.', severity: 'warning', points: 22 });
  }

  if (hostname.startsWith('xn--') || hostname.split('.').some((part) => part.startsWith('xn--'))) {
    add({ id: 'punycode', title: 'Internationalised domain encoding detected', detail: 'Punycode can be used for legitimate international domains, but it can also disguise lookalike characters.', severity: 'warning', points: 25 });
  }

  if (SHORTENERS.has(hostname) || [...SHORTENERS].some((shortener) => hostname.endsWith(`.${shortener}`))) {
    add({ id: 'shortener', title: 'Shortened link hides its final destination', detail: 'The address redirects through a link-shortening service. SiftShield does not follow it automatically.', severity: 'warning', points: 18 });
  }

  const brandMatch = Object.entries(BRAND_DOMAINS).find(([brand, domains]) =>
    hostname.includes(brand) && !isOfficialBrandDomain(hostname, domains),
  );
  if (brandMatch) {
    add({ id: 'brand-lookalike', title: `Possible ${brandMatch[0].toUpperCase()} impersonation`, detail: `The hostname contains the brand name but does not match the configured official domains. Navigate to the service using a saved bookmark or its official app instead.`, severity: 'danger', points: 34 });
  }

  const labels = hostname.split('.');
  if (labels.length >= 5) {
    add({ id: 'subdomains', title: 'Unusually long hostname', detail: 'The address uses many subdomains. This can make the actual registered domain harder to spot.', severity: 'warning', points: 10 });
  }

  if (SUSPICIOUS_TLDS.has(`.${labels.at(-1) ?? ''}`)) {
    add({ id: 'tld', title: 'Domain uses a less-common top-level domain', detail: 'This domain ending is used by legitimate sites too, but it is also seen in disposable and deceptive domains. Treat it as a weak signal, not proof.', severity: 'info', points: 7 });
  }

  if (URL_WORDS.test(`${parsed.pathname} ${parsed.search}`)) {
    add({ id: 'sensitive-path', title: 'Sensitive account or payment wording in the address', detail: 'The path or query contains login, verification, payment or account-related wording. Check that the domain is genuinely associated with the service.', severity: 'warning', points: 12 });
  }

  if (parsed.port && !['80', '443'].includes(parsed.port)) {
    add({ id: 'unusual-port', title: 'Non-standard web port', detail: `The destination specifies port ${parsed.port}. This can be legitimate, but is uncommon for public consumer sign-in pages.`, severity: 'warning', points: 8 });
  }

  if (parsed.protocol === 'http:') {
    add({ id: 'http', title: 'Connection does not specify HTTPS', detail: 'The address uses plain HTTP. Information entered there may not be protected in transit.', severity: 'warning', points: 12 });
  }

  if (findings.length === 0) {
    findings.push({ id: 'no-obvious-patterns', title: 'No obvious local warning pattern found', detail: 'The address passed these basic structural checks. No live reputation or content check was performed.', severity: 'info', points: 0 });
  }

  const finalScore = clampScore(score);
  const level = getRiskLevel(finalScore);
  return {
    kind, score: finalScore, level, label: getLabel(level, finalScore),
    summary: buildSummary(level, findings.filter((item) => item.points > 0).length),
    subject, findings,
    nextSteps: level === 'critical' || level === 'high'
      ? ['Do not open the link or enter passwords, OTPs, card details or UPI PINs.', 'Open the service from its official app or a bookmark instead.', 'If you already entered sensitive information, contact the service provider using its official contact details.']
      : ['Check the domain character by character before signing in.', 'Never share an OTP, password, card PIN or UPI PIN through a link.', 'When in doubt, open the organisation’s official app or type its known address yourself.'],
    checkedAt: new Date().toISOString(),
    limitations: ['This check is performed locally and does not visit the website.', 'No external threat-intelligence database was queried.', 'A low score is not a safety certificate; new or targeted scams may not show these indicators.'],
  };
}

interface MessageRule {
  id: string;
  title: string;
  detail: string;
  severity: FindingSeverity;
  points: number;
  pattern: RegExp;
}

const MESSAGE_RULES: MessageRule[] = [
  { id: 'credential-request', title: 'Request for sensitive authentication details', detail: 'The message appears to ask for an OTP, UPI PIN, CVV, password or similar secret. Legitimate support staff should not ask you to disclose these.', severity: 'danger', points: 48, pattern: /(?:send|share|provide|enter|tell|confirm|submit|reply with|verify).{0,55}(?:otp|one[\s-]?time password|upi\s*pin|cvv|card\s*pin|password|passcode)|(?:otp|upi\s*pin|cvv|password).{0,35}(?:share|send|provide|reply|enter)/i },
  { id: 'urgent-pressure', title: 'Urgent pressure or threat of account loss', detail: 'The message uses urgency or threatens suspension, blocking or immediate consequences to push a quick decision.', severity: 'warning', points: 14, pattern: /\b(act now|immediately|urgent|within\s+\d+\s+(?:minutes?|hours?)|account.{0,20}(?:blocked|suspended|closed)|last warning|final notice|expire today)\b/i },
  { id: 'prize-bait', title: 'Prize or reward bait', detail: 'Unexpected prizes, lottery wins and free rewards are commonly used to make people click links or pay fees.', severity: 'warning', points: 18, pattern: /\b(you have won|you are a winner|lottery|lucky draw|claim your prize|free gift|cash reward|selected winner)\b/i },
  { id: 'advance-fee', title: 'Payment requested to receive money or a reward', detail: 'The message appears to ask for a processing, release, registration or similar fee before money or a benefit is provided.', severity: 'danger', points: 25, pattern: /\b(processing fee|release fee|registration fee|security deposit|pay to receive|fee to claim|refund fee|unlock.{0,20}(?:payment|account|funds))\b/i },
  { id: 'job-fee', title: 'Job offer combined with an upfront fee', detail: 'A job or work-from-home offer combined with a registration fee, training fee or deposit is a common advance-fee pattern.', severity: 'danger', points: 27, pattern: /(?:\b(job|work from home|part[ -]?time|recruitment|hiring|employment)\b.{0,100}\b(registration fee|training fee|security deposit|pay first|deposit)\b|\b(registration fee|training fee|security deposit)\b.{0,100}\b(job|work from home|recruitment|hiring)\b)/i },
  { id: 'remote-access', title: 'Remote-access or screen-sharing request', detail: 'The message mentions remote-control tools or screen sharing. Do not grant device access to an unverified caller or sender.', severity: 'danger', points: 24, pattern: /\b(anydesk|teamviewer|quick.?support|remote access|screen sharing|share your screen)\b/i },
  { id: 'authority-threat', title: 'Possible authority impersonation or intimidation', detail: 'The message combines official or law-enforcement language with threats. Verify any claim independently using official contact channels.', severity: 'danger', points: 25, pattern: /\b(digital arrest|cbi|cyber cell|police|court|customs|arrest warrant)\b.{0,100}\b(arrest|case|urgent|transfer|pay|verify|investigation)\b/i },
  { id: 'secrecy', title: 'Pressure to keep the interaction secret', detail: 'Requests not to tell family, colleagues or your bank can be a manipulation tactic.', severity: 'warning', points: 9, pattern: /\b(don't tell anyone|do not tell anyone|keep this confidential|secret transaction|do not contact your bank)\b/i },
  { id: 'credential-request-local', title: 'Possible request for a secret (Hindi or Malayalam)', detail: 'The message contains wording associated with requests for an OTP, PIN or password. Never share authentication secrets with another person.', severity: 'danger', points: 48, pattern: /(?:ओटीपी|वन टाइम पासवर्ड|यूपीआई पिन|पासवर्ड|otp|ഒടിപി|ഒറ്റത്തവണ പാസ്‌വേഡ്|യുപിഐ പിൻ|പാസ്‌വേഡ്).{0,45}(?:भेज|बताएं|शेयर|दें|பகிர്|അയയ്ക്ക|പറയ|നൽക്)|(?:भेजें|बताएं|शेयर करें|share|send|അയയ്ക്കുക|പറയുക|നൽകുക).{0,45}(?:ओटीपी|यूपीआई पिन|पासवर्ड|otp|upi\s*pin|password|ഒടിപി|യുപിഐ പിൻ|പാസ്‌വേഡ്)/i },
  { id: 'urgent-pressure-local', title: 'Urgency or account-threat wording (Hindi or Malayalam)', detail: 'The message uses urgent language or warns that an account may be blocked. Verify through the organisation’s official app or published contact details.', severity: 'warning', points: 14, pattern: /(?:तुरंत|अभी|आज ही|खाता बंद|खाता ब्लॉक|निलंबित|അടിയന്തിരം|ഉടൻ|ഇപ്പോൾ തന്നെ|അക്കൗണ്ട് ബ്ലോക്ക്|അക്കൗണ്ട് തടയും)/i },
  { id: 'advance-fee-local', title: 'Possible advance-fee request (Hindi or Malayalam)', detail: 'The message contains wording associated with paying a registration, processing or release fee before receiving a benefit.', severity: 'danger', points: 25, pattern: /(?:रजिस्ट्रेशन फीस|प्रोसेसिंग फीस|पहले पैसे|शुल्क जमा|अग्रिम राशि|രജിസ്ട്രേഷൻ ഫീസ്|പ്രോസസ്സിംഗ് ഫീസ്|ഫീസ് അടയ്ക്കുക|പണം അടയ്ക്കുക)/i },
  { id: 'prize-bait-local', title: 'Prize or reward wording (Hindi or Malayalam)', detail: 'Unexpected prizes and rewards can be used to persuade people to click links or pay fees.', severity: 'warning', points: 18, pattern: /(?:इनाम|लॉटरी|पुरस्कार|मुफ्त उपहार|सമ്മാനം|ലോട്ടറി|സമ്മാനത്തുക|സൗജന്യ സമ്മാനം)/i },
];

export function analyzeMessage(message: string): AnalysisResult {
  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      kind: 'message', score: 0, level: 'low', label: 'Message is too long',
      summary: `This message exceeds the ${MAX_MESSAGE_LENGTH.toLocaleString()} character inspection limit.`,
      subject: 'Oversized message', findings: [],
      nextSteps: ['Inspect a smaller relevant excerpt after removing unrelated personal information.', 'Never include passwords, OTPs, CVVs or payment PINs.'],
      checkedAt: new Date().toISOString(),
      limitations: ['The message was not analysed because it exceeded the local size limit.', 'No message content was uploaded.'],
    };
  }
  const findings: Finding[] = [];
  let score = 0;
  for (const rule of MESSAGE_RULES) {
    if (rule.pattern.test(message)) {
      findings.push({ id: rule.id, title: rule.title, detail: rule.detail, severity: rule.severity, points: rule.points });
      score += rule.points;
    }
  }

  const urls = extractUrls(message);
  for (const url of urls.slice(0, 3)) {
    const urlResult = analyzeUrl(url, 'message');
    for (const finding of urlResult.findings) {
      if (finding.points > 0) {
        findings.push({ ...finding, id: `url-${finding.id}`, title: `Link warning: ${finding.title}` });
        score += Math.round(finding.points * 0.8);
      }
    }
  }

  if (findings.length === 0) {
    findings.push({ id: 'no-obvious-patterns', title: 'No obvious scam wording detected', detail: 'The message did not match the local warning patterns. Context, sender identity and external links have not been verified.', severity: 'info', points: 0 });
  }

  const finalScore = clampScore(score);
  const level = getRiskLevel(finalScore);
  return {
    kind: 'message', score: finalScore, level, label: getLabel(level, finalScore),
    summary: buildSummary(level, findings.filter((item) => item.points > 0).length),
    subject: message.length > 82 ? `${message.slice(0, 79)}…` : message || 'No message provided',
    findings,
    nextSteps: level === 'critical' || level === 'high'
      ? ['Do not reply with OTPs, passwords, UPI PINs or card details.', 'Do not pay fees to claim a prize, refund or job opportunity.', 'Contact the organisation through its official app or published phone number.']
      : ['Verify who sent the message using a separate trusted channel.', 'Do not click unexpected links or scan payment QR codes under pressure.', 'Never disclose an OTP, password, CVV or UPI PIN.'],
    checkedAt: new Date().toISOString(),
    limitations: ['The message is analysed locally in your browser and is not uploaded.', 'These are transparent pattern-based checks, not a definitive fraud determination.', 'The sender identity and message context cannot be authenticated by text analysis alone.'],
  };
}

export function analyzeInput(input: string, kind: ScanKind): AnalysisResult {
  if (kind === 'message') return analyzeMessage(input);
  return analyzeUrl(input, kind);
}
