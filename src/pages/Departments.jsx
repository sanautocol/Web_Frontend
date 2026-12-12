import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
export function Departments() {
  const [u, setU] = useState([]),
    [e, setE] = useState({}),
    load = () => api('users').then(setU);
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      <form
        key={e._id || u.length}
        className="card grid"
        onSubmit={async (x) => {
          x.preventDefault();
          await api(
            'users' + (e._id ? '/' + e._id : ''),
            e._id ? 'PUT' : 'POST',
            new FormData(x.target),
          );
          setE({});
          load();
        }}
      >
        {[
          ['department', 'Department'],
          ['hodName', 'HOD name'],
          ['username', 'Username'],
          ['password', e._id ? 'New password (optional)' : 'Password'],
          ['mobile', 'Mobile'],
          ['email', 'Email'],
        ].map(([n, l]) => (
          <label key={n}>
            {l}
            <input
              name={n}
              type={n === 'password' ? n : 'text'}
              defaultValue={e[n]}
              required={!['mobile', 'email'].includes(n) && !(e._id && n === 'password')}
            />
          </label>
        ))}
        <label>
          HOD signature
          <input type="file" name="signature" accept="image/*" />
        </label>
        <button>{e._id ? 'Save changes' : 'Create HOD ID'}</button>
      </form>
      <div className="card">
        {u.map((x) => (
          <p key={x._id} className="row">
            <span>
              <b>{x.department}</b>, {x.hodName} ({x.username})
            </span>
            <span>
              <button className="sm ghost" onClick={() => setE(x)}>
                Edit
              </button>
              <button
                className="sm danger"
                onClick={async () => {
                  if (confirm('Delete this ID?')) {
                    await api('users/' + x._id, 'DELETE');
                    load();
                  }
                }}
              >
                Delete
              </button>
            </span>
          </p>
        ))}
      </div>
    </>
  );
}
