// P0-F1 fix: login/setup page. Rendered by the App gate when unauthenticated or the system is not set up.
// mode='login' | 'setup'. setup creates the first admin; afterwards it's login.
import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { useT } from '../../stores/langStore';

export default function AuthPage({ mode = 'login' }) {
    const { login, setup, error, errorCode, loading } = useAuthStore();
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

    // LOCAL_AUTH_DISABLED (410): this instance delegates accounts to fusion-identity, so local sign-in can never succeed here
    const errorText = errorCode === 'LOCAL_AUTH_DISABLED'
        ? t('本实例未开启本地账号登录，账号由 fusion-identity 统一管理', 'Local sign-in is disabled on this instance; accounts are managed by fusion-identity') // i18n: user-facing
        : errorCode === 'AUTH_FAILED'
            ? t('邮箱或密码错误', 'Invalid email or password') // i18n: user-facing
            : error;

    return (
        <div className="auth-backdrop relative min-h-screen min-h-[100dvh] flex items-center justify-center bg-surface-0 px-4 py-10">
            <div className="auth-dots" aria-hidden="true" />
            <form onSubmit={submit} className="auth-card relative w-full max-w-sm rounded-2xl p-6 sm:p-8 space-y-4">
                <h1 className="text-xl font-semibold text-surface-fg">
                    {isSetup ? t('初始化 Fusion-Doc 管理员', 'Initialize Fusion-Doc admin') : t('登录 Fusion-Doc', 'Sign in to Fusion-Doc')}{/* i18n: user-facing */}
                </h1>
                {errorText && <div role="alert" className="text-sm text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-950/40 rounded-lg px-3 py-2">{errorText}</div>}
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
