import React, { useMemo, useState } from 'react';
import { CountUp } from '../ui.jsx';

const short = (s = '') => s.split(/[,&]/)[0].trim() || 'Not set';
const num = (v) => parseInt(String(v ?? '').replace(/[^\d]/g, ''), 10) || 0;
const tally = (rows, get) => {
  const m = new Map();
  rows.forEach((a) => {
    const k = get(a) || 'Not set';
    m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
};
const pct = (n, t) => (t ? Math.round((100 * n) / t) : 0);
const COLORS = 7;

function Donut({ items, total }) {
  const R = 44,
    C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg className="donut" viewBox="0 0 120 120" role="img" aria-label="Activities by category">
      <circle cx="60" cy="60" r={R} className="donut-bg" />
      {items.map((x, i) => {
        const len = (x.count / total) * C,
          el = (
            <circle
              key={x.name}
              cx="60"
              cy="60"
              r={R}
              className={'seg c' + (i % COLORS)}
              strokeDasharray={`${Math.max(len - 1.5, 0)} ${C}`}
              strokeDashoffset={-off}
              transform="rotate(-90 60 60)"
            >
              <title>{`${x.name}: ${x.count}`}</title>
            </circle>
          );
        off += len;
        return el;
      })}
      <text x="60" y="58" textAnchor="middle" className="d-n">
        {total}
      </text>
      <text x="60" y="73" textAnchor="middle" className="d-l">
        activities
      </text>
    </svg>
  );
}

function Bars({ items, total, limit = 6, color }) {
  const top = items.slice(0, limit),
    max = top[0]?.count || 1;
  return (
    <div className="hbars">
      {top.map((x, i) => (
        <div className="hb" key={x.name} title={`${x.name}: ${x.count} (${pct(x.count, total)}%)`}>
          <span className="hb-l">{x.name}</span>
          <span className="hb-t">
            <i className={color || 'c' + (i % COLORS)} style={{ width: (100 * x.count) / max + '%' }} />
          </span>
          <b>{x.count}</b>
        </div>
      ))}
      {items.length > limit && (
        <small className="more">+{items.length - limit} more not shown</small>
      )}
    </div>
  );
}

function Stack({ items, total }) {
  return (
    <>
      <div className="stack">
        {items.map((x, i) => (
          <i
            key={x.name}
            className={'c' + (i % COLORS)}
            style={{ width: (100 * x.count) / total + '%' }}
            title={`${x.name}: ${x.count}`}
          />
        ))}
      </div>
      <div className="legend inline">
        {items.slice(0, 4).map((x, i) => (
          <span key={x.name}>
            <i className={'c' + (i % COLORS)} />
            {x.name} <b>{pct(x.count, total)}%</b>
          </span>
        ))}
      </div>
    </>
  );
}

export function Analytics({ rows }) {
  const [dept, setDept] = useState('');
  const depts = useMemo(() => [...new Set(rows.map((a) => a.department))].filter(Boolean).sort(), [rows]);
  const d = useMemo(() => {
    const r = dept ? rows.filter((a) => a.department === dept) : rows,
      now = new Date(),
      months = Array.from({ length: 12 }, (_, i) => {
        const m = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
        return { key: m.getFullYear() * 12 + m.getMonth(), label: m.toLocaleString('en', { month: 'short' }), year: m.getFullYear(), count: 0 };
      });
    r.forEach((a) => {
      const t = new Date(a.createdAt),
        m = months.find((x) => x.key === t.getFullYear() * 12 + t.getMonth());
      if (m) m.count++;
    });
    const cats = tally(r, (a) => short(a.data?.['Activity Category'])),
      types = tally(r, (a) => a.data?.['Activity Type']),
      byDept = tally(r, (a) => a.department),
      level = tally(r, (a) => a.data?.['Level of Activity']),
      mode = tally(r, (a) => a.data?.['Mode of organising Activity']),
      students = r.reduce((s, a) => s + num(a.data?.['Number of Students Participated']), 0),
      teachers = r.reduce((s, a) => s + num(a.data?.['Number of Teachers Participated']), 0),
      cur = months[11].count,
      prev = months[10].count;
    return { r, months, cats, types, byDept, level, mode, students, teachers, cur, prev, total: r.length, max: Math.max(...months.map((m) => m.count), 1) };
  }, [rows, dept]);

  const kpis = [
    ['Total activities', d.total, 'All time'],
    ['This month', d.cur, d.prev ? `${d.cur >= d.prev ? '▲' : '▼'} ${Math.abs(d.cur - d.prev)} vs last month` : 'No data last month'],
    ['Students reached', d.students, d.total ? `~${Math.round(d.students / d.total)} per activity` : '–'],
    ['Teachers involved', d.teachers, d.total ? `~${Math.round(d.teachers / d.total)} per activity` : '–'],
    [dept ? 'Top activity type' : 'Active departments', dept ? d.types[0]?.name || '–' : d.byDept.length, dept ? `${d.types[0]?.count || 0} activities` : `of ${depts.length} reporting`],
  ];

  return (
    <>
      <label className="an-filter">
        <span>Department</span>
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
          <option value="">All departments</option>
          {depts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <div className="an">
      <div className="kpis">
        {kpis.map(([l, v, s], i) => (
          <div className={'kpi k' + (i % 5)} key={l}>
            <span>{l}</span>
            <strong>{typeof v === 'number' ? <CountUp to={v} /> : v}</strong>
            <small>{s}</small>
          </div>
        ))}
      </div>

      {!d.total ? (
        <div className="card an-empty">No activities recorded yet. Charts will appear here once activities are added.</div>
      ) : (
        <>
          <section className="card trend">
            <h3>Monthly activity <small>last 12 months</small></h3>
            <div className="cols">
              {d.months.map((m, i) => (
                <div className="col" key={m.key} title={`${m.label} ${m.year}: ${m.count}`}>
                  <b>{m.count || ''}</b>
                  <i className={m.count === d.max ? 'peak' : ''} style={{ height: Math.max((100 * m.count) / d.max, m.count ? 4 : 1) + '%' }} />
                  <span>{m.label}{m.label === 'Jan' || i === 0 ? <em>{String(m.year).slice(2)}</em> : null}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card cat">
            <h3>By category</h3>
            <div className="catbody">
              <Donut items={d.cats.slice(0, COLORS)} total={d.total} />
              <div className="legend">
                {d.cats.slice(0, COLORS).map((x, i) => (
                  <span key={x.name} title={x.name}>
                    <i className={'c' + (i % COLORS)} />
                    <em>{x.name}</em>
                    <b>{pct(x.count, d.total)}%</b>
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="card">
            <h3>{dept ? 'Departments' : 'Top departments'}</h3>
            <Bars items={d.byDept} total={d.total} color="c0" />
          </section>
          <section className="card">
            <h3>Top activity types</h3>
            <Bars items={d.types} total={d.total} color="c1" />
          </section>
          <section className="card mix">
            <h3>Level of activity</h3>
            <Stack items={d.level} total={d.total} />
            <h3>Mode of organising</h3>
            <Stack items={d.mode} total={d.total} />
          </section>
        </>
      )}
      </div>
    </>
  );
}
