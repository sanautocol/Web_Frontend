import React, { useState, useEffect } from 'react';
import { api } from './lib/api.js';
import { Toasts, Icon } from './ui.jsx';
import { Login } from './pages/Login.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Records } from './pages/Records.jsx';
import { Report } from './pages/Report.jsx';
import { Form } from './pages/Form.jsx';
import { Departments } from './pages/Departments.jsx';
import { Dropdowns } from './pages/Dropdowns.jsx';
import { Analytics } from './pages/Analytics.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { Profile } from './pages/Profile.jsx';
import { Minutes } from './pages/Minutes.jsx';
import { Attendance } from './pages/Attendance.jsx';
import { Outcomes } from './pages/Outcomes.jsx';
import { TeachingPlan } from './pages/TeachingPlan.jsx';
const PO = 'Create Program Outcome (PO)',
  TP = 'Create Teaching Plan';
export function App() {
  const [user, setUser] = useState(null),
    [page, setPage] = useState('Dashboard'),
    [rows, setRows] = useState([]),
    [lists, setLists] = useState([]),
    [settings, setSettings] = useState({}),
    [view, setView] = useState(),
    [rec, setRec] = useState(),
    [menu, setMenu] = useState(false),
    [dark, setDark] = useState(localStorage.theme === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.theme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    sessionStorage.token && api('me').then(setUser);
  }, []);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setMenu(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, []);
  const loadSettings = () => api('settings').then(setSettings),
    load = () =>
      Promise.all([api('activities').then(setRows), api('lists').then(setLists), loadSettings()]);
  useEffect(() => {
    user && load();
  }, [user?._id]);
  const flip = () =>
    document.startViewTransition
      ? document.startViewTransition(() => {
          document.documentElement.dataset.theme = dark ? 'light' : 'dark';
          setDark(!dark);
        })
      : setDark(!dark);
  const theme = (
    <button type="button" className="theme" aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={flip}>
      <Icon n={dark ? 'sun' : 'moon'} />
      <span>{dark ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
  if (!user)
    return (
      <>
        <Login done={setUser} theme={theme} />
        <Toasts />
      </>
    );
  const admin = user.role === 'admin',
    pages = [
      'Dashboard',
      ...(admin ? ['Departments', 'Dropdowns', 'Home page'] : ['Create activity']),
      PO,
      TP,
      'MoM summary',
      'Attendance sheet',
      'All records',
      'Analytics',
      'Profile',
    ],
    go = (p) => {
      setRec();
      setMenu(false);
      setPage(p);
    };
  const lede = {
    Dashboard: 'Your activity register at a glance.',
    'All records': 'Search, filter and download activity reports.',
    Analytics: 'Activity trends, participation and distribution at a glance.',
    Profile: 'Keep your contact details and sign-in password up to date.',
    Departments: 'Create and manage department (HOD) logins.',
    Dropdowns: 'Edit the choices shown when staff fill the activity form.',
    'Home page': 'Change the welcome text and notice shown on the dashboard.',
    'Create activity': 'Record a new activity in four short steps.',
    [PO]: 'Enter the PSOs and the course outcomes (COs) of each course and download them as PDF or Word.',
    [TP]: 'Fill in the course details, outcomes, unit plan and assessment, then download the teaching plan as PDF or Word.',
    'MoM summary': 'Write the minutes of a meeting and download them as PDF or Word.',
    'Attendance sheet': 'Design a printable attendance sheet with your own columns.',
    'Edit activity': 'Update the details and annexures of this activity.',
  }[page];
  const records = (r) => (
    <Records
      rows={r}
      user={user}
      view={setView}
      reload={load}
      edit={(a) => {
        setRec(a);
        setPage('Edit activity');
      }}
    />
  );
  const screen = {
    Dashboard: (
      <Dashboard
        user={user}
        rows={rows}
        settings={settings}
        create={!admin && (() => go('Create activity'))}
      >
        {records(rows.slice(0, 8))}
      </Dashboard>
    ),
    'All records': records(rows),
    Analytics: <Analytics rows={rows} />,
    'Home page': <HomePage key={settings._id} settings={settings} reload={loadSettings} />,
    Departments: <Departments />,
    Dropdowns: <Dropdowns lists={lists} reload={load} />,
    [PO]: <Outcomes user={user} lists={lists} />,
    [TP]: <TeachingPlan user={user} lists={lists} />,
    'MoM summary': <Minutes user={user} />,
    'Attendance sheet': <Attendance user={user} />,
    Profile: <Profile user={user} save={setUser} />,
  };
  return (
    <div className="shell">
      <img className="watermark" src="/logo.png" alt="" />
      <header className="topbar">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <Icon n="menu" />
        </button>
        <img src="/logo.png" alt="College logo" />
        <b>Sangameshwar College</b>
      </header>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <nav className={menu ? 'open' : ''}>
        <button type="button" className="shut" aria-label="Close menu" onClick={() => setMenu(false)}>
          <Icon n="close" />
        </button>
        <div className="brand">
          <img src="/logo.png" alt="College logo" />
          <b>Sangameshwar College</b>
        </div>
        <div
          className="menu"
          style={{ '--at': pages.indexOf(page === 'Edit activity' ? 'All records' : page) }}
        >
          {pages.map((p) => (
            <button
              key={p}
              className={p === page ? 'on' : ''}
              aria-current={p === page ? 'page' : undefined}
              onClick={() => go(p)}
            >
              <Icon n={p} />
              {p}
            </button>
          ))}
        </div>
        <div className="me">
          {user.photo ? (
            <img className="ava" src={user.photo} alt="" />
          ) : (
            <span className="ava">{(user.hodName || user.username || 'A')[0].toUpperCase()}</span>
          )}
          <div>
            <b>{user.hodName || user.username}</b>
            <small>{admin ? 'Super admin' : `HOD, ${user.department}`}</small>
          </div>
        </div>
        {theme}
        <button
          onClick={() => {
            sessionStorage.clear();
            location.reload();
          }}
        >
          <Icon n="out" />
          Sign out
        </button>
      </nav>
      <main key={page} className={page === 'Analytics' ? 'dense' : ''}>
        <h1>{page}</h1>
        <p className="lede">{lede}</p>
        {screen[page] || (
          <Form
            lists={lists}
            record={rec}
            done={() => {
              load();
              go('All records');
            }}
          />
        )}
      </main>
      {view && <Report a={view} close={() => setView()} />}
      <Toasts />
    </div>
  );
}
