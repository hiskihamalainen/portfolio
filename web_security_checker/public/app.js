const $ = (id) => document.getElementById(id);
const labels = { fail: 'Fix', warn: 'Check', pass: 'OK', info: 'Info' };
const order = Object.keys(labels);

// textContent only: everything from the scanned site is untrusted.
const element = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('submit').disabled = true;
  $('findings').replaceChildren();
  $('status').textContent = 'Scanning…';
  try {
    const response = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: $('url').value }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    const count = (level) => data.findings.filter((f) => f.level === level).length;
    $('status').textContent = `${data.url} (status ${data.status}): ${count('fail')} to fix, ${count('warn')} to check, ${count('pass')} OK`;
    $('findings').replaceChildren(...data.findings
      .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))
      .map((f) => {
        const item = element('li', '', `card ${f.level}`);
        item.append(element('span', labels[f.level], 'badge'), element('strong', f.title), element('p', f.detail));
        if (f.fix) item.append(element('code', f.fix));
        return item;
      }));
  } catch (error) {
    $('status').textContent = error.message || 'The scan failed.';
  }
  $('submit').disabled = false;
});
