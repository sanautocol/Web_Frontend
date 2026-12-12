import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { api, download } from '../lib/api.js';
import { toast, DownloadMenu } from '../ui.jsx';
import { FIELDS, ANNEX, year } from '../lib/constants.js';
import { fitLayout } from '../lib/layout.js';
// Same layout as the PDF: one sheet per annexure, every image on it, frames hug the images.
function useSizes(srcs) {
  const [d, set] = useState({}),
    key = srcs.join('|');
  useEffect(() => {
    let live = true;
    srcs.forEach((s) => {
      const i = new Image(),
        put = (v) => live && set((p) => ({ ...p, [s]: v }));
      i.onload = () => put([i.naturalWidth, i.naturalHeight]);
      i.onerror = () => put([400, 300]);
      i.src = s;
    });
    return () => {
      live = false;
    };
  }, [key]);
  return srcs.every((s) => d[s]) ? srcs.map((s) => d[s]) : null;
}
const AW = 515,
  AH = 724;
function Sheet({ label, srcs, caps = [] }) {
  const sizes = useSizes(srcs),
    L = sizes && fitLayout(sizes.map((z, i) => [z[0], z[1], !!caps[i]]), AW, AH, 12, 7, 30);
  return (
    <section className="annex">
      <h3>{label}</h3>
      <div className="apage">
        {!L && <p className="wait">Loading images…</p>}
        {L &&
          L.items.map((f, i) => (
            <div
              key={srcs[i]}
              className="frame"
              style={{
                left: (100 * f.x) / AW + '%',
                top: (100 * f.y) / AH + '%',
                width: (100 * f.fw) / AW + '%',
                height: (100 * f.fh) / AH + '%',
              }}
            >
              <img
                src={srcs[i]}
                alt={caps[i] || label}
                style={{
                  left: (100 * (f.fw - f.w)) / 2 / f.fw + '%',
                  top: (100 * f.pad) / f.fh + '%',
                  width: (100 * f.w) / f.fw + '%',
                  height: (100 * f.h) / f.fh + '%',
                }}
              />
              {f.cap > 0 && caps[i] && (
                <figcaption style={{ top: (100 * (f.pad + f.h + 5)) / f.fh + '%' }}>{caps[i]}</figcaption>
              )}
            </div>
          ))}
      </div>
    </section>
  );
}

