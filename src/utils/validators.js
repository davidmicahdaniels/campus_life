// Small schema validator that mirrors server messages ("Title is required").
const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

export function validate(fields, values) {
  const errors = {};
  for (const f of fields) {
    if (f.hidden?.(values) || f.type === 'section') continue;
    const v = values[f.name];
    const label = f.label || f.name;
    const req = typeof f.required === 'function' ? f.required(values) : f.required;
    if (req && (isEmpty(v) || (f.type === 'checkbox' && !v))) { errors[f.name] = `${label} is required`; continue; }
    if (isEmpty(v)) continue;
    if (typeof v === 'string') {
      if (f.min && v.trim().length < f.min) errors[f.name] = `${label} must be at least ${f.min} characters`;
      else if (f.max && v.length > f.max) errors[f.name] = `${label} must be at most ${f.max} characters`;
      else if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) errors[f.name] = 'Enter a valid email address';
      else if (f.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) errors[f.name] = 'Enter a valid URL starting with http(s)://';
      else if (f.type === 'tel' && !/^[+\d][\d\s()-]{6,}$/.test(v)) errors[f.name] = 'Enter a valid phone number';
    }
    if (f.type === 'number') {
      const n = Number(v);
      if (Number.isNaN(n)) errors[f.name] = `${label} must be a number`;
      else if (f.min !== undefined && n < f.min) errors[f.name] = `${label} must be at least ${f.min}`;
      else if (f.max !== undefined && n > f.max) errors[f.name] = `${label} must be at most ${f.max}`;
    }
    if (f.validate) { const m = f.validate(v, values); if (m) errors[f.name] = m; }
  }
  return errors;
}

export const passwordIssues = (p = '') => {
  const out = [];
  if (p.length < 8) out.push('at least 8 characters');
  if (!/[A-Z]/.test(p)) out.push('an uppercase letter');
  if (!/[a-z]/.test(p)) out.push('a lowercase letter');
  if (!/\d/.test(p)) out.push('a number');
  return out;
};
