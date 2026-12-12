import React from 'react';
import { CountUp, Icon } from '../ui.jsx';
export function Dashboard({ user, rows, settings, create, children }) {
  const month = new Date().toISOString().slice(0, 7);
  const stats = [
    ['Activities recorded', rows.length, 'file'],
    ['Added this month', rows.filter((a) => a.createdAt.startsWith(month)).length, 'month'],
    ['Departments active', new Set(rows.map((a) => a.department)).size, 'Departments'],
  ];
  return (
    <>
      <section className="hero">
        <div>
          <h2>{settings.welcome || `Welcome, ${user.hodName || 'Super admin'}`}</h2>
          <p>
            {settings.notice ||
              (user.department
                ? `Department of ${user.department}`
                : 'All departments at a glance')}
          </p>
          {create && <button onClick={create}>Create activity</button>}
        </div>
        <img src="/seal.png" alt="" />
      </section>
      <div className="counts">
        {stats.map(([l, n, ic]) => (
          <div className="card" key={l}>
            <strong>
              <CountUp to={n} />
            </strong>
            <span>{l}</span>
            <span className="icb">
              <Icon n={ic} />
            </span>
          </div>
        ))}
      </div>
      <h2>Recent activity</h2>
      {children}
    </>
  );
}
