import { toast } from '../ui.jsx';
export const download = async (url, name) => {
  const r = await fetch('/api/' + url, {
    headers: { Authorization: 'Bearer ' + sessionStorage.token },
  });
  if (!r.ok) return toast('Download failed');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await r.blob());
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
export const api = async (url, method = 'GET', body) => {
  const form = body instanceof FormData;
  const fail = (m) => {
    toast(m);
    throw Error(m);
  };
  const r = await fetch('/api/' + url, {
    method,
    body: form ? body : body && JSON.stringify(body),
    headers: {
      ...(sessionStorage.token && { Authorization: 'Bearer ' + sessionStorage.token }),
      ...(!form && { 'Content-Type': 'application/json' }),
    },
  }).catch(() => fail('Cannot reach the server. Please check your connection and try again.'));
  if (r.status === 401 && sessionStorage.token) {
    sessionStorage.clear();
    location.reload();
  }
  const j = await r.json().catch(() => fail('The server returned an unexpected response. Please try again.'));
  if (!r.ok) {
    toast(j.error);
    throw Error(j.error);
  }
  return j;
};
// POST a JSON body and get a file back (attendance sheet). open=true shows the PDF in a new tab.
export const fileFrom = async (url, body, name, open) => {
  const r = await fetch('/api/' + url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.token },
  }).catch(() => null);
  if (!r?.ok) return toast((r && (await r.json().catch(() => ({}))).error) || 'Download failed');
  save(await r.blob(), name, open);
};
export const openFile = async (url, name, open) => {
  const r = await fetch('/api/' + url, { headers: { Authorization: 'Bearer ' + sessionStorage.token } });
  if (!r.ok) return toast('Download failed');
  save(await r.blob(), name, open);
};
const save = (blob, name, open) => {
  const href = URL.createObjectURL(blob);
  if (open && window.open(href, '_blank')) return setTimeout(() => URL.revokeObjectURL(href), 60e3);
  {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(href), 60e3);
};
