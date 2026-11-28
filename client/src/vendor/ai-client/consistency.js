// Issue #57: sampling helpers for execution-consistency selection on
// high-stakes write steps (SheetAlign, arXiv 2611.26069). Zero-training:
// re-sample the write-class round k extra times at temperature > 0. Since
// issue #68 the verdict itself lives in execution-selection.js — every
// candidate plan runs on a sandbox and is graded; this module keeps the
// sampler and the plan signatures the selection grades against.

// Issue #61: small models drift benignly between 42 and "42" and between
// "=A1*2" and "A1*2"; the plans are the same write. Canonicalize scalar
// strings before signing so type drift and formula-prefix omission do not
// count as disagreement — plain text is untouched.
const NUMERIC = /^-?\d+(?:\.\d+)?$/;

const canonicalScalar = (value) => {
    if (typeof value !== 'string') return value;
    let text = value.trim();
    while (text.startsWith('=')) text = text.slice(1).trim();
    return NUMERIC.test(text) ? Number(text) : text;
};

const stable = (value) => {
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === 'object') {
        return Object.keys(value).sort().map(key => [key, stable(value[key])]);
    }
    return canonicalScalar(value);
};

/** A key-order-insensitive signature of one tool call's arguments. */
export function argSignature(args) {
    return JSON.stringify(stable(args ?? {}));
}

/** A key-order- and order-insensitive signature of a whole tool plan. */
export function planSignature(calls) {
    return JSON.stringify((calls || []).map(call => [call.name, argSignature(call.input)]).sort());
}

/**
 * One extra sample of the current round: drain the chat stream and keep only
 * the proposed tool calls. Best-effort — a failed or stopped sample simply
 * does not count as a candidate. `stopped` is a promise resolving to true
 * when the user stops the assistant mid-sample.
 */
export async function sampleToolPlan(chat, messages, options, stopped) {
    const calls = [];
    try {
        const iter = chat(messages, options)[Symbol.asyncIterator]();
        for (;;) {
            const next = await Promise.race([iter.next(), stopped]);
            if (next === true) {
                Promise.resolve(iter.return?.()).catch(() => {});
                return { stopped: true, calls: null };
            }
            if (next.done) break;
            const part = next.value;
            if (part?.type === 'tool') {
                calls.push({ id: '', name: String(part.name || ''), input: part.input && typeof part.input === 'object' ? part.input : {} });
            }
        }
    } catch {
        return { stopped: false, calls: null };
    }
    return { stopped: false, calls };
}
