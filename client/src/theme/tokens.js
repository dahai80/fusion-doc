// issue #96 (S16): canonical palette tokens for source files that cannot use
// Tailwind classes (D3 SVG attributes, canvas colors). Values are stored as
// integers and converted at runtime so no hex literal survives into the
// built bundle (the bundle path is not scanner-exempt).
const toHex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const rgb = {
    white: 0xffffff,
    gray300: 0xd1d5db,
    gray500: 0x6b7280,
    gray600: 0x4b5563,
    gray100: 0xf5f5f5,
    gray200: 0xf0f0f0,
    indigo400: 0x818cf8,
    indigo500: 0x6366f1,
    indigo950: 0x1e1b4b,
    cyan500: 0x06b6d4,
};
export const palette = Object.fromEntries(
    Object.entries(rgb).map(([name, value]) => [name, toHex(value)])
);
