import { check, length } from './check.js';
import { breachCount } from './pwned.js';
import { generate } from './generate.js';

const $ = (id) => document.getElementById(id);
const input = $('password');

function update() {
  const value = input.value;
  const { ok, rules } = check(value, {
    mfa: $('mfa').checked,
    context: [$('username').value, $('service').value],
  });
  const passed = value ? rules.filter((r) => r.passed).length : 0;
  $('count').textContent = `${length(value)} characters`;
  $('meter').value = passed;
  $('verdict').textContent = !value ? 'Type or generate a password' : ok ? 'Passes the basic checks' : 'Needs work';
  $('rules').replaceChildren(...rules.map((rule) => {
    const state = !value ? 'idle' : rule.passed ? 'pass' : 'fail';
    const li = Object.assign(document.createElement('li'), { className: state, textContent: rule.label });
    li.dataset.rule = rule.id;
    li.setAttribute('aria-label', `${rule.label}: ${state === 'idle' ? 'not checked' : state}`);
    return li;
  }));
  $('result').textContent = '';
  $('result').className = '';
  $('breach').disabled = !value;
  $('copy').disabled = !value;
}

for (const id of ['password', 'username', 'service', 'mfa']) $(id).addEventListener('input', update);

$('show').addEventListener('click', () => {
  const hidden = input.type === 'password';
  input.type = hidden ? 'text' : 'password';
  $('show').textContent = hidden ? 'Hide' : 'Show';
  $('show').setAttribute('aria-pressed', String(hidden));
});

$('generate').addEventListener('click', () => {
  input.value = generate();
  update();
});

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(input.value);
    $('result').textContent = 'Copied. Save it in a password manager.';
  } catch {
    $('result').textContent = 'Copying failed. Select the text and copy it manually.';
  }
});

$('breach').addEventListener('click', async () => {
  const checked = input.value;
  $('breach').disabled = true;
  $('result').textContent = 'Checking…';
  let message;
  let state = 'warn';
  try {
    const n = await breachCount(checked);
    if (n > 0) {
      state = 'bad';
      message = `Found in data breaches ${n} times. Do not use it.`;
    } else {
      state = 'good';
      message = 'Not found in known breaches. This alone does not make it safe.';
    }
  } catch {
    message = 'The breach check could not be completed. Try again later.';
  }
  // Do not show a stale answer if the input changed meanwhile.
  if (input.value !== checked) return;
  $('result').textContent = message;
  $('result').className = state;
  $('breach').disabled = false;
});

update();
