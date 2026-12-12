import React, { useState, useEffect, useRef } from 'react';
import { api, openFile } from '../lib/api.js';
import { toast, Icon, MultiSelect, DownloadMenu } from '../ui.jsx';

const SEMS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const BLOOMS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];
const MODES = ['Online', 'Offline', 'Hybrid'];
const TYPES = ['CAT I', 'CAT II', 'CAT III', 'SEE'];
const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
const withCur = (list, cur) => (cur && !list.includes(cur) ? [...list, cur] : list);
const unit = () => ({ topic: '', hours: '', from: '', to: '', aids: [] });
const blank = (user) => ({
  faculty: user.role === 'admin' ? '' : user.hodName || '',
  department: user.role === 'admin' ? '' : user.department || '',
  academicYear: '',
  courseTitle: '',
  programme: '',
  semester: '',
  code: '',
  credits: '',
  contactHours: '',
  totalHours: '',
  los: [''],
  cos: [{ description: '', bloom: '' }],
  methods: [],
  units: [unit()],
  assess: TYPES.map((type) => ({ type, mode: '', weight: '', cos: [] })),
  resources: [''],
});

export function TeachingPlan({ user, lists }) {
  const opts = (k, d = []) => lists.find((l) => !l.parent && l.key === k)?.values || d,
    [rows, setRows] = useState([]),
    [edit, setEdit] = useState(),
    [f, setF] = useState(() => blank(user)),
    [busy, setBusy] = useState(false),
    top = useRef(),
    load = () => api('plans').then(setRows);
  useEffect(() => {
    load();
  }, []);
  const set = (patch) => setF((p) => ({ ...p, ...patch })),
    upd = (key, i, patch) => set({ [key]: f[key].map((x, j) => (j === i ? { ...x, ...patch } : x)) }),
    updText = (key, i, v) => set({ [key]: f[key].map((x, j) => (j === i ? v : x)) }),
    del = (key, i) => set({ [key]: f[key].filter((_, j) => j !== i) });
  const reset = () => {
    setEdit();
    setF(blank(user));
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!f.department.trim()) return toast('Enter the name of the department');
    if (!f.courseTitle.trim()) return toast('Enter the course title');
    setBusy(true);
    try {
      await api('plans' + (edit ? '/' + edit._id : ''), edit ? 'PUT' : 'POST', { data: f });
      toast(edit ? 'Updated' : 'Saved');
      reset();
      load();
    } finally {
      setBusy(false);
    }
  };
  const open = (o) => {
    const d = o.data,
      b = blank(user);
    setEdit(o);
    setF({
      ...b,
      ...d,
      los: d.los?.length ? d.los : [''],
      cos: d.cos?.length ? d.cos : b.cos,
      units: d.units?.length ? d.units : b.units,
      resources: d.resources?.length ? d.resources : [''],
      assess: TYPES.map((t) => d.assess?.find((a) => a.type === t) || { type: t, mode: '', weight: '', cos: [] }),
    });
    top.current?.scrollIntoView({ behavior: 'smooth' });
  };
  const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const nCo = f.cos.length;
  // programme list: keep an older saved value selectable even if the admin later removed it
  const progs = [...new Set([...opts('Programme / Class'), ...(f.programme ? [f.programme] : [])])];
  const methods = [...new Set([...opts('Teaching Methodology'), ...f.methods])];
  return (
    <>
      <form className="card momform" onSubmit={submit} ref={top}>
        <div className="momhead">
          <img src="/logo.png" alt="College logo" />
          <div>
            <small>Sangameshwar College, Solapur (Autonomous)</small>
            <b>Teaching Plan{f.academicYear && ' for the Academic Year ' + f.academicYear}</b>
            <span>Department of {f.department || '…'}</span>
          </div>
        </div>
        {edit && (
          <p className="count">
            Editing a saved plan. <button type="button" className="link sm" onClick={reset}>Cancel and start a new one</button>
          </p>
        )}
        <div className="grid">
          <label>
            Name of the faculty
            <input value={f.faculty} onChange={(e) => set({ faculty: e.target.value })} />
          </label>
          <label>
            Department
            <input value={f.department} placeholder="e.g. Marathi" onChange={(e) => set({ department: e.target.value })} />
          </label>
          <label>
            Academic year
            <input value={f.academicYear} placeholder="e.g. 2025-26" onChange={(e) => set({ academicYear: e.target.value })} />
          </label>
          <label>
            Course title
            <input value={f.courseTitle} onChange={(e) => set({ courseTitle: e.target.value })} />
          </label>
          <label>
            Programme
            <select value={f.programme} onChange={(e) => set({ programme: e.target.value })}>
              <option value="">Select programme</option>
              {progs.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Semester
            <select value={f.semester} onChange={(e) => set({ semester: e.target.value })}>
              <option value="">Select semester</option>
              {withCur(opts('Plan - Semester', SEMS), f.semester).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Subject code
            <input value={f.code} onChange={(e) => set({ code: e.target.value })} />
          </label>
          <label>
            No. of credits
            <input type="number" min="0" value={f.credits} onChange={(e) => set({ credits: e.target.value })} />
          </label>
          <label>
            Contact hours per week
            <input type="number" min="0" value={f.contactHours} onChange={(e) => set({ contactHours: e.target.value })} />
          </label>
          <label>
            Total contact hours
            <input type="number" min="0" value={f.totalHours} onChange={(e) => set({ totalHours: e.target.value })} />
          </label>
        </div>

        <h3 className="sec">1. Learning Objectives: Students will able:</h3>
        {f.los.map((t, i) => (
          <div className="coline" key={i}>
            <b>LO{i + 1}</b>
            <textarea rows={2} aria-label={`LO${i + 1}`} value={t} placeholder="Paste or type the objective" onChange={(e) => updText('los', i, e.target.value)} />
            <button type="button" className="sm danger" onClick={() => del('los', i)}>Remove</button>
          </div>
        ))}
        <button type="button" className="ghost" onClick={() => set({ los: [...f.los, ''] })}>
          <Icon n="plus" /> Add LO{f.los.length + 1}
        </button>

        <h3 className="sec">2. Course Outcomes (COs)</h3>
        {f.cos.map((c, i) => (
          <div className="coline bl" key={i}>
            <b>CO {i + 1}</b>
            <textarea rows={2} aria-label={`CO ${i + 1} description`} value={c.description} placeholder="Course outcome description" onChange={(e) => upd('cos', i, { description: e.target.value })} />
            <select aria-label="Blooms level" value={c.bloom} onChange={(e) => upd('cos', i, { bloom: e.target.value })}>
              <option value="">Blooms level</option>
              {withCur(opts('Plan - Blooms Level', BLOOMS), c.bloom).map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
            <button type="button" className="sm danger" onClick={() => del('cos', i)}>Remove</button>
          </div>
        ))}
        <button type="button" className="ghost" onClick={() => set({ cos: [...f.cos, { description: '', bloom: '' }] })}>
          <Icon n="plus" /> Add CO {nCo + 1}
        </button>

        <h3 className="sec">3. Teaching Methodology</h3>
        <div className="checks2">
          {methods.map((m) => (
            <label key={m} className="tick">
              <input type="checkbox" checked={f.methods.includes(m)} onChange={() => set({ methods: toggle(f.methods, m) })} />
              {m}
            </label>
          ))}
          {!methods.length && <p className="count">No options yet. The super admin can add them under Dropdowns → Teaching Methodology.</p>}
        </div>

        <h3 className="sec">4. Unit-wise Teaching Plan</h3>
        {f.units.map((u, i) => (
          <fieldset className="coursebox" key={i}>
            <legend>Unit {roman[i] || i + 1}</legend>
            <label>
              Topic
              <textarea rows={3} value={u.topic} placeholder="Paste or type the topic and its description" onChange={(e) => upd('units', i, { topic: e.target.value })} />
            </label>
            <div className="grid">
              <label>
                Hours required
                <input type="number" min="0" value={u.hours} onChange={(e) => upd('units', i, { hours: e.target.value })} />
              </label>
              <label>
                Duration from
                <input type="date" value={u.from} onChange={(e) => upd('units', i, { from: e.target.value })} />
              </label>
              <label>
                Duration to
                <input type="date" value={u.to} onChange={(e) => upd('units', i, { to: e.target.value })} />
              </label>
              <MultiSelect label="Teaching aids / resources" options={opts('Teaching Aids / Resources')} value={u.aids} onChange={(v) => upd('units', i, { aids: v })} />
            </div>
            <div className="row2">
              <span />
              <button type="button" className="sm danger" onClick={() => del('units', i)}>Remove this unit</button>
            </div>
          </fieldset>
        ))}
        <button type="button" className="ghost" onClick={() => set({ units: [...f.units, unit()] })}>
          <Icon n="plus" /> Add unit {roman[f.units.length] || f.units.length + 1}
        </button>

        <h3 className="sec">5. Assessment Methods</h3>
        {f.assess.map((a, i) => (
          <fieldset className="coursebox" key={a.type}>
            <legend>{a.type}</legend>
            <div className="grid">
              <label>
                Mode
                <select value={a.mode} onChange={(e) => upd('assess', i, { mode: e.target.value })}>
                  <option value="">Select mode</option>
                  {withCur(opts('Plan - Assessment Mode', MODES), a.mode).map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label>
                Weightage of marks (%)
                <input value={a.weight} placeholder="e.g. 20% or 20% Best 2" onChange={(e) => upd('assess', i, { weight: e.target.value })} />
              </label>
            </div>
            <b className="mlabel">CO covered</b>
            <div className="checks2 inline">
              {f.cos.map((_, k) => (
                <label key={k} className="tick">
                  <input type="checkbox" checked={a.cos.includes(k + 1)} onChange={() => upd('assess', i, { cos: toggle(a.cos, k + 1).sort((x, y) => x - y) })} />
                  CO {k + 1}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <h3 className="sec">6. Learning Resources</h3>
        {f.resources.map((t, i) => (
          <div className="coline rs" key={i}>
            <input aria-label={`Resource ${i + 1}`} value={t} placeholder="Textbook, reference book, online material, lecture notes…" onChange={(e) => updText('resources', i, e.target.value)} />
            <button type="button" className="sm danger" onClick={() => del('resources', i)}>Remove</button>
          </div>
        ))}
        <button type="button" className="ghost" onClick={() => set({ resources: [...f.resources, ''] })}>
          <Icon n="plus" /> Add resource
        </button>

        <div className="row">
          <span className="count">Header, tables, signature line and Head of Department block are added automatically in the PDF and Word file.</span>
          <button disabled={busy}>{busy ? 'Saving…' : edit ? 'Update plan' : 'Save plan'}</button>
        </div>
      </form>

      <h2>Saved teaching plans</h2>
      <div className="card">
        {rows.map((o) => (
          <p key={o._id} className="row">
            <span>
              <b>{o.data.courseTitle}</b>
              <br />
              <small className="count">
                {o.data.department} · {o.data.programme} {o.data.semester && 'Sem ' + o.data.semester} · {o.data.faculty}
              </small>
            </span>
            <span>
              <DownloadMenu

                className="sm"

                items={[

                  { label: 'View PDF', onClick: () => openFile(`plans/${o._id}/export/pdf?inline=1`, '', true) },

                  { label: 'Download PDF', onClick: () => openFile(`plans/${o._id}/export/pdf`, 'teaching-plan.pdf') },

                  { label: 'Download Word', onClick: () => openFile(`plans/${o._id}/export/docx`, 'teaching-plan.docx') },

                ]}

              />
              <button className="sm ghost" onClick={() => open(o)}>Edit</button>
              <button
                className="sm danger"
                onClick={async () => {
                  if (confirm('Delete this plan?')) {
                    await api('plans/' + o._id, 'DELETE');
                    load();
                  }
                }}
              >
                Delete
              </button>
            </span>
          </p>
        ))}
        {!rows.length && <p className="count">Nothing saved yet. Fill in the form above and press Save plan.</p>}
      </div>
    </>
  );
}
