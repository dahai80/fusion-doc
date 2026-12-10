// =============================================================================
// Fusion-Doc — content-draft structuring service (issue #103)
// Deterministic parser: markdown-ish assistant draft -> pages[].
// The office chat draft-then-finalize flow (fusion-site) emits one
// "## Page N: title" heading per page; this service splits it so the site
// renders page cards without owning document-structuring logic.
// No LLM involved — parsing is fully deterministic.
// =============================================================================

// Tolerant page heading: 1-4 leading #, optional bold markers, "Page 3" or
// CJK "第 3 页", optional separator, then the title text.
const PAGE_HEADING = /^\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:Page\s*(\d+)|第\s*(\d+)\s*页)\s*(?:\*\*)?\s*[:：\-—]?\s*(.*?)\s*(?:\*\*)?\s*$/i;

// Per-page layout hints: "footer: ..." / "numbering: ..." (CJK aliases too).
const FOOTER_LINE = /^\s*(?:footer|页脚|页脚文字)\s*[:：]\s*(.+?)\s*$/i;
const NUMBERING_LINE = /^\s*(?:numbering|page\s*number|页码)\s*[:：]\s*(.+?)\s*$/i;

const MAX_DRAFT_CHARS = 200000;
const TITLE_FALLBACK_EN = 'Page';
const TITLE_FALLBACK_ZH = '页';

function matchPageHeading(line) {
    const m = line.match(PAGE_HEADING);
    if (!m) return null;
    const num = m[1] || m[2];
    return { num: num ? parseInt(num, 10) : null, title: m[3] || '' };
}

// Parse a draft into pages. locale ('zh' | 'en' | BCP47) only affects the
// fallback title when the draft has no page headings at all.
function parseDraftIntoPages(text, locale) {
    const zh = typeof locale === 'string' && /^zh/i.test(locale);
    const fallbackTitle = `${zh ? TITLE_FALLBACK_ZH : TITLE_FALLBACK_EN} 1`;

    if (typeof text !== 'string' || !text.trim()) {
        return [{ title: fallbackTitle, body: '' }];
    }

    const lines = text.split(/\r?\n/);
    const pages = [];
    let current = null;

    const pushCurrent = () => {
        if (!current) return;
        const bodyLines = [];
        const layout = {};
        for (const line of current.bodyLines) {
            const f = line.match(FOOTER_LINE);
            const n = line.match(NUMBERING_LINE);
            if (f) layout.footer = f[1];
            else if (n) layout.numbering = n[1];
            else bodyLines.push(line);
        }
        const page = { title: current.title, num: current.num, body: bodyLines.join('\n').trim(), layout };
        pages.push(page);
    };

    for (const line of lines) {
        const heading = matchPageHeading(line);
        if (heading) {
            pushCurrent();
            current = { num: heading.num, title: heading.title, bodyLines: [] };
        } else if (current) {
            current.bodyLines.push(line);
        } else {
            // prose before the first page heading — open an implicit first page
            current = { num: 1, title: '', bodyLines: [line] };
        }
    }
    pushCurrent();

    // No explicit page headings anywhere: single page, use the first short
    // line as the title (tolerant — no markdown dependency).
    const singleUntitled = pages.length === 1 && !pages[0].title;

    // Fabricate titles for heading-less pages (keep body order).
    pages.forEach((page, i) => {
        if (!page.title) {
            page.title = `${zh ? TITLE_FALLBACK_ZH : TITLE_FALLBACK_EN} ${page.num || i + 1}`;
        }
        delete page.num;
        if (!page.layout || (page.layout.footer === undefined && page.layout.numbering === undefined)) {
            delete page.layout;
        }
    });

    if (singleUntitled) {
        const firstLine = pages[0].body.split('\n').find((l) => l.trim());
        if (firstLine && firstLine.trim().length <= 80) {
            pages[0].title = firstLine.trim().replace(/^#{1,4}\s*/, '').trim();
        }
    }

    return pages;
}

module.exports = {
    parseDraftIntoPages,
    PAGE_HEADING,
    MAX_DRAFT_CHARS,
};
