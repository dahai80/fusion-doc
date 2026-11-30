// =============================================================================
// Fusion-Doc — tag controller (Teedy tag system)
// =============================================================================

const { parseBody } = require('../middleware/body-parser');
const { uid, parsePaging } = require('../utils/helpers');
const { list, created } = require('../utils/response');
const { palette } = require('../utils/color-tokens');

function register(app) {
  const { db } = app;

  app.registerRoute('GET', '/api/tags', (req, res) => {
    // A6 fix: paging cap on the list to prevent an unbounded full-table pull OOM
    const { size, offset } = parsePaging(req);
    const data = db ? db.prepare('SELECT * FROM tags ORDER BY name LIMIT ? OFFSET ?').all(size, offset) : require('../db').listJSON('tags').slice(offset, offset + size);
    list(res, data);
  });

  app.registerRoute('POST', '/api/tags', async (req, res) => {
    const body = await parseBody(req);
    const tag = { id: uid(), name: body.name, color: body.color || palette.indigo500 };
    if (db) { db.prepare('INSERT OR IGNORE INTO tags (id, name, color) VALUES (?, ?, ?)').run(tag.id, tag.name, tag.color); }
    else { require('../db').writeJSON('tags', tag.id, tag); }
    created(res, tag);
  });
}

module.exports = { register };