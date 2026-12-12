import { toast } from '../ui.jsx';
import React from 'react';
import { api } from '../lib/api.js';
export function Profile({ user, save }) {
  return (
    <form
      className="card grid"
      onSubmit={async (e) => {
        e.preventDefault();
        save(await api('profile', 'PUT', new FormData(e.target)));
        toast('Profile saved');
      }}
    >
      <div className="formhead">
        {user.photo ? (
          <img className="avatar" src={user.photo} alt="Profile" />
        ) : (
          <span className="ava" style={{ width: 84, height: 84, fontSize: 30 }}>
            {(user.hodName || user.username || 'A')[0].toUpperCase()}
          </span>
        )}
        <div>
          <b>{user.hodName || user.username}</b>
          <span>{user.department ? `Department of ${user.department}` : 'Super admin'}</span>
        </div>
      </div>
      {['username', 'mobile', 'email', 'currentPassword', 'password'].map((n) => (
        <label key={n}>
          {n === 'password'
            ? 'New password'
            : n === 'currentPassword'
              ? 'Current password'
              : n[0].toUpperCase() + n.slice(1)}
          <input
            name={n}
            type={/password/i.test(n) ? 'password' : 'text'}
            minLength={n === 'password' ? 8 : undefined}
            defaultValue={user[n]}
          />
        </label>
      ))}
      <label>
        Profile photo
        <input type="file" name="photo" accept="image/png,image/jpeg" />
      </label>
      <button>Save profile</button>
    </form>
  );
}
