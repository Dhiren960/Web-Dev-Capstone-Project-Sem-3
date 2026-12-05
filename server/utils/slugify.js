const slugify = (text = '') => {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

const uniqueSlug = (text = '') => {
  const base = slugify(text) || 'item';
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
};

module.exports = { slugify, uniqueSlug };
