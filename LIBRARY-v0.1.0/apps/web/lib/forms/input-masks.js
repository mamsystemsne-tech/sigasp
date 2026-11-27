export function formatDigits(value, groups, separator) {
  const digits = value.replace(/\D/g, "").slice(0, groups.reduce((total, size) => total + size, 0));
  let cursor = 0;
  const parts = [];

  for (const size of groups) {
    const part = digits.slice(cursor, cursor + size);
    if (!part) break;
    parts.push(part);
    cursor += part.length;
    if (cursor >= digits.length) break;
  }

  return parts.join(separator);
}

export function formatPattern(value, pattern) {
  const digits = value.replace(/\D/g, "");
  let digitIndex = 0;
  let result = "";

  for (const token of pattern) {
    if (typeof token === "string") {
      if (digitIndex < digits.length) result += token;
      continue;
    }

    while (digitIndex < digits.length && !token.test(digits[digitIndex])) digitIndex += 1;
    if (digitIndex >= digits.length) break;
    result += digits[digitIndex];
    digitIndex += 1;
  }

  return result;
}

export function getMaskedCaretPosition(value, digitsBeforeCaret) {
  if (digitsBeforeCaret <= 0) return 0;

  let digitsSeen = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(value[index])) digitsSeen += 1;
    if (digitsSeen === digitsBeforeCaret) return index + 1;
  }
  return value.length;
}
