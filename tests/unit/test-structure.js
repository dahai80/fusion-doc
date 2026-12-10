// =============================================================================
// Fusion-Doc — content-draft structuring tests (issue #103)
// Covers the POST /api/structure contract: tolerant page-heading splitting,
// CJK variants, layout hint extraction, and no-heading fallback.
// =============================================================================

const { test } = require('node:test');
const assert = require('node:assert');
const { parseDraftIntoPages } = require('../../server/services/structure');

test('splits an assistant draft on ## Page N: title headings', () => {
    const draft = [
        '## Page 1: Cover',
        'Welcome to the report.',
        '',
        '## Page 2: Results',
        'Revenue grew 20%.',
    ].join('\n');
    const pages = parseDraftIntoPages(draft);
    assert.equal(pages.length, 2);
    assert.equal(pages[0].title, 'Cover');
    assert.equal(pages[0].body, 'Welcome to the report.');
    assert.equal(pages[1].title, 'Results');
    assert.equal(pages[1].body, 'Revenue grew 20%.');
    assert.ok(!('layout' in pages[0]));
});

test('tolerates prose before the first heading and missing titles', () => {
    const draft = 'Intro paragraph.\n\n## Page 2\nBody two.';
    const pages = parseDraftIntoPages(draft);
    assert.equal(pages.length, 2);
    assert.equal(pages[0].title, 'Page 1');
    assert.ok(pages[0].body.includes('Intro paragraph.'));
    assert.equal(pages[1].title, 'Page 2');
});

test('parses CJK page headings (第 N 页) and zh fallback', () => {
    const draft = '第 1 页：封面\n内容一\n第 2 页：结论\n内容二';
    const pages = parseDraftIntoPages(draft, 'zh-CN');
    assert.equal(pages.length, 2);
    assert.equal(pages[0].title, '封面');
    assert.equal(pages[1].title, '结论');
});

test('extracts footer/numbering layout hints and strips them from body', () => {
    const draft = [
        '## Page 1: Data',
        'Numbering: roman',
        'footer: Q4 2026 report',
        'Table content here.',
    ].join('\n');
    const pages = parseDraftIntoPages(draft);
    assert.equal(pages.length, 1);
    assert.deepEqual(pages[0].layout, { footer: 'Q4 2026 report', numbering: 'roman' });
    assert.ok(!pages[0].body.includes('footer:'));
    assert.ok(pages[0].body.includes('Table content here.'));
});

test('falls back to a single page when no headings exist', () => {
    const pages = parseDraftIntoPages('Just some prose.\nSecond line.', 'en');
    assert.equal(pages.length, 1);
    assert.equal(pages[0].title, 'Just some prose.');
    assert.equal(pages[0].body, 'Just some prose.\nSecond line.');
});

test('empty or non-string draft yields one empty page', () => {
    assert.deepEqual(parseDraftIntoPages(''), [{ title: 'Page 1', body: '' }]);
    assert.deepEqual(parseDraftIntoPages(null), [{ title: 'Page 1', body: '' }]);
});
