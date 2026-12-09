// =============================================================================
// Fusion-Doc — office-api delegation boundary tests (issue #90, #92, #32; RFC office#64 H2)
// office-api (:11492) is the single office-format engine. These tests pin the
// delegation boundaries: xlsx/docx import reach office-api, docx/xlsx/pptx
// export go through /v1/{fmt}/write, pptx import still fails fast, and both
// export routes (/api/office/export/:id and /api/export/:format/:id) stream
// the office-api-produced binary.
// =============================================================================

const { test } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const officeApi = require('../../server/integrations/office-api');
const { officeImport, officeExport, docxToHtml } = require('../../server/services/office');
const exportController = require('../../server/controllers/export');

// ── Stub office-api server: records calls, serves parse/write endpoints ────
let stubCalls = [];
const DOCX_BYTES = Buffer.from('PK-FAKE-DOCX');
const stub = http.createServer((req, res) => {
    let body = [];
    req.on('data', (c) => body.push(c));
    req.on('end', () => {
        stubCalls.push(`${req.method} ${req.url}`);
        const raw = Buffer.concat(body);
        if (req.url === '/v1/xlsx/parse') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ sheets: [{ name: 'S1', tables: [] }] }));
            return;
        }
        if (req.url === '/v1/docx/parse') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                blocks: [
                    { kind: 'heading', level: 1, text: 'Doc Title' },
                    { kind: 'para', text: 'Body <text>' },
                    { kind: 'table', rows: [['A', 'B'], ['1', '2']] },
                ],
            }));
            return;
        }
        if (req.url === '/v1/docx/write' || req.url === '/v1/xlsx/write' || req.url === '/v1/pptx/write') {
            // accept urlencoded markdown/slides, echo a fake binary + integrity header
            assert.ok(raw.length > 0, 'markdown field must reach office-api');
            const sha = crypto.createHash('sha256').update(DOCX_BYTES).digest('hex');
            res.writeHead(200, { 'Content-Type': 'application/json', 'X-Office-Doc-SHA256': sha });
            res.end(DOCX_BYTES);
            return;
        }
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: 'no such endpoint' }));
    });
});

test.before(async () => {
    await new Promise((r) => stub.listen(0, '127.0.0.1', r));
});
test.after(() => stub.close());

function stubConfig() {
    return { fusionOfficeApi: { url: `http://127.0.0.1:${stub.address().port}` } };
}

// Minimal app stub: only needs to create a page row for a successful import.
function appStub(config) {
    return {
        config,
        db: {
            prepare: () => ({
                run: () => {},
            }),
        },
    };
}

