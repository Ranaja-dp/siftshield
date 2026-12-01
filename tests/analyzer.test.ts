import { describe, expect, it } from 'vitest';
import { analyzeMessage, analyzeUrl, extractUrls, MAX_MESSAGE_LENGTH, MAX_URL_LENGTH } from '../src/lib/analyzer';

describe('URL analysis', () => {
  it('does not mark a structurally ordinary HTTPS domain as confirmed safe', () => {
    const result = analyzeUrl('https://example.com');
    expect(result.level).toBe('low');
    expect(result.label).toBe('No strong warning signs found');
    expect(result.limitations.length).toBeGreaterThan(0);
    expect(result.limitations.join(' ')).toMatch(/not a safety certificate/i);
  });

  it('flags a brand-lookalike domain', () => {
    const result = analyzeUrl('http://sbi-verify-account.top/login');
    expect(result.findings.some((finding) => finding.id === 'brand-lookalike')).toBe(true);
    expect(result.level === 'high' || result.level === 'critical').toBe(true);
  });

  it('flags a raw IP address and plain HTTP', () => {
    const result = analyzeUrl('http://192.0.2.10/login');
    expect(result.findings.map((finding) => finding.id)).toContain('ip-host');
    expect(result.findings.map((finding) => finding.id)).toContain('http');
  });

  it('recognises an IPv6 address literal as an IP destination', () => {
    const result = analyzeUrl('http://[2001:db8::1]/login');
    expect(result.findings.map((finding) => finding.id)).toContain('ip-host');
  });

  it('does not flag a configured official bank domain as a lookalike', () => {
    const result = analyzeUrl('https://www.hdfcbank.com');
    expect(result.findings.map((finding) => finding.id)).not.toContain('brand-lookalike');
  });

  it('identifies shortened links without following them', () => {
    const result = analyzeUrl('https://bit.ly/abc123');
    expect(result.findings.some((finding) => finding.id === 'shortener')).toBe(true);
    expect(result.limitations.join(' ')).toMatch(/does not (?:contact|visit)/i);
  });

  it('detects URL credentials that can disguise the destination', () => {
    const result = analyzeUrl('https://trusted.example@attacker.example/login');
    expect(result.findings.map((finding) => finding.id)).toContain('userinfo');
    expect(result.subject).toBe('attacker.example');
  });

  it('detects Punycode hostnames', () => {
    const result = analyzeUrl('https://xn--pple-43d.example');
    expect(result.findings.map((finding) => finding.id)).toContain('punycode');
  });

  it('does not mistake an official Google subdomain for an impersonator', () => {
    const result = analyzeUrl('https://accounts.google.com');
    expect(result.findings.map((finding) => finding.id)).not.toContain('brand-lookalike');
  });

  it('rejects oversized URL input before parsing', () => {
    const result = analyzeUrl(`https://example.com/${'a'.repeat(MAX_URL_LENGTH)}`);
    expect(result.label).toBe('Input is too long');
    expect(result.limitations.join(' ')).toMatch(/not analysed/i);
  });

  it('handles invalid input without throwing', () => {
    const result = analyzeUrl('not a URL at all');
    expect(result.label).toBe('Unable to assess');
    expect(result.findings).toHaveLength(0);
  });

  it('recognises a UPI QR payload without initiating payment', () => {
    const result = analyzeUrl('upi://pay?pa=merchant@example&pn=Merchant&am=250.00', 'qr');
    expect(result.findings[0]?.id).toBe('upi-payment');
    expect(result.nextSteps.join(' ')).toMatch(/UPI PIN/i);
  });

  it('reports non-web QR payloads without treating them as websites', () => {
    const result = analyzeUrl('WIFI:T:WPA;S:HomeNetwork;P:secret123;;', 'qr');
    expect(result.label).toBe('Non-web QR content detected');
    expect(result.limitations.length).toBeGreaterThan(0);
  });
});

describe('message analysis', () => {
  it('detects a request for an OTP', () => {
    const result = analyzeMessage('Please share your OTP immediately to avoid account suspension.');
    expect(result.findings.some((finding) => finding.id === 'credential-request')).toBe(true);
    expect(result.level).toBe('critical');
  });

  it('detects an advance-fee job pattern', () => {
    const result = analyzeMessage('Work from home job offer. Pay a registration fee to start today.');
    expect(result.findings.some((finding) => finding.id === 'job-fee')).toBe(true);
  });

  it('does not invent findings for neutral text', () => {
    const result = analyzeMessage('Your appointment is confirmed for tomorrow at 10 AM.');
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.id).toBe('no-obvious-patterns');
    expect(result.level).toBe('low');
  });

  it('detects credential requests written in Hindi', () => {
    const result = analyzeMessage('कृपया अपना ओटीपी तुरंत भेजें।');
    expect(result.findings.map((finding) => finding.id)).toContain('credential-request-local');
  });

  it('detects credential requests written in Malayalam', () => {
    const result = analyzeMessage('നിങ്ങളുടെ OTP ഉടൻ അയയ്ക്കുക.');
    expect(result.findings.map((finding) => finding.id)).toContain('credential-request-local');
  });

  it('detects local-language advance-fee wording', () => {
    const result = analyzeMessage('ജോലി ലഭിക്കാൻ രജിസ്ട്രേഷൻ ഫീസ് അടയ്ക്കുക.');
    expect(result.findings.map((finding) => finding.id)).toContain('advance-fee-local');
  });

  it('does not analyse messages beyond the configured size limit', () => {
    const result = analyzeMessage('x'.repeat(MAX_MESSAGE_LENGTH + 1));
    expect(result.label).toBe('Message is too long');
    expect(result.findings).toHaveLength(0);
  });

  it('extracts URLs from a shared message', () => {
    expect(extractUrls('Check this https://example.com/path). Thanks')).toEqual(['https://example.com/path']);
  });
});
