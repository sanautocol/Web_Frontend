import React, { useState, useEffect, useRef } from 'react';
import { api, openFile } from '../lib/api.js';
import { toast, Icon, DownloadMenu } from '../ui.jsx';
import { today } from '../lib/constants.js';

const SEMS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].map((s) => 'Semester ' + s);
const withCur = (list, cur) => (cur && !list.includes(cur) ? [...list, cur] : list);
const pso = () => ({ title: '', description: '' });
const course = () => ({ className: '', semester: '', title: '', code: '', cos: [''] });
const blank = (user) => ({
  department: user.role === 'admin' ? '' : user.department || '',
  courseTitle: '',
  date: today(),
  psos: [pso()],
  courses: [course()],
});

export function Outcomes({ user, lists = [] }) {
  const opts = (k, d = []) => lists.find((l) => !l.parent && l.key === k)?.values || d,
    [rows, setRows] = useState([]),
    [edit, setEdit] = useState(),
    [f, setF] = useState(() => blank(user)),
    [busy, setBusy] = useState(false),
    top = useRef(),
    load = () => api('outcomes').then(setRows);
  useEffect(() => {
    load();
  }, []);
  const set = (patch) => setF((p) => ({ ...p, ...patch })),
    setPso = (i, patch) => set({ psos: f.psos.map((x, j) => (j === i ? { ...x, ...patch } : x)) }),
    setCourse = (i, patch) => set({ courses: f.courses.map((x, j) => (j === i ? { ...x, ...patch } : x)) }),
    setCo = (i, k, v) => setCourse(i, { cos: f.courses[i].cos.map((x, j) => (j === k ? v : x)) });
  const reset = () => {
    setEdit();
    setF(blank(user));
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!f.department.trim()) return toast('Enter the name of the department');
    setBusy(true);
    try {
      await api('outcomes' + (edit ? '/' + edit._id : ''), edit ? 'PUT' : 'POST', { data: f });
      toast(edit ? 'Updated' : 'Saved');
      reset();
      load();
    } finally {
      setBusy(false);
    }
  };
  const open = (o) => {
    const d = o.data;
    setEdit(o);
    setF({
      department: d.department || '',
      courseTitle: d.courseTitle || '',
      date: d.date || today(),
      psos: d.psos?.length ? d.psos : [pso()],
      courses: d.courses?.length ? d.courses.map((c) => ({ ...c, cos: c.cos?.length ? c.cos : [''] })) : [course()],
    });
    top.current?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <>
      <form className="card momform" onSubmit={submit} ref={top}>
        <div className="momhead">
          <img src="/logo.png" alt="College logo" />
          <div>
            <small>Shri Sangameshwar Education Society, Solapur</small>
            <b>Sangameshwar College, Solapur (Autonomous)</b>
            <span>Programme Outcomes (POs), PSOs and Course Outcomes (COs)</span>
          </div>
        </div>
        {edit && (
          <p className="count">
            Editing a saved record. <button type="button" className="link sm" onClick={reset}>Cancel and start a new one</button>
          </p>
        )}
        <div className="grid">
          <label>
            Name of the department
            <input value={f.department} placeholder="e.g. Geography (NEP2020) III" onChange={(e) => set({ department: e.target.value })} />
          </label>
          <label>
            Course title
            <input value={f.courseTitle} placeholder="e.g. B. A. Geography" onChange={(e) => set({ courseTitle: e.target.value })} />
          </label>
          <label>
            Date
            <input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} />
          </label>
        </div>

        <h3 className="sec">Programme Specific Outcomes (PSOs)</h3>
        {f.psos.map((p, i) => (
          <div className="outbox" key={i}>
            <b className="outno">PSO {i + 1}</b>
            <label>
              PSO title
              <input value={p.title} onChange={(e) => setPso(i, { title: e.target.value })} />
            </label>
            <label>
              Description
              <textarea rows={3} value={p.description} onChange={(e) => setPso(i, { description: e.target.value })} />
            </label>
            <button type="button" className="sm danger" onClick={() => set({ psos: f.psos.filter((_, j) => j !== i) })}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="ghost" onClick={() => set({ psos: [...f.psos, pso()] })}>
          <Icon n="plus" /> Add PSO {f.psos.length + 1}
        </button>

        <h3 className="sec">Courses and Course Outcomes (COs)</h3>
        {f.courses.map((c, i) => (
          <fieldset className="coursebox" key={i}>
            <legend>Course {i + 1}</legend>
            <div className="grid">
              <label>
                Class name
                <select value={c.className} onChange={(e) => setCourse(i, { className: e.target.value })}>
                  <option value="">Select class</option>
                  {withCur(opts('PO - Class Name'), c.className).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Semester
                <select value={c.semester} onChange={(e) => setCourse(i, { semester: e.target.value })}>
                  <option value="">Select semester</option>
                  {withCur(opts('PO - Semester', SEMS), c.semester).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Title
                <input value={c.title} placeholder="e.g. Regional Planning and Development" onChange={(e) => setCourse(i, { title: e.target.value })} />
              </label>
              <label>
                Subject code
                <input value={c.code} placeholder="e.g. 25MJ09151" onChange={(e) => setCourse(i, { code: e.target.value })} />
              </label>
            </div>
            {c.cos.map((t, k) => (
              <div className="coline" key={k}>
                <b>CO{k + 1}</b>
                <textarea rows={2} aria-label={`CO${k + 1} description`} value={t} placeholder="Description" onChange={(e) => setCo(i, k, e.target.value)} />
                <button type="button" className="sm danger" onClick={() => setCourse(i, { cos: c.cos.filter((_, j) => j !== k) })}>
                  Remove
                </button>
              </div>
            ))}
            <div className="row2">
              <button type="button" className="ghost" onClick={() => setCourse(i, { cos: [...c.cos, ''] })}>
                <Icon n="plus" /> Add CO{c.cos.length + 1}
              </button>
              <button type="button" className="sm danger" onClick={() => set({ courses: f.courses.filter((_, j) => j !== i) })}>
                Remove this course
              </button>
            </div>
          </fieldset>
        ))}
        <button type="button" className="ghost" onClick={() => set({ courses: [...f.courses, course()] })}>
          <Icon n="plus" /> Add another course section
        </button>

        <div className="row">
          <span className="count">The college header, table, signature space and Head of Department block are added automatically in the PDF and Word file.</span>
          <button disabled={busy}>{busy ? 'Saving…' : edit ? 'Update' : 'Save'}</button>
        </div>
      </form>

      <h2>Saved records</h2>
      <div className="card">
        {rows.map((o) => (
          <p key={o._id} className="row">
            <span>
              <b>{o.data.department}</b>
              <br />
              <small className="count">
                {o.data.courseTitle && o.data.courseTitle + ' · '}
                {o.data.psos?.length || 0} PSO(s) · {o.data.courses?.length || 0} course(s)
              </small>
            </span>
            <span>
              <DownloadMenu

                className="sm"

                items={[

                  { label: 'View PDF', onClick: () => openFile(`outcomes/${o._id}/export/pdf?inline=1`, '', true) },

                  { label: 'Download PDF', onClick: () => openFile(`outcomes/${o._id}/export/pdf`, 'COs-PSOs.pdf') },

                  { label: 'Download Word', onClick: () => openFile(`outcomes/${o._id}/export/docx`, 'COs-PSOs.docx') },

                ]}

              />
              <button className="sm ghost" onClick={() => open(o)}>Edit</button>
              <button
                className="sm danger"
                onClick={async () => {
                  if (confirm('Delete this record?')) {
                    await api('outcomes/' + o._id, 'DELETE');
                    load();
                  }
                }}
              >
                Delete
              </button>
            </span>
          </p>
        ))}
        {!rows.length && <p className="count">Nothing saved yet. Fill in the form above and press Save.</p>}
      </div>
    </>
  );
}
