import React from 'react';
import { api } from '../lib/api.js';
const GROUPS = ['Activity form', 'Program Outcome (PO) form', 'Teaching Plan form'];
const USED = {
  'PO - Class Name': 'Class name shown in each course of the Program Outcome form.',
  'PO - Semester': 'Semester dropdown of each course in the Program Outcome form.',
  'Programme / Class': 'Programme dropdown at the top of the Teaching Plan.',
  'Plan - Semester': 'Semester dropdown at the top of the Teaching Plan.',
  'Plan - Blooms Level': 'Blooms level dropdown for each Course Outcome in the Teaching Plan.',
  'Teaching Methodology': 'Tick-list in section 3 of the Teaching Plan.',
  'Teaching Aids / Resources': 'Dropdown (tick several) for each unit in section 4 of the Teaching Plan.',
  'Plan - Assessment Mode': 'Mode dropdown for CAT I, II, III and SEE in the Teaching Plan.',
};
export function Dropdowns({ lists, reload }) {
  const put = async (l, values) => {
    await api('lists/' + l._id, 'PUT', { values });
    reload();
  };
  return (
    <>
      <button
        onClick={async () => {
          const key = prompt('New category name');
          if (key) {
            await api('lists', 'POST', { key });
            reload();
          }
        }}
      >
        Add category
      </button>
      {GROUPS.map((g) => (
        <React.Fragment key={g}>
          <h2 className="dgroup">{g}</h2>
          {lists
            .filter((l) => (l.form || GROUPS[0]) === g)
            .map((l) => (
        <div className="card" key={l._id}>
          <h3>{l.key}</h3>
          {USED[l.key] && <p className="count">{USED[l.key]}</p>}
          {!l.values.length && <p className="count">No options yet. Use “Add option”.</p>}
          {l.values.map((v) => (
            <span className="chipset" key={v}>
              <button
                className="chip"
                title="Rename"
                onClick={() => {
                  const n = prompt('Rename option', v)?.trim();
                  n && n !== v && put(l, l.values.map((x) => (x === v ? n : x)));
                }}
              >
                {v} ✎
              </button>
              <button
                className="chip"
                title="Remove"
                aria-label={'Remove ' + v}
                onClick={() =>
                  confirm('Remove ' + v + '?') &&
                  put(
                    l,
                    l.values.filter((x) => x !== v),
                  )
                }
              >
                ×
              </button>
            </span>
          ))}
          <button
            className="sm ghost"
            onClick={() => {
              const v = prompt('New option');
              v && put(l, [...l.values, v]);
            }}
          >
            Add option
          </button>
          {l.parent && (
            <button
              className="sm danger"
              onClick={async () => {
                if (confirm('Delete category?')) {
                  await api('lists/' + l._id, 'DELETE');
                  reload();
                }
              }}
            >
              Delete category
            </button>
          )}
        </div>
            ))}
        </React.Fragment>
      ))}
    </>
  );
}
