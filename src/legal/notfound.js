import { applyThemeToDocument } from '../utils/theme.js';

fetch('/api/content', { cache: 'no-store' })
  .then((r) => r.json())
  .then((c) => {
    if (c?.theme) applyThemeToDocument(c.theme);
  })
  .catch(() => {});
