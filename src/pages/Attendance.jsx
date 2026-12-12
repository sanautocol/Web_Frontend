import React, { useState, useEffect } from 'react';

// Column widths always add up to exactly 100%: when one changes, the others share the rest in proportion.
const MIN = 3;
const fit = (cols, i, v) => {
  const n = cols.length;
  if (n === 1) return [{ ...cols[0], width: 100 }];
  v = Math.min(Math.max(Math.round(+v) || MIN, MIN), 100 - MIN * (n - 1));
  const rest = 100 - v,
    others = cols.map((c, j) => (j === i ? 0 : +c.width || MIN)),
    sum = others.reduce((t, w) => t + w, 0) || 1;
  const w = cols.map((_, j) => (j === i ? v : Math.max(MIN, Math.round((others[j] * rest) / sum))));
  let diff = 100 - w.reduce((t, x) => t + x, 0);
  while (diff !== 0) {
    // put the rounding difference on the widest other column
    const k = w.reduce((b, x, j) => (j !== i && (b < 0 || (diff > 0 ? x > w[b] : x > w[b] && x + diff >= MIN)) ? j : b), -1);
    w[k] += diff;
    diff = 100 - w.reduce((t, x) => t + x, 0);
  }
  return cols.map((c, j) => ({ ...c, width: w[j] }));
};
function Pct({ value, onCommit }) {
  const [t, setT] = useState(String(value));
  useEffect(() => setT(String(value)), [value]);
  const go = () => onCommit(t);
  return <input type="number" min="3" max="97" value={t} onChange={(e) => setT(e.target.value)} onBlur={go} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), go())} />;
}
import { api, fileFrom } from '../lib/api.js';
import { today, longDate } from '../lib/constants.js';
import { Icon, toast, DownloadMenu } from '../ui.jsx';

