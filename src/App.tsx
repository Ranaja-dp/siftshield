import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, ReactNode } from 'react';
import jsQR from 'jsqr';
import {
  Activity, AlertOctagon, AlertTriangle, ArrowRight, ArrowUpRight, BadgeCheck,
  Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, Copy, FileImage,
  Fingerprint, Globe2, History, Home, Info, Link2, LockKeyhole, Menu,
  MessageSquareText, QrCode, ScanLine, ScanSearch, Shield, ShieldAlert,
  ShieldCheck, Sparkles, Trash2, UploadCloud, X,
} from 'lucide-react';
import { analyzeInput, type AnalysisResult, type RiskLevel, type ScanKind } from './lib/analyzer';

type View = 'overview' | 'history' | 'privacy';
interface HistoryItem {
  id: string;
  kind: ScanKind;
  level: RiskLevel;
  score: number;
  checkedAt: string;
}

const HISTORY_KEY = 'siftshield.history.v1';
const MAX_HISTORY = 12;

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readHistory(): HistoryItem[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is HistoryItem =>
      typeof item?.id === 'string' &&
      ['link', 'message', 'qr'].includes(item?.kind) &&
      ['low', 'caution', 'high', 'critical'].includes(item?.level) &&
      typeof item?.score === 'number' &&
      typeof item?.checkedAt === 'string' && Number.isFinite(Date.parse(item.checkedAt)),
    ).slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function IconForKind({ kind, size = 16 }: { kind: ScanKind; size?: number }) {
  if (kind === 'message') return <MessageSquareText size={size} />;
  if (kind === 'qr') return <QrCode size={size} />;
  return <Link2 size={size} />;
}

function LevelIcon({ level, size = 18 }: { level: RiskLevel; size?: number }) {
  if (level === 'critical') return <AlertOctagon size={size} />;
  if (level === 'high') return <ShieldAlert size={size} />;
  if (level === 'caution') return <AlertTriangle size={size} />;
  return <ShieldCheck size={size} />;
}

