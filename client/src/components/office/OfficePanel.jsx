// =============================================================================
// Office import/export panel
// =============================================================================
import { useState, useEffect } from 'react';
import { api, apiUpload } from '../../lib/api';
import { useT } from '../../stores/langStore';

export default function OfficePanel({ pageId, pageTitle }) {
    const [status, setStatus] = useState(null);
    const [importing, setImporting] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [format, setFormat] = useState('docx');
    const [err, setErr] = useState('');
    const t = useT();

    useEffect(() => {
        api('GET', '/office/status').then(setStatus).catch(() => setStatus({ available: false }));
    }, []);

    const handleExport = async () => {
        if (!pageId) return;
        setExporting(true);
        setErr('');
        try {
            const res = await fetch(`/api/office/export/${pageId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ format }),
            });
            if (res.ok) {
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${pageTitle || 'export'}.${format}`;
                a.click();
                URL.revokeObjectURL(url);
            } else {
                const body = await res.json().catch(() => ({}));
                setErr(body.message || body.error || `Export failed (${res.status})`);
            }
        } catch (e) {
            console.error('[Office] Export error:', e);
            setErr(e.message);
        } finally {
            setExporting(false);
        }
    };

    const handleImport = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImporting(true);
        setErr('');
        try {
            // F7 fix: /api/office/import used JSON parseBody while the client sent multipart, breaking the contract.
            // Switched to /api/office/upload-import (server-side multipart endpoint) + the apiUpload helper.
            const result = await apiUpload('/office/upload-import', file);
            if (result.success || result.page_id) {
                window.location.href = `/page/${result.page_id}`;
            } else {
                setErr(result.error || result.message || 'Import failed');
            }
        } catch (e) {
            console.error('[Office] Import error:', e);
            setErr(e.message);
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="space-y-4 p-4">
            <h3 className="text-sm font-semibold text-gray-300">{t('Office 文档', 'Office Documents')}</h3>{/* i18n: user-facing */}
            {status && !status.available && (
                <div className="text-xs text-yellow-500 bg-yellow-500/10 rounded p-2">
                    {t('office-api 服务不可用 — 请启动 fusion-office office-api (:11492)', 'office-api service unavailable — start fusion-office office-api (:11492)')}{/* i18n: user-facing */}
                </div>
            )}
            {status?.available && status.capabilities && !status.capabilities.docx_export && (
                <div className="text-xs text-zinc-400 bg-surface-2 rounded p-2">
                    {t('当前 office-api 支持 xlsx/docx 导入、docx 导出与模板填充；xlsx/pptx 转换待上游支持', 'office-api currently supports xlsx/docx import, docx export and template fill; xlsx/pptx conversion awaits upstream support')}{/* i18n: user-facing */}
                </div>
            )}
            {err && (
                <div className="text-xs text-red-400 bg-red-500/10 rounded p-2">{err}</div>
            )}
            <div className="space-y-2">
                <label className="block text-xs text-gray-400">{t('导出格式', 'Export format')}</label>{/* i18n: user-facing */}
                <div className="flex gap-2">
                    {['docx', 'xlsx', 'pptx'].map(f => (
                        <button
                            key={f}
                            onClick={() => setFormat(f)}
                            className={`px-3 py-1 text-xs rounded ${format === f ? 'bg-brand-600 text-white' : 'bg-surface-2 text-gray-400'}`}
                        >
                            .{f}
                        </button>
                    ))}
                </div>
                <button
                    onClick={handleExport}
                    disabled={exporting || !pageId || !status?.available}
                    className="w-full py-2 text-xs bg-brand-600 hover:bg-brand-500 rounded-lg disabled:opacity-40"
                >
                    {exporting ? t('导出中...', 'Exporting...') : t(`导出为 .${format}`, `Export as .${format}`)}{/* i18n: user-facing */}
                </button>
            </div>
            <div className="border-t border-surface-3 pt-3">
                {/* i18n: user-facing */}
                <label className="block text-xs text-gray-400 mb-2">{t('导入文档', 'Import document')}</label>                <input
                    type="file"
                    accept=".docx,.xlsx,.pptx"
                    onChange={handleImport}
                    disabled={importing || !status?.available}
                    className="block w-full text-xs text-gray-400 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-surface-2 file:text-gray-300"
                />
            </div>
        </div>
    );
}
