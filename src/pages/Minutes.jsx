import React, { useState, useEffect, useRef } from 'react';
import { api, openFile } from '../lib/api.js';
import { today, longDate, time12 } from '../lib/constants.js';
import { NameList, toast, Icon, DownloadMenu } from '../ui.jsx';

const SIGN = [
  ['prepared', 'Prepared by'],
  ['verified', 'Verified by'],
  ['approved', 'Approved by'],
];
const blank = (user, hod) => ({
  department: user.role === 'admin' ? '' : user.department,
  title: 'Board of Studies – First Meeting',
  mode: 'Offline',
  room: '',
  link: '',
  chairperson: '',
  date: today(),
  time: '',
  present: [],
  absent: [],
  leave: [],
  agendas: [{ no: '1.1', title: '', description: '', resolution: '' }],
  sign: {
    prepared: { name: '', date: today(), signature: '' },
    verified: { name: '', date: today(), signature: '' },
    approved: { name: hod || '', date: today(), signature: '' },
  },
});
// next agenda number: 1.1 → 1.2, otherwise just count
const nextNo = (list) => {
  const m = /^(.*?)(\d+)$/.exec(list[list.length - 1]?.no || '');
  return m ? m[1] + (+m[2] + 1) : String(list.length + 1);
};

export function Minutes({ user }) {
  const admin = user.role === 'admin',
    [rows, setRows] = useState([]),
    [hods, setHods] = useState([]),
    [edit, setEdit] = useState(),
    [f, setF] = useState(() => blank(user, user.hodName)),
    [files, setFiles] = useState({}),
    [busy, setBusy] = useState(false),
    top = useRef(),
    load = () => api('minutes').then(setRows);
  useEffect(() => {
    load();
    admin && api('users').then(setHods);
  }, []);
  const hodOf = (dep) => (admin ? hods.find((h) => h.department === dep)?.hodName || '' : user.hodName),
    set = (patch) => setF((p) => ({ ...p, ...patch })),
    setSign = (k, patch) => setF((p) => ({ ...p, sign: { ...p.sign, [k]: { ...p.sign[k], ...patch } } })),
    setAgenda = (i, patch) => set({ agendas: f.agendas.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  const reset = () => {
    setEdit();
    setFiles({});
    setF(blank(user, user.hodName));
  };
  const chooseDept = (dep) => {
    // the Approved-by name follows the department's HOD, unless it was typed by hand
    const old = hodOf(f.department),
      cur = f.sign.approved.name;
    set({ department: dep });
    if (!cur || cur === old) setSign('approved', { name: hodOf(dep) });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (admin && !f.department) return toast('Choose the department');
    const out = new FormData();
    out.append('data', JSON.stringify(f));
    SIGN.forEach(([k]) => files[k] && out.append('sig_' + k, files[k]));
    setBusy(true);
    try {
      await api('minutes' + (edit ? '/' + edit._id : ''), edit ? 'PUT' : 'POST', out);
      toast(edit ? 'Minutes updated' : 'Minutes saved');
      reset();
      load();
    } finally {
      setBusy(false);
    }
  };
  const open = (m) => {
    setEdit(m);
    setFiles({});
    setF({ ...blank(user), ...m.data, department: m.department, sign: { ...blank(user).sign, ...m.data.sign } });
    top.current?.scrollIntoView({ behavior: 'smooth' });
  };
  const dep = f.department;
  return (
    <>
      <form className="card momform" onSubmit={submit} ref={top} onKeyDown={(e) => e.key === 'Enter' && e.target.tagName === 'INPUT' && e.preventDefault()}>
        <div className="momhead">
          <img src="/logo.png" alt="College logo" />
          <div>
            <small>Sangameshwar College, Solapur (Autonomous)</small>
            <b>Minutes of Meeting of Department of {dep || '…'}</b>
            <span>{f.title}</span>
          </div>
        </div>
        {edit && (
          <p className="count">
            Editing saved minutes. <button type="button" className="link sm" onClick={reset}>Cancel and start a new one</button>
          </p>
        )}
        <div className="grid">
          {admin && (
            <label>
              Department
              <select value={dep} onChange={(e) => chooseDept(e.target.value)}>
                <option value="">Select department</option>
                {hods.map((h) => (
                  <option key={h._id}>{h.department}</option>
                ))}
              </select>
            </label>
          )}
          <label className={admin ? '' : 'wide'}>
            Meeting title
            <input value={f.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label>
            Mode
            <select value={f.mode} onChange={(e) => set({ mode: e.target.value })}>
              <option>Offline</option>
              <option>Online</option>
              <option>Hybrid</option>
            </select>
          </label>
          {f.mode !== 'Online' && (
            <label>
              Venue (room number)
              <input value={f.room} placeholder="e.g. Room 204" onChange={(e) => set({ room: e.target.value })} />
            </label>
          )}
          {f.mode !== 'Offline' && (
            <label>
              Meeting link
              <input value={f.link} placeholder="Paste the meeting link" onChange={(e) => set({ link: e.target.value })} />
            </label>
          )}
          <label>
            Chairperson name
            <input value={f.chairperson} onChange={(e) => set({ chairperson: e.target.value })} />
          </label>
          <label>
            Date of meeting
            <input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} />
          </label>
          <label>
            Time of meeting
            <input type="time" value={f.time || ''} onChange={(e) => set({ time: e.target.value })} />
          </label>
        </div>

        <h3 className="sec">Members</h3>
        <div className="grid three">
          <NameList label="Members present" value={f.present} onChange={(v) => set({ present: v })} />
          <NameList label="Members absent" value={f.absent} onChange={(v) => set({ absent: v })} />
          <NameList label="Members on leave" value={f.leave} onChange={(v) => set({ leave: v })} />
        </div>

        <h3 className="sec">Agenda and resolutions</h3>
        {f.agendas.map((a, i) => (
          <div className="agenda" key={i}>
            <label className="no">
              Agenda no.
              <input value={a.no} onChange={(e) => setAgenda(i, { no: e.target.value })} />
            </label>
            <div className="agstack">
              <label>
                Agenda title
                <input value={a.title || ''} placeholder="e.g. Approval of syllabus" onChange={(e) => setAgenda(i, { title: e.target.value })} />
              </label>
              <label>
                Description
                <textarea rows={3} value={a.description} onChange={(e) => setAgenda(i, { description: e.target.value })} />
              </label>
            </div>
            <label>
              Resolution
              <textarea rows={3} value={a.resolution} onChange={(e) => setAgenda(i, { resolution: e.target.value })} />
            </label>
            <button type="button" className="sm danger" disabled={f.agendas.length < 2} onClick={() => set({ agendas: f.agendas.filter((_, j) => j !== i) })}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="ghost" onClick={() => set({ agendas: [...f.agendas, { no: nextNo(f.agendas), title: '', description: '', resolution: '' }] })}>
          <Icon n="plus" /> Add agenda {nextNo(f.agendas)}
        </button>

        <h3 className="sec">Signatures</h3>
        <div className="sigtable">
          <table>
            <thead>
              <tr>
                {SIGN.map(([k, l]) => (
                  <th key={k}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {SIGN.map(([k]) => (
                  <td key={k}>
                    <b>Name:</b>
                    <input value={f.sign[k].name} onChange={(e) => setSign(k, { name: e.target.value })} />
                  </td>
                ))}
              </tr>
              <tr>
                {SIGN.map(([k]) => {
                  const s = f.sign[k],
                    file = files[k];
                  return (
                    <td key={k}>
                      <b>Signature:</b>
                      <input type="file" accept="image/png,image/jpeg" onChange={(e) => setFiles({ ...files, [k]: e.target.files[0] })} />
                      {(file || s.signature) && (
                        <div className="sigprev">
                          <img src={file ? URL.createObjectURL(file) : s.signature} alt="Signature" />
                          <button
                            type="button"
                            className="sm danger"
                            onClick={() => {
                              setFiles({ ...files, [k]: null });
                              setSign(k, { signature: '' });
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                {SIGN.map(([k]) => (
                  <td key={k}>
                    <b>Date:</b>
                    <input type="date" value={f.sign[k].date} onChange={(e) => setSign(k, { date: e.target.value })} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="row">
          <span className="count">The header, logo and layout are added automatically in the PDF and Word file.</span>
          <button disabled={busy}>{busy ? 'Saving…' : edit ? 'Update minutes' : 'Save minutes'}</button>
        </div>
      </form>

      <h2>Saved minutes</h2>
      <div className="card">
        {rows.map((m) => (
          <p key={m._id} className="row">
            <span>
              <b>{m.data.title}</b>
              <br />
              <small className="count">
                {admin && m.department + ' · '}
                {longDate(m.data.date)}
                {m.data.time && ', ' + time12(m.data.time)} · {m.data.agendas?.length || 0} agenda(s)
              </small>
            </span>
            <span>
              <DownloadMenu

                className="sm"

                items={[

                  { label: 'View PDF', onClick: () => openFile(`minutes/${m._id}/export/pdf?inline=1`, '', true) },

                  { label: 'Download PDF', onClick: () => openFile(`minutes/${m._id}/export/pdf`, 'minutes.pdf') },

                  { label: 'Download Word', onClick: () => openFile(`minutes/${m._id}/export/docx`, 'minutes.docx') },

                ]}

              />
              <button className="sm ghost" onClick={() => open(m)}>Edit</button>
              <button
                className="sm danger"
                onClick={async () => {
                  if (confirm('Delete these minutes?')) {
                    await api('minutes/' + m._id, 'DELETE');
                    load();
                  }
                }}
              >
                Delete
              </button>
            </span>
          </p>
        ))}
        {!rows.length && <p className="count">Nothing saved yet. Fill in the form above and press Save minutes.</p>}
      </div>
    </>
  );
}
