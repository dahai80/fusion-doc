// P0-F1 fix: login/setup page. Rendered by the App gate when unauthenticated or the system is not set up.
// mode='login' | 'setup'. setup creates the first admin; afterwards it's login.
import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { useT } from '../../stores/langStore';

export default function AuthPage({ mode = 'login' }) {
    const { login, setup, error, loading } = useAuthStore();
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const isSetup = mode === 'setup';
    const t = useT();

    const submit = async (e) => {
        e.preventDefault();
        try {
            if (isSetup) await setup(email, name, password);
            else await login(email, password);
        } catch (_) { /* error already stored in the store */ }
    };

    return (
        <div className="h-screen flex items-center justify-center bg-surface-0">
            <form onSubmit={submit} className="w-full max-w-sm bg-surface-1 rounded-xl shadow-lg p-8 space-y-4">
                <h1 className="text-xl font-semibold text-surface-fg">
                    {isSetup ? t('初始化 Fusion-Doc 管理员', 'Initialize Fusion-Doc admin') : t('登录 Fusion-Doc', 'Sign in to Fusion-Doc')}{/* i18n: user-facing */}
                </h1>
                {error && <div className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 rounded p-2">{error}</div>}
                <input
                    type="email"
                    placeholder={t("邮箱", "Email") /* i18n: user-facing */}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded border border-surface-2 bg-surface-0 text-surface-fg outline-none focus:border-focus-ring focus:ring-1 focus:ring-focus-ring"
                />
                {isSetup && (
                    <input
                        type="text"
                        placeholder={t("显示名称", "Display name") /* i18n: user-facing */}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3 py-2 rounded border border-surface-2 bg-surface-0 text-surface-fg outline-none focus:border-focus-ring focus:ring-1 focus:ring-focus-ring"
                    />
                )}
                <input
                    type="password"
                    placeholder={isSetup ? t('密码 (至少 8 位)', 'Password (min 8 chars)') : t('密码', 'Password') /* i18n: user-facing */}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded border border-surface-2 bg-surface-0 text-surface-fg outline-none focus:border-focus-ring focus:ring-1 focus:ring-focus-ring"
                />
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 rounded bg-primary hover:bg-primary-hover text-white font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1 disabled:opacity-50"
                >
                    {loading ? t('处理中…', 'Working…') : (isSetup ? t('完成安装', 'Finish setup') : t('登录', 'Sign in'))}{/* i18n: user-facing */}
                </button>
            </form>
        </div>
    );
}