// Asks what the QR should open (signature, format, validity), then creates it.
function QrDialog({ a, close }) {
  const [o, setO] = useState({ signed: true, format: 'pdf', days: 30 }),
    [qr, setQr] = useState(),
    [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const r = await api(`activities/${a._id}/share`, 'POST', o),
        url = r.url || location.origin + r.path;
      setQr({
        url,
        local: r.local,
        img: await QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: 'M' }),
        expiresAt: r.expiresAt,
      });
    } catch (e) {
      // api() already showed the server's message; explain the one common cause.
      if (e.message === 'Not found') toast('QR needs the updated backend. Replace the backend folder and restart the server.');
    } finally {
      setBusy(false);
    }
  };
  const set = (k, v) => setO({ ...o, [k]: v });
  return createPortal(
    <div className="qrback" role="dialog" aria-modal="true" aria-label="Create QR code" onClick={close}>
      <div className="qrbox" onClick={(e) => e.stopPropagation()}>
        <h3>QR code for this report</h3>
        {!qr ? (
          <>
            <p className="qrnote">Anyone who scans the QR can download the report directly, without signing in.</p>
            <fieldset>
              <legend>Signature</legend>
              <label><input type="radio" checked={o.signed} onChange={() => set('signed', true)} /> With HOD signature</label>
              <label><input type="radio" checked={!o.signed} onChange={() => set('signed', false)} /> Without signature</label>
            </fieldset>
            <fieldset>
              <legend>File type</legend>
              <label><input type="radio" checked={o.format === 'pdf'} onChange={() => set('format', 'pdf')} /> PDF</label>
              <label><input type="radio" checked={o.format === 'docx'} onChange={() => set('format', 'docx')} /> Word (.docx)</label>
            </fieldset>
            <label className="qrsel">
              Link valid for
              <select value={o.days} onChange={(e) => set('days', Number(e.target.value))}>
                <option value={7}>7 days</option>
                <option value={30}>30 days</option>
                <option value={180}>6 months</option>
                <option value={0}>No expiry</option>
              </select>
            </label>
            <div className="qracts">
              <button onClick={make} disabled={busy}>{busy ? 'Creating…' : 'Create QR code'}</button>
              <button className="ghost" onClick={close}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <img className="qrimg" src={qr.img} alt="QR code" />
            <p className="qrnote">
              Scan to download the {o.format === 'pdf' ? 'PDF' : 'Word file'} {o.signed ? 'with' : 'without'} HOD signature.
              <br />
              {qr.expiresAt ? 'Valid until ' + new Date(qr.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'This link does not expire.'}
            </p>
            {qr.local && (
              <p className="qrwarn">
                This link only works on the computer running the server. To scan it from a phone, set APP_URL in
                backend/.env to your website address (or open this site using the computer’s network address), then
                create the QR again.
              </p>
            )}
            <div className="qracts">
              <a className="btn" href={qr.img} download={`qr-${a.department}-${a.data['Activity Type'] || 'report'}.png`.replace(/\s+/g, '_')}>Download QR image</a>
              <a className="btn ghost" href={qr.url} target="_blank" rel="noreferrer">Open link</a>
              <button className="ghost" onClick={() => navigator.clipboard?.writeText(qr.url).then(() => toast('Link copied'))}>Copy link</button>
              <button className="ghost" onClick={() => setQr()}>New QR</button>
              <button className="ghost" onClick={close}>Close</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function Report({ a, close }) {
  const [qr, setQr] = useState(false),
    // The on-screen sheet (and so Print) shows the HOD signature only when asked for.
    [signed, setSigned] = useState(false),
    file = (f, signed) => download(`activities/${a._id}/export/${f}?signed=${signed}`, `activity-report.${f}`),
    printIt = (s) => {
      setSigned(s);
      setTimeout(() => print(), 150);
    };
  return (
    <div className="overlay">
      <div className="bar">
        <DownloadMenu
          items={[
            { heading: 'With HOD signature' },
            { label: 'PDF', onClick: () => file('pdf', true) },
            { label: 'Word', onClick: () => file('docx', true) },
            { label: 'Print', onClick: () => printIt(true) },
            { heading: 'Without signature' },
            { label: 'PDF', onClick: () => file('pdf', false) },
            { label: 'Word', onClick: () => file('docx', false) },
            { label: 'Print', onClick: () => printIt(false) },
            { heading: 'Share' },
            { label: 'QR code', onClick: () => setQr(true) },
          ]}
        />
        <button onClick={close}>Close</button>
      </div>
      {qr && <QrDialog a={a} close={() => setQr(false)} />}
      <article className="paper">
        <header>
          <img src="/logo.png" alt="" />
          <div>
            Accredited by NAAC with 'A' Grade<h2>SANGAMESHWAR COLLEGE, SOLAPUR</h2>
            <b>AUTONOMOUS</b>
            <br />
            SOLAPUR - 413 001 (MAHARASHTRA)
          </div>
        </header>
        <h3>
          Department of {a.department}
          <br />
          {a.data['Activity Type']} Report
          <br />
          Academic Year {year(a)}
        </h3>
        <table>
          <tbody>
            {FIELDS.filter((k) => a.data[k]).map((k) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{a.data[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="sign">
          <div>
            <img className="stamp" src="/seal.png" alt="College seal" />
          </div>
          <div>
            {signed ? (
              <img src={a.signature || '/signature.png'} alt="HOD signature" />
            ) : (
              <div className="gap" />
            )}
            <b>{a.hodName}</b>
            <br />
            HOD, Department of {a.department}
            <br />
            Sangameshwar College, Solapur
          </div>
        </div>
        {Object.entries(ANNEX).map(
          ([k, l]) => a.files?.[k]?.length > 0 && <Sheet key={k} label={l} srcs={a.files[k]} caps={a.captions?.[k]} />,
        )}
      </article>
    </div>
  );
}
