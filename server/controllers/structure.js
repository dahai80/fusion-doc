// =============================================================================
// Fusion-Doc — content-draft structuring controller (issue #103)
// POST /api/structure { text, locale } -> { pages: [{ title, body, layout? }] }
// Consumed by the fusion-site office chat draft-then-finalize flow; parsing
// is deterministic (see services/structure.js), no LLM call. Authenticated
// like the rest of the API — the site already holds a service credential.
// =============================================================================

const { parseBody } = require('../middleware/body-parser');
const { json, error } = require('../utils/response');
const { parseDraftIntoPages, MAX_DRAFT_CHARS } = require('../services/structure');

function register(app) {
    app.registerRoute('POST', '/api/structure', async (req, res) => {
        let body;
        try {
            body = await parseBody(req);
        } catch (e) {
            console.warn('[Structure] invalid body:', e.message);
            return error(res, `Invalid JSON body: ${e.message}`, 400, 'INVALID_BODY');
        }
        const text = body && typeof body.text === 'string' ? body.text : '';
        const locale = typeof body.locale === 'string' ? body.locale : undefined;
        if (!text.trim()) {
            console.warn('[Structure] empty draft rejected');
            return error(res, 'Field "text" is required and must be a non-empty string', 400, 'EMPTY_TEXT');
        }
        if (text.length > MAX_DRAFT_CHARS) {
            console.warn(`[Structure] draft too long: ${text.length} chars > ${MAX_DRAFT_CHARS}`);
            return error(res, `Draft too long (${text.length} chars, limit ${MAX_DRAFT_CHARS})`, 413, 'DRAFT_TOO_LONG');
        }
        const pages = parseDraftIntoPages(text, locale);
        console.log(`[Structure] parsed draft (${text.length} chars, locale=${locale || 'n/a'}) into ${pages.length} page(s)`);
        return json(res, { pages });
    });
}

module.exports = { register };
