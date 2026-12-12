import React, { useState } from 'react';
import { api } from '../lib/api.js';
import { ANNEX, LONG, dayName, longDate, time12 } from '../lib/constants.js';
import { Annex, MultiSelect, toast } from '../ui.jsx';
const STEPS = ['Activity', 'People', 'Report', 'Annexures'];
const isStudents = (o) => /^students?$/i.test(o),
  isTeachers = (o) => /^teachers?$/i.test(o);
// Stored participants are a plain "A, B" text; turn it back into the ticked options.
const ticked = (text, options) => {
  const have = String(text || '').split(/\s*,\s*/);
  return options.filter((o) => have.includes(o));
};
// "Saturday, 12 December 2026, 10:00 AM – 12:00 PM" from the date and time boxes.
const stamp = (date, from, to) =>
  date
    ? `${dayName(date)}, ${longDate(date)}` +
      (from ? `, ${time12(from)}${to ? ' – ' + time12(to) : ''}` : '')
    : '';
const startAnnex = (record) =>
  Object.fromEntries(
    Object.keys(ANNEX).map((k) => [
      k,
      {
        keep: (record?.files?.[k] || []).map((path, i) => ({ path, caption: record?.captions?.[k]?.[i] || '' })),
        add: [],
      },
    ]),
  );
