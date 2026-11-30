// =============================================================================
// Fusion-Doc — export controller (BookStack export capabilities)
// Supports Markdown / HTML / PDF / Office formats
// =============================================================================

const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const { notFound, error } = require('../utils/response');
const { officeExport } = require('../services/office');
const { palette } = require('../utils/color-tokens');
// P1-P5 fix: stream downloads instead of readFileSync, avoiding OOM from loading large PDF/DOCX files fully into memory
const { createReadStream, mkdirSync, writeFileSync, existsSync, statSync, unlinkSync } = require('fs');

// Stream an already-generated file, clean up temp when done; stream errors do not kill the process
function streamFile(res, filePath, contentType, filename, cleanupPaths) {
    const stat = statSync(filePath);
    res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
        'Content-Length': stat.size,
    });
    const stream = createReadStream(filePath);
    stream.on('error', (e) => {
        console.error(`[Export] stream error ${filePath}: ${e.message}`);
        if (!res.writableEnded) res.end();
    });
    stream.on('end', () => {
        for (const p of cleanupPaths) { try { unlinkSync(p); } catch (_) { /* cleanup optional */ } }
    });
    stream.pipe(res);
}

function register(app) {
  const { db } = app;

  app.registerRoute('GET', '/api/export/:format/:id', async (req, res) => {
    const { format, id } = req.params;
    let page = db ? db.prepare('SELECT * FROM pages WHERE id = ?').get(id) : require('../db').readJSON('pages', id);
    if (!page) return notFound(res, 'Page not found');

    const markdown = `# ${page.title}\n\n${page.markdown || page.content || ''}`;

    switch (format) {
      case 'markdown':
        res.writeHead(200, {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(page.slug || 'page')}.md"`,
        });
        res.end(markdown);
        break;

      case 'html':
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(page.slug || 'page')}.html"`,
        });
        res.end(htmlTemplate(page.title, markdown));
        break;

      case 'pdf':
        try {
          const tmpDir = path.join(app.config.dataDir, 'exports');
          mkdirSync(tmpDir, { recursive: true });
          const mdPath = path.join(tmpDir, `${id}.md`);
          const pdfPath = path.join(tmpDir, `${id}.pdf`);
          writeFileSync(mdPath, markdown, 'utf-8');
          try {
            await execFileAsync('pandoc', [mdPath, '-o', pdfPath, '--pdf-engine=weasyprint'], { timeout: 30000 });
          } catch {
            try {
              await execFileAsync('pandoc', [mdPath, '-o', pdfPath], { timeout: 30000 });
            } catch { /* pandoc not available */ }
          }
          if (existsSync(pdfPath)) {
            streamFile(res, pdfPath, 'application/pdf', `${page.slug || 'page'}.pdf`, [mdPath, pdfPath]);
          } else {
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(markdown);
            try { unlinkSync(mdPath); } catch (_) { /* cleanup optional */ }
          }
        } catch {
          res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(markdown);
        }
        break;

      case 'docx':
        // issue #92 (RFC office#64 H2): docx export via office-api /v1/docx/write
        try {
          const result = await officeExport(app, { page, format: 'docx' });
          if (result.file_path && existsSync(result.file_path)) {
            streamFile(res, result.file_path, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', `${page.slug || 'page'}.docx`, [result.file_path]);
          } else {
            error(res, 'docx export produced no file', 502);
          }
        } catch (e) {
          console.warn(`[Export] docx export failed for page ${id}: ${e.message}`);
          error(res, `docx export failed: ${e.message}`, e.status || 502);
        }
        break;

      default:
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(markdown);
    }
  });
}

function htmlTemplate(title, content) {
  const safeTitle = title.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  return `<!DOCTYPE html><html lang="zh-CN"><head>
<meta charset="utf-8"><title>${safeTitle}</title>
<style>body{max-width:800px;margin:0 auto;padding:2em;font-family:-apple-system,BlinkMacSystemFont,sans-serif;line-height:1.6;color:${palette.gray600};background:${palette.white}}img{max-width:100%}pre{background:${palette.gray100};padding:1em;overflow-x:auto}code{background:${palette.gray200};padding:.2em .4em;border-radius:3px}</style>
</head><body>${content}</body></html>`;
}

module.exports = { register };