const DEFAULT = [
  { name: 'Sr. No.', width: 8, auto: true },
  { name: 'Name', width: 42, auto: false },
  { name: 'Signature', width: 30, auto: false },
  { name: 'Remarks', width: 20, auto: false },
];
export function Attendance({ user }) {
  const admin = user.role === 'admin',
    [hods, setHods] = useState([]),
    [f, setF] = useState({
      department: admin ? '' : user.department,
      date: today(),
      teacher: '',
      title: 'Attendance Sheet',
      rows: 30,
      hod: admin ? '' : user.hodName || '',
      convener: '',
      columns: DEFAULT,
    }),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    admin && api('users').then(setHods);
  }, []);
  const set = (p) => setF((x) => ({ ...x, ...p })),
    col = (i, p) => set({ columns: f.columns.map((c, j) => (j === i ? { ...c, ...p } : c)) }),
    total = f.columns.reduce((t, c) => t + (+c.width || 0), 0),
    addCol = () => {
      const n = f.columns.length + 1,
        cols = [...f.columns, { name: '', width: Math.round(100 / n), auto: false }];
      set({ columns: fit(cols, n - 1, Math.round(100 / n)) });
    },
    removeCol = (i) => {
      const cols = f.columns.filter((_, j) => j !== i),
        j = cols.reduce((b, c, k) => (+c.width > +cols[b].width ? k : b), 0);
      set({ columns: fit(cols, j, +cols[j].width + (+f.columns[i].width || 0)) });
    },
    pickDept = (dep) => set({ department: dep, hod: hods.find((h) => h.department === dep)?.hodName || '' });
  const go = async (format, open) => {
    if (!f.columns.length) return toast('Add at least one column');
    if (f.columns.some((c) => !c.name.trim())) return toast('Every column needs a heading');
    setBusy(true);
    await fileFrom(`attendance/export/${format}`, f, `attendance-sheet.${format}`, open);
    setBusy(false);
  };
  const n = Math.min(Math.max(+f.rows || 1, 1), 300),
    shown = Math.min(n, 6);
  return (
    <>
      <div className="card">
        <div className="grid">
          {admin ? (
            <label>
              Department
              <select value={f.department} onChange={(e) => pickDept(e.target.value)}>
                <option value="">Select department</option>
                {hods.map((h) => (
                  <option key={h._id}>{h.department}</option>
                ))}
              </select>
            </label>
          ) : (
            <label>
              Department
              <input readOnly className="auto" value={f.department} />
            </label>
          )}
          <label>
            Date
            <input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} />
          </label>
          <label>
            Teacher name
            <input value={f.teacher} onChange={(e) => set({ teacher: e.target.value })} />
          </label>
          <label>
            Sheet title (optional)
            <input value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Attendance Sheet – Workshop" />
          </label>
          <label>
            Number of rows
            <input type="number" min="1" max="300" value={f.rows} onChange={(e) => set({ rows: e.target.value })} />
          </label>
          <label>
            Head of department name (optional)
            <input value={f.hod} onChange={(e) => set({ hod: e.target.value })} placeholder="Leave empty for a blank line" />
          </label>
          <label>
            Convener name (optional)
            <input value={f.convener} onChange={(e) => set({ convener: e.target.value })} placeholder="Leave empty for a blank line" />
          </label>
        </div>

        <h3 className="sec">Columns</h3>
        <p className="count" style={{ marginTop: 0 }}>
          Give each column a heading and a width in percent; the other columns adjust automatically so the total is always 100%. Tick “Number” to fill 1, 2, 3… automatically.
        </p>
        {f.columns.map((c, i) => (
          <div className="attcol" key={i}>
            <label>
              Column {i + 1} heading
              <input value={c.name} maxLength={40} onChange={(e) => col(i, { name: e.target.value })} />
            </label>
            <label>
              Width %
              <Pct value={c.width} onCommit={(v) => set({ columns: fit(f.columns, i, v) })} />
            </label>
            <label className="tick">
              <input type="checkbox" checked={c.auto} onChange={(e) => col(i, { auto: e.target.checked })} /> Number
            </label>
            <button type="button" className="sm danger" disabled={f.columns.length < 2} onClick={() => removeCol(i)}>
              Remove
            </button>
          </div>
        ))}
        <div className="row">
          <span>
            <button type="button" className="ghost" disabled={f.columns.length >= 8} onClick={addCol}>
              <Icon n="plus" /> Add column
            </button>
          </span>
          <b className="okk">Total width: {total}% (adjusts automatically)</b>
        </div>
      </div>

      <h2>Preview</h2>
      <div className="card prevcard">
        <div className="sheetprev">
          <div className="sp-head">
            <img src="/logo.png" alt="" />
            <div>
              <small>Accredited by NAAC with 'A' Grade</small>
              <b>SANGAMESHWAR COLLEGE, SOLAPUR</b>
              <small>AUTONOMOUS</small>
            </div>
          </div>
          <p className="sp-title">
            {f.department && <>Department of {f.department}<br /></>}
            {f.title || 'Attendance Sheet'}
          </p>
          <p className="sp-meta">
            <span><b>Date:</b> {longDate(f.date)}</span>
            <span><b>Teacher:</b> {f.teacher}</span>
          </p>
          <table>
            <thead>
              <tr>
                {f.columns.map((c, i) => (
                  <th key={i} style={{ width: (c.width * 100) / (total || 1) + '%' }}>{c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: shown }, (_, r) => (
                <tr key={r}>
                  {f.columns.map((c, i) => (
                    <td key={i}>{c.auto ? r + 1 : ''}</td>
                  ))}
                </tr>
              ))}
              {n > shown && (
                <tr>
                  <td colSpan={f.columns.length} className="more">… {n - shown} more rows</td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="sp-foot">
            <div><i />Convener<small>{f.convener}</small></div>
            <div><i />Head of Department<small>{f.hod}</small></div>
          </div>
        </div>
        <div className="qracts">
          <DownloadMenu
            disabled={busy}
            items={[
              { label: 'View PDF', onClick: () => go('pdf', true) },
              { label: 'Download PDF', onClick: () => go('pdf') },
              { label: 'Download Word', onClick: () => go('docx') },
            ]}
          />
        </div>
      </div>
    </>
  );
}