export function Form({ lists, record, done }) {
  const [d, setD] = useState(record?.data || {}),
    [step, setStep] = useState(0),
    [busy, setBusy] = useState(false),
    [stamped, setStamped] = useState(false),
    [ann, setAnn] = useState(() => startAnnex(record));
  const cats = lists.filter((l) => l.parent),
    list = (k) => lists.find((l) => !l.parent && l.key === k)?.values || [],
    mode = d['Mode of organising Activity'],
    people = ticked(d['Participants'], list('Participants')),
    withStudents = people.some(isStudents),
    withTeachers = people.some(isTeachers);
  const set = (patch) => setD((p) => ({ ...p, ...patch }));
  // Date/time boxes change the combined "Day, Date & Time" line that goes into the report.
  const when = (patch) => {
    const n = { _date: d._date || '', _from: d._from || '', _to: d._to || '', ...patch };
    set({ ...patch, ...(n._date && { 'Day, Date & Time': stamp(n._date, n._from, n._to) }) });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!d['Activity Category'] || !d['Activity Type']) {
      setStep(0);
      return toast('Choose the activity category and type');
    }
    const out = new FormData(),
      meta = {};
    out.append('data', JSON.stringify(d));
    for (const k in ANNEX) {
      meta[k] = { keep: ann[k].keep, add: ann[k].add.map((x) => x.caption) };
      ann[k].add.forEach((x) => out.append(k, x.file));
    }
    out.append('meta', JSON.stringify(meta));
    setBusy(true);
    try {
      await api('activities' + (record ? '/' + record._id : ''), record ? 'PUT' : 'POST', out);
      setStamped(true);
      setTimeout(done, 1500);
    } catch {
      setBusy(false);
    }
  };
  // plain text / select / textarea / number box bound to d[k]
  const field = (k, o = {}) => {
    const opts =
      k === 'Activity Category'
        ? cats.map((c) => c.key)
        : k === 'Activity Type'
          ? cats.find((c) => c.key === d['Activity Category'])?.values || []
          : o.select && list(k);
    const p = {
      value: d[k] || '',
      onChange: (e) =>
        set({
          [k]: e.target.value,
          ...(k === 'Activity Category' && { 'Activity Type': '' }),
          // switching the mode drops the box that no longer applies
          ...(k === 'Mode of organising Activity' && {
            ...(e.target.value === 'Online' && { 'Room Number': '' }),
            ...(e.target.value === 'Offline' && { 'Online Link': '' }),
          }),
        }),
    };
    return (
      <label key={k} className={LONG.includes(k) ? 'wide' : ''}>
        {o.label || k}
        {opts ? (
          <select {...p}>
            <option value="">Select</option>
            {opts.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : LONG.includes(k) ? (
          <textarea rows={k === 'Event Summary' ? 9 : 4} {...p} />
        ) : (
          <input
            type={o.type || (k.startsWith('Number') ? 'number' : 'text')}
            min={k.startsWith('Number') ? '0' : undefined}
            placeholder={o.placeholder}
            {...p}
          />
        )}
      </label>
    );
  };
  const panes = [
    <>
      {field('Activity Category')}
      {field('Activity Type')}
      {field('Level of Activity', { select: true })}
      <label>
        Date
        <input type="date" value={d._date || ''} onChange={(e) => when({ _date: e.target.value })} />
      </label>
      <label>
        Day (filled in automatically)
        <input readOnly tabIndex={-1} className="auto" value={dayName(d._date)} placeholder="Choose a date" />
      </label>
      <label>
        Start time (optional)
        <input type="time" value={d._from || ''} onChange={(e) => when({ _from: e.target.value })} />
      </label>
      <label>
        End time (optional)
        <input type="time" value={d._to || ''} onChange={(e) => when({ _to: e.target.value })} />
      </label>
      {!d._date && d['Day, Date & Time'] && (
        <p className="count wide">
          Saved earlier as “{d['Day, Date & Time']}”. Pick a date above to replace it.
        </p>
      )}
      {field('Mode of organising Activity', { select: true })}
      {(mode === 'Offline' || mode === 'Hybrid') && field('Room Number', { placeholder: 'e.g. Room 204, Science Block' })}
      {(mode === 'Online' || mode === 'Hybrid') && field('Online Link', { placeholder: 'Paste the meeting link' })}
    </>,
    <>
      {field('Resource Person Name')}
      {field('Resource Person Profile/Address')}
      {field('Resource Person Contact Number')}
      <div className="wide">
        <MultiSelect
          label="Participants"
          options={list('Participants')}
          value={people}
          onChange={(v) =>
            set({
              Participants: v.join(', '),
              ...(!v.some(isStudents) && { 'Students of Class': '', 'Number of Students Participated': '' }),
              ...(!v.some(isTeachers) && { 'Names of Teachers Participated': '', 'Number of Teachers Participated': '' }),
            })
          }
        />
      </div>
      {withStudents && field('Students of Class')}
      {withStudents && field('Number of Students Participated', { label: 'Number of students' })}
      {withTeachers && field('Number of Teachers Participated', { label: 'Number of teachers' })}
      {withTeachers && field('Names of Teachers Participated', { label: 'Names of teachers (optional)' })}
      {field('Name of Event Coordinator')}
      {field('Name of External Agency Associated')}
    </>,
    <>
      {field('Objectives')}
      {field('Outcomes')}
      {field('Event Summary')}
    </>,
    <>
      <p className="count wide" style={{ margin: 0 }}>
        Add as many files as you like to each annexure. A PDF is converted page by page and placed in the report like
        photos. Add a caption to explain each one.
      </p>
      {Object.entries(ANNEX).map(([k, l]) => (
        <div key={k} className="wide">
          <Annex label={l} value={ann[k]} onChange={(v) => setAnn({ ...ann, [k]: v })} />
        </div>
      ))}
    </>,
  ];
  return (
    <form
      className="card"
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Enter' && e.target.tagName === 'INPUT' && e.preventDefault()}
    >
      <ol className="steps" style={{ '--done': step / 3 }}>
        {STEPS.map((s, i) => (
          <li key={s} className={(i <= step ? 'on' : '') + (i === step ? ' now' : '')}>
            <button type="button" onClick={() => setStep(i)}>
              <i>{i < step ? '✓' : i + 1}</i>
              {s}
            </button>
          </li>
        ))}
      </ol>
      {STEPS.map((s, i) => (
        <div key={s} className="grid pane" hidden={i !== step}>
          {panes[i]}
        </div>
      ))}
      <div className="row">
        <button type="button" className="link" disabled={!step} onClick={() => setStep(step - 1)}>
          Back
        </button>
        <span>
          {step < 3 && (
            <button type="button" onClick={() => setStep(step + 1)}>
              Next: {STEPS[step + 1]}
            </button>
          )}
          <button className={step < 3 ? 'link' : ''} disabled={busy}>
            {busy ? 'Saving…' : 'Save activity'}
          </button>
        </span>
      </div>
      {stamped && (
        <div className="stamped">
          <div>
            Recorded<small>{d['Activity Type']}</small>
          </div>
        </div>
      )}
    </form>
  );
}
