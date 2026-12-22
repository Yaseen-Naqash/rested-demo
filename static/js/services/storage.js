const prefix = 'rested.preview.v1.';
const fallback = new Map();

export function read(key, initial) {
  try {
    const value = fallback.get(key) ?? localStorage.getItem(prefix + key);
    return value == null ? structuredClone(initial) : JSON.parse(value);
  } catch {
    return structuredClone(initial);
  }
}

export function save(key, value) {
  const encoded = JSON.stringify(value);
  try {
    localStorage.setItem(prefix + key, encoded);
    fallback.delete(key);
  } catch {
    fallback.set(key, encoded);
  }
  return value;
}

