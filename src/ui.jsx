import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
const PATHS = {
  Dashboard: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  Departments: 'M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h.01M15 10h.01M12 10h.01',
  Dropdowns: 'M4 6h16M4 12h10M4 18h16M18 11l2 2 2-2',
  'Home page': 'M12 3l9 5-9 5-9-5 9-5zM5 11v5c0 1.5 3 3 7 3s7-1.5 7-3v-5',
  'Create activity': 'M12 5v14M5 12h14',
  'All records': 'M8 4h12v16H8zM4 8v12h12M11 9h6M11 13h6',
  Analytics: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  Profile: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6L6 18',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  out: 'M10 4H5v16h5M15 8l4 4-4 4M9 12h10',
  check: 'M5 12l5 5 9-10',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  month: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4',
  inbox: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
  file: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  'Create Program Outcome (PO)': 'M12 3l9 4-9 4-9-4 9-4zM7 10v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5M21 7v6',
  'Create Teaching Plan': 'M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h4',
  'MoM summary': 'M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5',
  'Attendance sheet': 'M4 4h16v16H4zM4 9h16M4 14h16M10 4v16',
  plus: 'M12 5v14M5 12h14',
  down: 'M6 9l6 6 6-6',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
};
export const Icon = ({ n }) => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[n] || PATHS.file} />
  </svg>
);
export const Skeleton = () => (
  <div className="card" aria-busy="true">
    {[70, 90, 55, 80].map((w) => (
      <div key={w} className="skel" style={{ width: w + '%' }} />
    ))}
  </div>
);
export const toast = (message) => dispatchEvent(new CustomEvent('toast', { detail: message }));
export function Toasts() {
  const [list, set] = useState([]);
  useEffect(() => {
    const add = (e) => {
      const t = { id: Math.random(), text: e.detail };
      set((l) => [...l, t]);
      setTimeout(() => set((l) => l.filter((x) => x !== t)), 4000);
    };
    addEventListener('toast', add);
    return () => removeEventListener('toast', add);
  }, []);
  return (
    <div className="toasts" role="status">
      {list.map((t) => (
        <div key={t.id}>{t.text}</div>
      ))}
    </div>
  );
}
export function CountUp({ to }) {
  const [n, set] = useState(0);
  useEffect(() => {
    let f, start;
    const tick = (t) => {
      start ??= t;
      const k = Math.min((t - start) / 900, 1);
      set(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [to]);
  return n;
}
const MAX = 10e6;
// Annexure uploader: JPG / PNG / PDF, many files, each with its own caption.
// value = { keep: [{ path, caption }], add: [{ id, file, url, caption }] } is owned by the form.
export function Annex({ label, value, onChange }) {
  const { keep, add } = value,
    pick = (list) => {
      const ok = [];
      for (const f of list) {
        if (!/^(image\/(png|jpeg)|application\/pdf)$/.test(f.type)) toast(f.name + ': only JPG, PNG or PDF files');
        else if (f.size > MAX) toast(f.name + ' is larger than 10 MB');
        else
          ok.push({
            id: Math.random(),
            file: f,
            caption: '',
            url: f.type === 'application/pdf' ? '' : URL.createObjectURL(f),
          });
      }
      onChange({ ...value, add: [...add, ...ok] });
    },
    setKeep = (i, v) => onChange({ ...value, keep: keep.map((x, j) => (j === i ? { ...x, ...v } : x)) }),
    setAdd = (id, v) => onChange({ ...value, add: add.map((x) => (x.id === id ? { ...x, ...v } : x)) });
  return (
    <div className="annexbox">
      <div className="drop">
        <b>{label}</b>
        <span>Drop files here or tap to choose. JPG, PNG or PDF, up to 10 MB each. Add as many as you need.</span>
        <input
          type="file"
          aria-label={label}
          accept="image/png,image/jpeg,application/pdf"
          multiple
          onChange={(e) => {
            pick([...e.target.files]);
            e.target.value = '';
          }}
        />
      </div>
      {keep.length + add.length > 0 && (
        <ul className="annlist">
          {keep.map((x, i) => (
            <li key={x.path}>
              <img src={x.path} alt="" />
              <input
                placeholder="Caption or description (optional)"
                aria-label="Caption"
                value={x.caption}
                maxLength={300}
                onChange={(e) => setKeep(i, { caption: e.target.value })}
              />
              <button
                type="button"
                className="sm danger"
                aria-label="Remove"
                onClick={() => onChange({ ...value, keep: keep.filter((_, j) => j !== i) })}
              >
                Remove
              </button>
            </li>
          ))}
          {add.map((x) => (
            <li key={x.id}>
              {x.url ? <img src={x.url} alt="" /> : <span className="pdfico">PDF</span>}
              <input
                placeholder={x.url ? 'Caption or description (optional)' : 'Caption for this PDF (optional)'}
                aria-label="Caption"
                value={x.caption}
                maxLength={300}
                onChange={(e) => setAdd(x.id, { caption: e.target.value })}
              />
              <button
                type="button"
                className="sm danger"
                aria-label="Remove"
                onClick={() => {
                  x.url && URL.revokeObjectURL(x.url);
                  onChange({ ...value, add: add.filter((y) => y !== x) });
                }}
              >
                Remove
              </button>
              <small>{x.file.name}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Drop-down with a tick box for every option (several can be chosen).
export function MultiSelect({ label, options, value, onChange }) {
  const [open, setOpen] = useState(false),
    box = useRef();
  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false),
      esc = (e) => e.key === 'Escape' && setOpen(false);
    addEventListener('mousedown', away);
    addEventListener('touchstart', away);
    addEventListener('keydown', esc);
    return () => {
      removeEventListener('mousedown', away);
      removeEventListener('touchstart', away);
      removeEventListener('keydown', esc);
    };
  }, [open]);
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : options.filter((x) => x === o || value.includes(x)));
  return (
    <div className="multi" ref={box}>
      <span className="mlabel">{label}</span>
      <button type="button" className="mbtn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={value.length ? '' : 'ph'}>{value.length ? value.join(', ') : 'Select one or more'}</span>
        <Icon n="down" />
      </button>
      {open && (
        <div className="mlist" role="listbox" aria-multiselectable="true">
          {options.map((o) => (
            <label key={o}>
              <input type="checkbox" checked={value.includes(o)} onChange={() => toggle(o)} />
              {o}
            </label>
          ))}
          {!options.length && <p className="count">No options yet. Add them under Dropdowns.</p>}
        </div>
      )}
    </div>
  );
}

// A list of names: type a name and press Enter (or paste several lines).
export function NameList({ label, value, onChange }) {
  const [t, setT] = useState(''),
    add = () => {
      const n = t.split(/[\n;]+/).map((x) => x.trim()).filter(Boolean);
      n.length && onChange([...value, ...n]);
      setT('');
    };
  return (
    <div className="names">
      <b>
        {label} <span className="badge">{value.length}</span>
      </b>
      <div className="nameadd">
        <input
          value={t}
          placeholder="Type a name, press Enter"
          aria-label={'Add to ' + label}
          onChange={(e) => setT(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
        />
        <button type="button" className="ghost" onClick={add} aria-label="Add name">
          <Icon n="plus" />
        </button>
      </div>
      <ol>
        {value.map((n, i) => (
          <li key={i}>
            <span>{n}</span>
            <button type="button" className="chip" aria-label={'Remove ' + n} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              ×
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

// One "Download" button that opens a small menu. items: { label, onClick } or { heading } for a group title.
// The menu is drawn on <body> so table rows, cards and overlays never clip it.
export function DownloadMenu({ items, label = 'Download', className = '', disabled }) {
  const [pos, setPos] = useState(null),
    btn = useRef(),
    menu = useRef(),
    close = () => setPos(null);
  const toggle = () => {
    if (pos) return close();
    const r = btn.current.getBoundingClientRect(),
      w = 230,
      h = items.length * 40 + 16,
      up = r.bottom + h + 8 > innerHeight && r.top > h;
    setPos({
      left: Math.max(8, Math.min(r.right - w, innerWidth - w - 8)),
      top: up ? undefined : r.bottom + 4,
      bottom: up ? innerHeight - r.top + 4 : undefined,
      w,
    });
  };
  useEffect(() => {
    if (!pos) return;
    const away = (e) => !menu.current?.contains(e.target) && !btn.current?.contains(e.target) && close(),
      key = (e) => e.key === 'Escape' && (close(), btn.current?.focus());
    addEventListener('mousedown', away);
    addEventListener('touchstart', away);
    addEventListener('keydown', key);
    addEventListener('resize', close);
    addEventListener('scroll', close, true);
    return () => {
      removeEventListener('mousedown', away);
      removeEventListener('touchstart', away);
      removeEventListener('keydown', key);
      removeEventListener('resize', close);
      removeEventListener('scroll', close, true);
    };
  }, [pos]);
  return (
    <>
      <button type="button" ref={btn} className={className} disabled={disabled} aria-haspopup="menu" aria-expanded={!!pos} onClick={toggle}>
        <Icon n="download" /> {label} <Icon n="down" />
      </button>
      {pos &&
        createPortal(
          <div className="dlmenu" role="menu" ref={menu} style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.w }}>
            {items.map((it, i) =>
              it.heading ? (
                <small key={i}>{it.heading}</small>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  key={i}
                  onClick={() => {
                    close();
                    it.onClick();
                  }}
                >
                  {it.label}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
