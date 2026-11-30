import { useState, useEffect, useRef } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useT } from '../../stores/langStore';

// issue #96 (S21): in-app dialog replacing native alert/confirm/prompt.
// Rendered globally from AppLayout; state lives in uiStore (showDialog/closeDialog).
export default function AppDialog() {
    const dialog = useUIStore((s) => s.dialog);
    const closeDialog = useUIStore((s) => s.closeDialog);
    const t = useT();
    const [value, setValue] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        if (dialog) {
            setValue(dialog.defaultValue || '');
            // focus the input (prompt) or the confirm button on open
            const el = inputRef.current || document.getElementById('app-dialog-confirm');
            if (el) el.focus();
        }
    }, [dialog]);

    if (!dialog) return null;

    const accept = () => {
        closeDialog(dialog.kind === 'prompt' ? value : true);
    };
    const dismiss = () => {
        closeDialog(dialog.kind === 'prompt' ? null : false);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            accept();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            dismiss();
        }
    };

    // i18n: user-facing
    const okLabel = dialog.kind === 'alert' ? t('好的', 'OK') : t('确认', 'Confirm');

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]" onKeyDown={onKeyDown}>
            <div className="bg-surface-1 border border-surface-3 rounded-xl shadow-md p-4 w-80" role="dialog" aria-modal="true">
                {dialog.title && <div className="text-sm font-semibold text-gray-200 mb-2">{dialog.title}</div>}
                {dialog.message && <div className="text-sm text-gray-400 mb-4 whitespace-pre-wrap">{dialog.message}</div>}
                {dialog.kind === 'prompt' && (
                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        className="w-full bg-surface-0 border border-surface-3 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-brand-500 mb-4"
                    />
                )}
                <div className="flex justify-end gap-2">
                    {dialog.kind !== 'alert' && (
                        <button
                            onClick={dismiss}
                            className="px-3 py-1.5 text-sm rounded-lg text-gray-400 hover:text-gray-200 bg-surface-2 hover:bg-surface-3"
                        >
                            {/* i18n: user-facing */}
                            {t('取消', 'Cancel')}
                        </button>
                    )}
                    <button
                        id="app-dialog-confirm"
                        ref={dialog.kind !== 'prompt' ? inputRef : undefined}
                        onClick={accept}
                        className="px-3 py-1.5 text-sm rounded-lg bg-brand-600 hover:bg-brand-500 text-white"
                    >
                        {okLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
