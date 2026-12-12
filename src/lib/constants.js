export const FIELDS = [
  'Activity Category',
  'Activity Type',
  'Level of Activity',
  'Day, Date & Time',
  'Resource Person Name',
  'Resource Person Profile/Address',
  'Resource Person Contact Number',
  'Mode of organising Activity',
  'Room Number',
  'Online Link',
  'Venue Room No. and Institution / Online Link', // older records only
  'Participants',
  'Students of Class',
  'Number of Students Participated',
  'Names of Teachers Participated',
  'Number of Teachers Participated',
  'Name of Event Coordinator',
  'Objectives',
  'Outcomes',
  'Name of External Agency Associated',
  'Event Summary',
];
export const LONG = [
  'Resource Person Profile/Address',
  'Names of Teachers Participated',
  'Objectives',
  'Outcomes',
  'Event Summary',
];
export const ANNEX = {
  permission: 'Annexure I: Permission letter',
  notice: 'Annexure II: Notice',
  photos: 'Annexure III: Geotagged photos',
  attendance: 'Annexure IV: Attendance sheet',
};
export const year = (a) => {
  const d = new Date(a.createdAt),
    y = d.getFullYear() - (d.getMonth() < 5);
  return `${y} – ${y + 1}`;
};
export const MONTHS = 'January February March April May June July August September October November December'.split(' ');
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// Dates are handled as "YYYY-MM-DD" text and read as local dates, so the weekday never shifts with time zones.
export const parseISO = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
export const dayName = (iso) => {
  const d = parseISO(iso);
  return d ? DAYS[d.getDay()] : '';
};
export const longDate = (iso) => {
  const d = parseISO(iso);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
};
export const today = () => {
  const d = new Date(),
    z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
export const time12 = (t) => {
  const m = /^(\d{2}):(\d{2})$/.exec(t || '');
  if (!m) return '';
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
};