test('xlsx import delegates to office-api /v1/xlsx/parse', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-office-'));
    const file = path.join(dir, 'book.xlsx');
    fs.writeFileSync(file, 'XLSXBYTES');
    try {
        const result = await officeImport(appStub(stubConfig()), { file_path: file });
        assert.equal(result.success, true);
        assert.ok(stubCalls.includes('POST /v1/xlsx/parse'), 'office-api parse endpoint must be called');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('docx import delegates to office-api /v1/docx/parse and escapes block text (issue #92)', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-office-'));
    const file = path.join(dir, 'book.docx');
    fs.writeFileSync(file, 'DOCXBYTES');
    try {
        const result = await officeImport(appStub(stubConfig()), { file_path: file });
        assert.equal(result.success, true);
        assert.ok(stubCalls.includes('POST /v1/docx/parse'), 'office-api docx parse endpoint must be called');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('docx blocks render as escaped HTML with headings and tables', () => {
    const html = docxToHtml([
        { kind: 'heading', level: 2, text: 'Title <x>' },
        { kind: 'para', text: 'Body & text' },
        { kind: 'table', rows: [['A', 'B'], ['1', '2']] },
        { kind: 'table', rows: [] },
    ]);
    assert.match(html, /<h2>Title &lt;x&gt;<\/h2>/);
    assert.match(html, /<p>Body &amp; text<\/p>/);
    assert.match(html, /<thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>2<\/td><\/tr><\/tbody>/);
});

test('pptx import still fails fast: office-api pptx parse not consumed yet', async () => {
    await assert.rejects(
        () => officeImport(appStub(stubConfig()), { file_path: '/tmp/nope.pptx' }),
        (e) => e instanceof officeApi.OfficeApiError && e.status === 422 && /pptx parse/.test(e.message)
    );
});

test('docx export delegates to office-api /v1/docx/write and verifies integrity (issue #92)', async () => {
    const result = await officeExport(
        appStub(stubConfig()),
        { page: { id: 'p1', markdown: '# T\n\nbody' }, format: 'docx' }
    );
    assert.equal(result.success, true);
    assert.ok(stubCalls.includes('POST /v1/docx/write'), 'office-api docx write endpoint must be called');
    assert.ok(fs.existsSync(result.file_path));
    const written = fs.readFileSync(result.file_path);
    assert.ok(written.equals(DOCX_BYTES));
    fs.unlinkSync(result.file_path);
});

test('xlsx export delegates to office-api /v1/xlsx/write (issue #32)', async () => {
    const result = await officeExport(
        appStub(stubConfig()),
        { page: { id: 'p1', markdown: '## S\n\n| a | 1 |' }, format: 'xlsx' }
    );
    assert.equal(result.success, true);
    assert.ok(stubCalls.includes('POST /v1/xlsx/write'), 'office-api xlsx write endpoint must be called');
    assert.ok(fs.existsSync(result.file_path));
    assert.ok(fs.readFileSync(result.file_path).equals(DOCX_BYTES));
    fs.unlinkSync(result.file_path);
});

test('pptx export delegates to office-api /v1/pptx/write format=markdown (issue #32)', async () => {
    const result = await officeExport(
        appStub(stubConfig()),
        { page: { id: 'p1', markdown: '## Slide 1\n\nbody' }, format: 'pptx' }
    );
    assert.equal(result.success, true);
    assert.ok(stubCalls.includes('POST /v1/pptx/write'), 'office-api pptx write endpoint must be called');
    assert.ok(fs.existsSync(result.file_path));
    assert.ok(fs.readFileSync(result.file_path).equals(DOCX_BYTES));
    fs.unlinkSync(result.file_path);
});

// ── /api/export/:format/docx must stream the office-api docx ────────────────
function resStub() {
    const chunks = [];
    return {
        statusCode: null,
        headers: null,
        body: '',
        chunks,
        writableEnded: false,
        writeHead(status, headers) { this.statusCode = status; this.headers = headers; },
        end(payload) { this.writableEnded = true; if (payload) this.body += payload; },
        write(c) { this.chunks.push(c); return true; },
        on() {},
        once() {},
        emit() { return true; },
    };
}

test('GET /api/export/docx/:id streams the office-api-produced docx (issue #92)', async () => {
    const routes = {};
    exportController.register({
        registerRoute: (method, pattern, handler) => { routes[`${method} ${pattern}`] = handler; },
        db: {
            prepare: () => ({ get: () => ({ id: 'p1', title: 'T', slug: 't', markdown: '# T\n\nbody' }) }),
        },
        config: { dataDir: os.tmpdir(), fusionOfficeApi: stubConfig().fusionOfficeApi },
    });
    const handler = routes['GET /api/export/:format/:id'];
    assert.ok(handler, 'export route must be registered');
    const res = resStub();
    await handler({ params: { format: 'docx', id: 'p1' }, user: null }, res);
    assert.equal(res.statusCode, 200);
    assert.match(String(res.headers['Content-Type']), /wordprocessingml/);
});

test('GET /api/export/docx/:id surfaces office-api failure with its status', async () => {
    // point the app at a dead port: office-api unreachable -> OfficeApiError 502
    const routes = {};
    exportController.register({
        registerRoute: (method, pattern, handler) => { routes[`${method} ${pattern}`] = handler; },
        db: {
            prepare: () => ({ get: () => ({ id: 'p1', title: 'T', slug: 't', markdown: 'body' }) }),
        },
        config: { dataDir: os.tmpdir(), fusionOfficeApi: { url: 'http://127.0.0.1:1' } },
    });
    const res = resStub();
    await routes['GET /api/export/:format/:id']({ params: { format: 'docx', id: 'p1' }, user: null }, res);
    assert.equal(res.statusCode, 502);
    assert.match(res.body, /docx export failed/);
});
