/**
 * Answer patterns for the lesson's typed answers. Students write numbers with
 * or without commas ("38,400"), alone or at the end of their math
 * ("300 x 0.6 = 180"), and with a word after ("180 people").
 */

/** A whole number with optional thousands commas: 38400 or 38,400. */
const digits = (n: number) => {
  const plain = String(n);
  const commas = n.toLocaleString('en-US');
  return plain === commas ? plain : `(?:${plain}|${commas})`;
};

/** A whole number, alone or at the end of worked-out math, with an optional word after it ("180 people"). */
export const num = (n: number) => new RegExp(`^\\s*(?:[^=]*=\\s*)?${digits(n)}(?:\\s*[a-z][a-z ]*)?\\s*\\.?$`, 'i');

const NUMBER_WORDS =
  'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|none';

/** A number written in words ("ten") with no digits: a format slip, not a math slip. */
export const SPELLED = {
  match: new RegExp(`^[^\\d]*\\b(?:${NUMBER_WORDS})\\b[^\\d]*$`, 'i'),
  text: 'Write the number with digits, like 10 instead of ten.',
  format: true,
};

/** 3:45 in the afternoon, written any common way: 3:45, 3:45 PM, 3:45pm, 3:45 p.m., or 15:45. */
export const QUARTER_TO_FOUR = /^\s*(?:3:45\s*(?:p\.?\s*m\.?)?|15:45)\s*\.?$/i;