function App() {
  const [view, setView] = useState<View>('overview');
  const [kind, setKind] = useState<ScanKind>('link');
  const [input, setInput] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(readHistory);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [qrName, setQrName] = useState('');
  const [isDecoding, setIsDecoding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const flaggedCount = useMemo(() => history.filter((item) => item.level === 'high' || item.level === 'critical').length, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
    } catch {
      // Storage can be disabled or full; scanning remains usable without history.
    }
  }, [history]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const startScan = () => {
    if (!input.trim()) {
      setToast(kind === 'message' ? 'Paste a message to inspect.' : 'Enter a web address to inspect.');
      return;
    }
    const next = analyzeInput(input.trim(), kind);
    setResult(next);
    setHistory((current) => [{
      id: createId(), kind, level: next.level, score: next.score, checkedAt: next.checkedAt,
    }, ...current].slice(0, MAX_HISTORY));
  };

  const selectKind = (next: ScanKind) => {
    setKind(next);
    setResult(null);
    setInput('');
    setQrName('');
  };

  const useExample = (exampleKind: ScanKind, value: string) => {
    setView('overview');
    setKind(exampleKind);
    setInput(value);
    setResult(null);
  };

  const decodeQr = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setToast('Choose a PNG, JPEG or WebP image containing a QR code.');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setToast('Image is too large. Choose an image under 10 MB.');
      event.target.value = '';
      return;
    }
    setIsDecoding(true);
    setQrName(file.name);
    try {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        try {
          const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext('2d', { willReadFrequently: true });
          if (!context) throw new Error('Image processing is unavailable in this browser.');
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'attemptBoth' });
          if (!decoded?.data) {
            setToast('No readable QR code was found in that image.');
            return;
          }
          setInput(decoded.data);
          setResult(null);
          setToast('QR destination decoded. It has not been opened.');
        } catch (error) {
          setToast(error instanceof Error ? error.message : 'Could not read this image.');
        } finally {
          URL.revokeObjectURL(objectUrl);
          setIsDecoding(false);
        }
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setIsDecoding(false);
        setToast('The selected image could not be opened.');
      };
      image.src = objectUrl;
    } catch {
      setIsDecoding(false);
      setToast('Could not process this image.');
    } finally {
      event.target.value = '';
    }
  };

  const copyResult = async () => {
    if (!result) return;
    const report = [
      `SiftShield assessment: ${result.label}`,
      `Risk signal score: ${result.score}/100 (not a probability)`,
      result.summary,
      '',
      'Findings:',
      ...result.findings.map((finding) => `- ${finding.title}: ${finding.detail}`),
      '',
      'Limitations:',
      ...result.limitations.map((limitation) => `- ${limitation}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(report);
      setToast('Assessment copied.');
    } catch {
      setToast('Clipboard access is unavailable in this browser.');
    }
  };

  const exportHistory = () => {
    if (history.length === 0) {
      setToast('There is no scan history to export.');
      return;
    }
    const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ['scan_type', 'assessment', 'signal_score', 'checked_at'],
      ...history.map((item) => [item.kind, item.level, item.score, item.checkedAt]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(quote).join(',')).join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `siftshield-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    setToast('Private scan metadata exported. Original content is not included.');
  };

  const clearHistory = () => {
    setHistory([]);
    setResult(null);
    setToast('Local scan history cleared.');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><ShieldCheck size={22} strokeWidth={2.2} /></div>
          <div><div className="brand-name">siftshield<span>.</span></div><div className="brand-caption">PERSONAL DIGITAL SAFETY</div></div>
          <button className="icon-button mobile-close" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={`nav-item ${view === 'overview' ? 'active' : ''}`} onClick={() => { setView('overview'); setMobileNavOpen(false); }}>
            <Home size={17} /><span>Overview</span><span className="nav-shortcut">01</span>
          </button>
          <button className={`nav-item ${view === 'history' ? 'active' : ''}`} onClick={() => { setView('history'); setMobileNavOpen(false); }}>
            <History size={17} /><span>Scan history</span><span className="nav-count">{history.length}</span>
          </button>
          <button className={`nav-item ${view === 'privacy' ? 'active' : ''}`} onClick={() => { setView('privacy'); setMobileNavOpen(false); }}>
            <LockKeyhole size={17} /><span>Privacy center</span>
          </button>
        </nav>

        <div className="sidebar-divider" />
        <div className="workspace-label">QUICK CHECK</div>
        <div className="quick-list">
          <button className="quick-item" onClick={() => { selectKind('link'); setView('overview'); setMobileNavOpen(false); }}><span className="quick-icon cyan"><Link2 size={15} /></span>Link inspector</button>
          <button className="quick-item" onClick={() => { selectKind('message'); setView('overview'); setMobileNavOpen(false); }}><span className="quick-icon violet"><MessageSquareText size={15} /></span>Message checker</button>
          <button className="quick-item" onClick={() => { selectKind('qr'); setView('overview'); setMobileNavOpen(false); }}><span className="quick-icon mint"><QrCode size={15} /></span>QR scanner</button>
        </div>

        <div className="sidebar-spacer" />
        <div className="sidebar-protection-card">
          <div className="protection-orbit"><Fingerprint size={22} /></div>
          <div className="protection-card-title">Your privacy, first.</div>
          <p>Checks run on this device. Your messages are not uploaded.</p>
          <button onClick={() => setView('privacy')}>How it works <ArrowUpRight size={13} /></button>
        </div>
        <div className="sidebar-footer"><span className="status-dot" />LOCAL ANALYSIS ACTIVE <span className="version-tag">v0.2.0</span></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNavOpen(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{view === 'overview' ? 'Overview' : view === 'history' ? 'Scan history' : 'Privacy center'}</strong></div>
          <div className="topbar-right">
            <div className="privacy-pill"><span className="status-dot" />On-device checks</div>
            <div className="avatar">S</div>
          </div>
        </header>

        <div className="content-wrap">
          {view === 'overview' && (
            <>
              <section className="page-heading">
                <div>
                  <div className="eyebrow"><Sparkles size={13} /> YOUR DIGITAL SAFETY DESK</div>
                  <h1>Know before <span>you click.</span></h1>
                  <p className="page-subtitle">A second set of eyes for suspicious links, messages and QR codes.</p>
                </div>
                <div className="heading-badge"><Shield size={16} /><span>PRIVATE BY DESIGN</span></div>
              </section>

              <section className="hero-panel">
                <div className="hero-grid" />
                <div className="hero-copy">
                  <div className="hero-kicker"><span className="pulse-dot" /> YOUR PERSONAL SCAM CHECKER</div>
                  <h2>Something feel off?<br /><span>Let's take a closer look.</span></h2>
                  <p>Inspect the warning signs before you open a link, reply to a message or scan a code.</p>
                  <div className="hero-trust"><span><Check size={13} /> Runs locally</span><span><Check size={13} /> No account needed</span><span><Check size={13} /> No content upload</span></div>
                </div>
                <div className="hero-visual" aria-hidden="true">
                  <div className="visual-ring ring-one" /><div className="visual-ring ring-two" />
                  <div className="visual-core"><ShieldCheck size={49} strokeWidth={1.35} /></div>
                  <div className="visual-chip chip-top"><span className="chip-dot green" /> PRIVATE SCAN</div>
                  <div className="visual-chip chip-bottom"><Activity size={12} /> SIGNAL ANALYSIS</div>
                  <div className="visual-spark spark-one" /><div className="visual-spark spark-two" />
                </div>
              </section>

              <section className="scanner-section" id="scanner">
                <div className="section-heading">
                  <div><div className="eyebrow muted">START A CHECK</div><h2>What would you like to inspect?</h2></div>
                  <div className="local-badge"><LockKeyhole size={13} /> Nothing leaves this device</div>
                </div>
                <div className="scanner-card">
                  <div className="scan-tabs" role="tablist" aria-label="Choose what to inspect">
                    <button className={`scan-tab ${kind === 'link' ? 'selected' : ''}`} role="tab" aria-selected={kind === 'link'} onClick={() => selectKind('link')}><Link2 size={16} /> Link <span className="tab-indicator" /></button>
                    <button className={`scan-tab ${kind === 'message' ? 'selected' : ''}`} role="tab" aria-selected={kind === 'message'} onClick={() => selectKind('message')}><MessageSquareText size={16} /> Message <span className="tab-indicator" /></button>
                    <button className={`scan-tab ${kind === 'qr' ? 'selected' : ''}`} role="tab" aria-selected={kind === 'qr'} onClick={() => selectKind('qr')}><QrCode size={16} /> QR code <span className="tab-indicator" /></button>
                  </div>
                  {kind === 'qr' ? (
                    <div className="qr-upload-zone">
                      <div className="upload-icon"><FileImage size={24} /></div>
                      <div className="upload-title">Upload a QR screenshot</div>
                      <p>Choose a PNG, JPEG or WebP image. The destination is decoded locally and never opened.</p>
                      <button className="secondary-button" onClick={() => fileInputRef.current?.click()} disabled={isDecoding}><UploadCloud size={15} /> {isDecoding ? 'Reading image…' : 'Choose image'}</button>
                      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="visually-hidden" onChange={decodeQr} />
                      {qrName && <div className="selected-file"><CheckCircle2 size={13} /> {qrName}</div>}
                      {input && <div className="decoded-preview"><span>DECODED DESTINATION</span><code>{input}</code></div>}
                    </div>
                  ) : (
                    <div className="input-area">
                      <label htmlFor="scan-input">{kind === 'link' ? 'Paste the suspicious web address' : 'Paste the message exactly as received'}</label>
                      {kind === 'link' ? (
                        <div className="url-input-wrap"><Globe2 size={17} /><input id="scan-input" value={input} onChange={(event) => { setInput(event.target.value); setResult(null); }} onKeyDown={(event) => { if (event.key === 'Enter') startScan(); }} placeholder="https://example.com/verify-account" autoComplete="off" spellCheck={false} maxLength={2048} /><button className="clear-input" onClick={() => { setInput(''); setResult(null); }} aria-label="Clear input"><X size={15} /></button></div>
                      ) : (
                        <textarea id="scan-input" className="message-input" value={input} onChange={(event) => { setInput(event.target.value); setResult(null); }} placeholder={'Paste an SMS, email or chat message here…\n\nYou can include suspicious links too.'} rows={5} maxLength={8000} />
                      )}
                      <div className="input-footer"><span><LockKeyhole size={12} /> Processed in this browser</span><span>{input.length.toLocaleString()} characters</span></div>
                    </div>
                  )}
                  <div className="scanner-actions">
                    <div className="sample-links"><span>Try an example:</span><button onClick={() => useExample('message', 'URGENT: Your bank account will be blocked today. Share your OTP and UPI PIN to complete KYC immediately: http://sbi-verify-account.top/login')}>Suspicious bank SMS</button><button onClick={() => useExample('message', 'Congratulations! You have won a free gift. Pay a processing fee to claim your reward today.')}>Prize message</button></div>
                    <button className="primary-button" onClick={startScan} disabled={isDecoding || (kind === 'qr' && !input.trim())}><ScanLine size={16} /> Analyse {kind === 'message' ? 'message' : kind === 'qr' ? 'destination' : 'link'} <ArrowRight size={15} /></button>
                  </div>
                </div>
              </section>

              {result && <ResultPanel result={result} onCopy={copyResult} onDismiss={() => setResult(null)} />}

              <section className="bottom-grid">
                <div className="info-card how-card">
                  <div className="card-heading"><div><div className="eyebrow muted">BUILT FOR CLARITY</div><h3>How SiftShield thinks</h3></div><div className="mini-icon"><ScanSearch size={18} /></div></div>
                  <div className="steps-row">
                    <div className="step"><span>01</span><strong>Inspect</strong><p>Look for structural and language-based warning signs.</p></div>
                    <div className="step-connector" />
                    <div className="step"><span>02</span><strong>Explain</strong><p>Show the indicators behind every warning.</p></div>
                    <div className="step-connector" />
                    <div className="step"><span>03</span><strong>Guide</strong><p>Offer safer next steps without opening anything.</p></div>
                  </div>
                </div>
                <div className="info-card activity-card">
                  <div className="card-heading"><div><div className="eyebrow muted">ON THIS DEVICE</div><h3>Recent activity</h3></div><button className="text-link" onClick={() => setView('history')}>View all <ArrowUpRight size={13} /></button></div>
                  {history.length === 0 ? <div className="empty-activity"><div className="empty-icon"><Clock3 size={17} /></div><div><strong>Nothing checked yet</strong><p>Your recent scans will appear here.</p></div></div> : <div className="activity-list">{history.slice(0, 3).map((item) => <HistoryRow key={item.id} item={item} />)}</div>}
                </div>
              </section>
              <footer className="content-footer"><span>SiftShield is an assistive tool, not a guarantee of safety.</span><button onClick={() => setView('privacy')}>Understand the limitations <ArrowUpRight size={12} /></button></footer>
            </>
          )}

          {view === 'history' && (
            <>
              <section className="page-heading compact-heading"><div><div className="eyebrow muted"><History size={13} /> YOUR DEVICE</div><h1>Scan <span>history.</span></h1><p className="page-subtitle">A small, private record of recent checks stored on this device.</p></div><div className="history-actions"><button className="secondary-button" onClick={exportHistory} disabled={history.length === 0}><ArrowUpRight size={14} /> Export metadata</button><button className="secondary-button clear-history-button" onClick={clearHistory} disabled={history.length === 0}><Trash2 size={14} /> Clear history</button></div></section>
              <div className="history-summary-grid"><StatCard icon={<ScanSearch size={17} />} label="TOTAL CHECKS" value={String(history.length).padStart(2, '0')} /><StatCard icon={<ShieldAlert size={17} />} label="HIGH-RISK FLAGS" value={String(flaggedCount).padStart(2, '0')} /><StatCard icon={<LockKeyhole size={17} />} label="STORAGE" value="ON DEVICE" /></div>
              <section className="info-card full-card"><div className="card-heading"><div><div className="eyebrow muted">LOCAL RECORD</div><h3>Recent scans</h3></div><span className="local-badge"><LockKeyhole size={12} /> Private</span></div>{history.length === 0 ? <EmptyState title="Your history is clear" body="Checks you run on this device will appear here. The original message and complete URL are not saved." /> : <div className="history-table"><div className="history-table-head"><span>TYPE</span><span>ASSESSMENT</span><span>RISK SIGNAL</span><span>CHECKED</span></div>{history.map((item) => <HistoryRow key={item.id} item={item} expanded />)}</div>}</section>
              <footer className="content-footer"><span>History stores scan type, date and risk level only—not the original content.</span><button onClick={() => setView('privacy')}>Privacy details <ArrowUpRight size={12} /></button></footer>
            </>
          )}

          {view === 'privacy' && (
            <>
              <section className="page-heading compact-heading"><div><div className="eyebrow"><LockKeyhole size={13} /> PRIVACY CENTER</div><h1>Your data stays <span>yours.</span></h1><p className="page-subtitle">SiftShield is designed to make useful checks without collecting your private conversations.</p></div><div className="privacy-seal"><ShieldCheck size={23} /><span>LOCAL-FIRST<br />ARCHITECTURE</span></div></section>
              <section className="privacy-hero"><div className="privacy-hero-icon"><Fingerprint size={30} /></div><div><div className="eyebrow">PRIVACY PROMISE</div><h2>Your scan is yours.<br /><span>Not a data point.</span></h2><p>In this MVP, link and message analysis runs entirely in your browser. No scan content is sent to a SiftShield server.</p></div></section>
              <div className="privacy-detail-grid">
                <PrivacyDetail icon={<CpuIcon />} title="Local analysis" body="Pattern checks run in the browser. The app does not automatically visit suspicious websites or submit your message to an AI service." />
                <PrivacyDetail icon={<DatabaseIcon />} title="Minimal history" body="The local history stores only scan type, timestamp, risk level and a numeric signal score. It does not store the full message or URL." />
                <PrivacyDetail icon={<NetworkIcon />} title="No automatic lookups" body="This version does not query external threat-intelligence providers. That avoids disclosing a URL or domain to a third party without your choice." />
                <PrivacyDetail icon={<Trash2 size={19} />} title="You are in control" body="Clear scan history at any time. You can also clear site data in your browser to remove locally stored records." />
              </div>
              <section className="info-card limitations-card"><div className="card-heading"><div><div className="eyebrow muted">IMPORTANT TO UNDERSTAND</div><h3>What SiftShield cannot promise</h3></div><div className="mini-icon amber"><Info size={18} /></div></div><div className="limitation-list"><div><span className="limitation-dot" /><p><strong>Not a guarantee.</strong> A low-risk result does not mean a website or message is safe.</p></div><div><span className="limitation-dot" /><p><strong>No live reputation data.</strong> This MVP checks local patterns, not current malware or phishing databases.</p></div><div><span className="limitation-dot" /><p><strong>Context matters.</strong> Text patterns can produce false positives and miss new or targeted scams.</p></div><div><span className="limitation-dot" /><p><strong>Never share secrets.</strong> No tool should need your OTP, password, CVV or UPI PIN to inspect a message.</p></div></div></section>
              <footer className="content-footer"><span>Designed to inform, never to create a false sense of security.</span><button onClick={() => setView('overview')}>Back to scanner <ArrowUpRight size={12} /></button></footer>
            </>
          )}
        </div>
      </main>
      {toast && <div className="toast" role="status"><CheckCircle2 size={15} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
      {mobileNavOpen && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    </div>
  );
}

function ResultPanel({ result, onCopy, onDismiss }: { result: AnalysisResult; onCopy: () => void; onDismiss: () => void }) {
  const [showLimits, setShowLimits] = useState(false);
  const className = `result-panel risk-${result.level}`;
  return (
    <section className={className} aria-live="polite">
      <div className="result-topline"><div className="eyebrow muted">ANALYSIS COMPLETE <span className="result-live-dot" /></div><div className="result-actions"><button className="icon-button" onClick={onCopy} title="Copy assessment" aria-label="Copy assessment"><Copy size={15} /></button><button className="icon-button" onClick={onDismiss} title="Dismiss result" aria-label="Dismiss result"><X size={16} /></button></div></div>
      <div className="result-main">
        <div className="result-score-wrap"><div className="score-ring" role="img" aria-label={`Heuristic signal score ${result.score} out of 100; not a probability`} style={{ ["--score-angle" as string]: result.score } as CSSProperties}><div className="score-ring-inner"><LevelIcon level={result.level} size={23} /><strong>{result.score}</strong><span>/ 100</span></div></div><div className="score-caption">RISK SIGNAL SCORE</div></div>
        <div className="result-copy"><div className={`result-label level-${result.level}`}>{result.label}</div><h3>{result.summary}</h3><p className="result-subject"><span>SUBJECT</span> {result.kind === 'message' ? 'Private message content' : result.subject}</p><div className="result-metadata"><span><IconForKind kind={result.kind} size={13} /> {result.kind === 'message' ? 'Message analysis' : result.kind === 'qr' ? 'QR destination analysis' : 'Link analysis'}</span><span><Clock3 size={13} /> {formatTime(result.checkedAt)}</span></div></div>
      </div>
      <div className="findings-section"><div className="findings-heading"><h4>What we noticed</h4><span>{result.findings.filter((finding) => finding.points > 0).length} signal(s)</span></div><div className="finding-list">{result.findings.map((finding) => <div className={`finding finding-${finding.severity}`} key={finding.id}><div className="finding-icon">{finding.severity === 'danger' ? <AlertOctagon size={15} /> : finding.severity === 'warning' ? <AlertTriangle size={15} /> : <Info size={15} />}</div><div className="finding-copy"><strong>{finding.title}</strong><p>{finding.detail}</p></div>{finding.points > 0 && <span className="finding-points">+{finding.points}</span>}</div>)}</div></div>
      <div className="next-steps"><div className="findings-heading"><h4>Safer next steps</h4><BadgeCheck size={15} /></div><div className="next-step-list">{result.nextSteps.map((step, index) => <div key={step}><span>{String(index + 1).padStart(2, '0')}</span><p>{step}</p></div>)}</div></div>
      <button className="limitations-toggle" onClick={() => setShowLimits((value) => !value)}>{showLimits ? 'Hide' : 'Show'} assessment limitations <ChevronDown size={14} className={showLimits ? 'rotate' : ''} /></button>
      {showLimits && <div className="limitations-expanded">{result.limitations.map((limitation) => <p key={limitation}><Info size={13} /> {limitation}</p>)}</div>}
      <div className="result-disclaimer"><Shield size={14} /><span>This is an assistive assessment, not a verdict or safety certificate. The score is a signal strength, not a probability.</span></div>
    </section>
  );
}

function HistoryRow({ item, expanded = false }: { item: HistoryItem; expanded?: boolean }) {
  return <div className={`history-row ${expanded ? 'expanded' : ''}`}><div className="history-kind"><span className="history-kind-icon"><IconForKind kind={item.kind} size={15} /></span><strong>{item.kind === 'link' ? 'Link check' : item.kind === 'message' ? 'Message check' : 'QR check'}</strong></div><div className="history-level"><span className={`risk-dot ${item.level}`} />{item.level === 'critical' ? 'Critical warning' : item.level === 'high' ? 'High risk' : item.level === 'caution' ? 'Needs review' : 'No strong signals'}</div><div className="history-score">{item.score}<span>/100</span></div><div className="history-date">{formatTime(item.checkedAt)}</div></div>;
}

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return <div className="empty-state"><div className="empty-state-icon"><History size={20} /></div><strong>{title}</strong><p>{body}</p></div>;
}

function PrivacyDetail({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return <div className="privacy-detail"><div className="privacy-detail-icon">{icon}</div><div><strong>{title}</strong><p>{body}</p></div></div>;
}

function CpuIcon() { return <Activity size={19} />; }
function DatabaseIcon() { return <ShieldCheck size={19} />; }
function NetworkIcon() { return <Globe2 size={19} />; }

export default App;
