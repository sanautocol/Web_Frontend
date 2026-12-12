import { toast } from '../ui.jsx';
import React from 'react';
import { api } from '../lib/api.js';
export function HomePage({ settings, reload }) {
  return (
    <form
      className="card grid"
      onSubmit={async (e) => {
        e.preventDefault();
        await api('settings', 'PUT', Object.fromEntries(new FormData(e.target)));
        reload();
        toast('Home page saved');
      }}
    >
      {['collegeName', 'address', 'accreditation', 'welcome', 'notice'].map((n) => (
        <label key={n}>
          {
            {
              collegeName: 'College name',
              address: 'Address',
              accreditation: 'Accreditation line',
              welcome: 'Welcome message',
              notice: 'Notice',
            }[n]
          }
          <input name={n} defaultValue={settings[n]} />
        </label>
      ))}
      <button>Save home page</button>
    </form>
  );
}
