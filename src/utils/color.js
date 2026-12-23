/** @param {number} color */
export const toHex = color => `#${color.toString(16).padStart(6, "0").toUpperCase()}`;
