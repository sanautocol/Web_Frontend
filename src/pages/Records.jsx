import React, { useState } from 'react';
import { api } from '../lib/api.js';
import { Icon } from '../ui.jsx';
export function Records({ rows, user, view, edit, reload }) {
  const [q, setQ] = useState(''),
    [dep, setDep] = useState(''),
    [cat, setCat] = useState(''),
    [old, setOld] = useState(false),
    [type, setType] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const uniq = (f) => [...new Set(rows.map(f))].filter(Boolean);
  let list = rows.filter(
    (a) =>
      (!type || a.data['Activity Type'] === type) &&
      (!from || a.createdAt.slice(0, 10) >= from) &&
      (!to || a.createdAt.slice(0, 10) <= to) &&
      (!dep || a.department === dep) &&
      (!cat || a.data['Activity Category'] === cat) &&
      JSON.stringify([a.department, a.data]).toLowerCase().includes(q.toLowerCase()),
  );
  if (old) list = [...list].reverse();
  return (
    <>
      <div className="filters">
        <input
          placeholder="Search activity or department"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {[
          ['All types', type, setType, uniq((a) => a.data['Activity Type'])],
          ['All departments', dep, setDep, uniq((a) => a.department)],
          ['All categories', cat, setCat, uniq((a) => a.data['Activity Category'])],
        ].map(([l, v, s, o]) => (
          <select key={l} value={v} onChange={(e) => s(e.target.value)}>
            <option value="">{l}</option>
            {o.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ))}
        <label className="date">
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="date">
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button onClick={() => setOld(!old)}>{old ? 'Oldest first' : 'Newest first'}</button>
      </div>
      <p className="count">
        Showing {list.length} of {rows.length} activities
      </p>
      <div className="card scroll" style={{ marginTop: 6 }}>
        <table>
          <thead>
            <tr>
              <th>Added</th>
              <th>Department</th>
              <th>Type</th>
              <th>Category</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => (
              <tr key={a._id}>
                <td data-label="Added">{new Date(a.createdAt).toLocaleDateString('en-IN')}</td>
                <td data-label="Department">{a.department}</td>
                <td data-label="Type">
                  <b>{a.data['Activity Type']}</b>
                </td>
                <td data-label="Category">
                  <span className="badge">{a.data['Activity Category']}</span>
                </td>
                <td className="acts">
                  <button className="sm" onClick={() => view(a)}>
                    View / PDF
                  </button>
                  {(user.role === 'admin' || a.owner === user._id) && (
                    <>
                      <button className="sm ghost" onClick={() => edit(a)}>
                        Edit
                      </button>
                      <button
                        className="sm danger"
                        onClick={async () => {
                          if (confirm('Delete this activity?')) {
                            await api('activities/' + a._id, 'DELETE');
                            reload();
                          }
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && (
          <div className="empty">
            <div className="icb">
              <Icon n="inbox" />
            </div>
            <b>No activities found</b>
            <p>Clear the filters, or add a new activity to see it here.</p>
          </div>
        )}
      </div>
    </>
  );
}
