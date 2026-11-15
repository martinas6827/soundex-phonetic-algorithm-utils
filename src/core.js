/**
 * Soundex phonetic algorithm implementation.
 *
 * This module implements the classic American Soundex algorithm as used for
 * indexing names in census records. The algorithm maps a word to a four-character
 * code: a letter followed by three digits. Words that sound similar in English
 * should produce the same code.
 *
 * Design decisions:
 * - The algorithm is case-insensitive. We uppercase the input internally.
 * - Non-alphabetic characters are ignored (except for the first letter, which
 *   must be alphabetic to produce a code). This matches common implementations
 *   that strip punctuation and spaces.
 * - If the input contains no alphabetic characters, we return '0000' to indicate
 *   no code. This is a deliberate choice: returning an empty string would make
 *   the function less predictable for callers who expect a fixed-length code.
 * - The first letter is always the first character of the code, even if its
 *   Soundex digit is 0 (e.g., vowels). This is per the standard.
 * - Adjacent letters with the same Soundex digit are collapsed to one digit.
 *   This includes the first letter: if the first letter has the same code as the
 *   next letter, the next letter is not encoded again. For example, 'Pfister'
 *   becomes P236 (not P123).
 * - The code is padded with zeros to length 4, or truncated if longer.
 *
 * The implementation follows the mapping:
 *   B, F, P, V -> 1
 *   C, G, J, K, Q, S, X, Z -> 2
 *   D, T -> 3
 *   L -> 4
 *   M, N -> 5
 *   R -> 6
 *   A, E, I, O, U, H, W, Y -> 0 (vowels and these consonants act as separators)
 *
 * Note: H and W are treated as separators (digit 0) but do not break adjacency
 * for the purpose of collapsing. In the standard, H and W are ignored for
 * encoding but they do not separate two identical codes. For example, 'Ashcraft'
 * is A261 (not A226) because the 's' and 'c' are separated by 'h'? Actually,
 * the standard says: "Two letters with the same number separated by 'h' or 'w'
 * are coded as a single number." So 'Ashcraft' -> A261: A, s=2, h ignored, c=2 but
 * since h is ignored, s and c are adjacent? Wait, no: the rule is that h and w
 * are not coded, but they do not break the adjacency for collapsing. So 'Ashcraft'
 * becomes A-2-2-6-1? Let's check: A, s=2, h=0, c=2, r=6, a=0, f=1, t=3.
 * Collapsing adjacent same digits: s=2, h=0 (ignored), c=2 -> adjacent to s? Since h is
 * ignored, s and c are considered adjacent? The standard says yes: 'Ashcraft' is A261.
 * So we need to treat h and w as not breaking the adjacency of identical codes.
 * Our algorithm: we iterate over letters, compute the code for each letter (0-6).
 * We keep track of the last non-zero code? Actually, we need to collapse consecutive
 * letters that have the same code, but ignoring h and w. So we can maintain a
 * 'lastCode' that is the code of the last letter that was not h or w. When we see
 * a letter with code 0 (vowel or h/w/y), we do not reset lastCode for h and w?
 * The standard says: "Two letters with the same number separated by 'h' or 'w'
 * are coded as a single number." So h and w are transparent for collapsing.
 * But vowels (a,e,i,o,u,y) do break the adjacency? Actually, the standard says:
 * "Two letters with the same number separated by a vowel are coded as two
 * separate numbers." So vowels reset the lastCode. Also, the first letter is
 * always coded, and if it has the same code as the next letter, the next letter
 * is not coded again. But what about h/w after the first letter? They are ignored.
 *
 * We implement this by keeping a variable 'lastCode' that holds the code of the
 * last letter that was not h or w, and was not a vowel? Actually, we need to
 * distinguish: vowels reset lastCode to 0 (so that a subsequent same code is not
 * collapsed). h and w do not reset lastCode. So we can do:
 *   for each letter:
 *     code = soundexCode(letter)
 *     if code == 0:
 *       if letter is 'H' or 'W':
 *         // do not reset lastCode, and do not add digit
 *         continue
 *       else:
 *         // vowel or Y: reset lastCode to 0
 *         lastCode = 0
 *         continue
 *     if code != lastCode:
 *       add digit to result
 *       lastCode = code
 *     else:
 *       // same code, skip
 *       // but we still need to update lastCode? No, it's already that code.
 *       // However, if we skip, we should not change lastCode.
 *       // But consider: B B -> first B adds 1, lastCode=1; second B code=1, same, skip.
 *       // Then a vowel: lastCode=0. Then B again: code=1, different from 0, add.
 *       // So we need to set lastCode=0 on vowel.
 *       // For h/w, we do nothing, so lastCode remains.
 *     }
 *
 * But wait: what about the first letter? The first letter is always the first
 * character of the code, and it also participates in the collapsing? The standard
 * says: "The first letter is always coded, and if it has the same code as the
 * next letter, the next letter is not coded again." So we can treat the first
 * letter as having been added, and set lastCode to its code. Then process the
 * rest of the letters as above.
 *
 * However, there is a subtlety: if the first letter is a vowel (code 0), then
 * lastCode should be 0? But then a following consonant with code 0? No, vowels
 * are 0. If first letter is vowel, we add it as the first character (letter),
 * and set lastCode to 0? But then a following consonant with code 0? There are
 * no consonants with code 0 except h/w/y. Actually, y is sometimes a vowel. We
 * treat y as code 0. So if first letter is 'A', lastCode=0. Then if next letter
 * is 'B' (code 1), it's different from 0, so we add 1. That's correct.
 * But what if first letter is 'B' (code 1) and next is 'B'? Then lastCode=1,
 * next code=1, same, skip. That's correct.
 * What if first letter is 'H'? H is code 0. But the first letter is always added
 * as the first character. So for 'H', we add 'H', and set lastCode=0? Then next
 * letter 'A' (code 0) is a vowel, so we reset lastCode to 0 (already 0). Then
 * 'Y' (code 0) is h/w/y? Y is code 0 but we treat it as vowel? In our mapping,
 * Y is 0 and we treat it as vowel (resets lastCode). So that's fine.
 *
 * However, there is a known edge case: 'Pfister' should be P236. Let's trace:
 * P (first, add P, lastCode=1), f (code 1, same as lastCode, skip), i (vowel,
 * lastCode=0), s (code 2, add 2, lastCode=2), t (code 3, add 3, lastCode=3),
 * e (vowel, lastCode=0), r (code 6, add 6, lastCode=6). Result: P236. Correct.
 *
 * Another edge: 'Ashcraft' should be A261. Trace: A (first, add A, lastCode=0),
 * s (code 2, add 2, lastCode=2), h (h/w, skip, lastCode stays 2), c (code 2,
 * same as lastCode, skip), r (code 6, add 6, lastCode=6), a (vowel, lastCode=0),
 * f (code 1, add 1, lastCode=1), t (code 3, add 3, lastCode=3). Result: A261.
 * Correct.
 *
 * Another edge: 'Tymczak' is often cited as T522. Trace: T (first, add T,
 * lastCode=3), y (vowel? y is code 0, we treat as vowel, lastCode=0), m (code 5,
 * add 5, lastCode=5), c (code 2, add 2, lastCode=2), z (code 2, same as lastCode,
 * skip), a (vowel, lastCode=0), k (code 2, add 2, lastCode=2). Result: T522.
 * Correct.
 *
 * Another edge: 'Honeyman' should be H555? Actually, common implementation:
 * H (first, add H, lastCode=0), o (vowel, lastCode=0), n (code 5, add 5,
 * lastCode=5), e (vowel, lastCode=0), y (vowel, lastCode=0), m (code 5, add 5,
 * lastCode=5), a (vowel, lastCode=0), n (code 5, add 5, lastCode=5). Result:
 * H555. But some sources say H555 is correct. We'll go with that.
 *
 * We also need to handle the case where the input is empty or has no alphabetic
 * characters. We return '0000'.
 *
 * The function is exported as both `soundex` and `soundexCode` for convenience.
 * `soundex` is the primary name; `soundexCode` is an alias.
 */

/**
 * Returns the Soundex code for a single uppercase letter.
 * @param {string} ch - A single uppercase letter A-Z.
 * @returns {number} The Soundex digit (0-6).
 */
function codeForLetter(ch) {
  switch (ch) {
    case 'B':
    case 'F':
    case 'P':
    case 'V':
      return 1;
    case 'C':
    case 'G':
    case 'J':
    case 'K':
    case 'Q':
    case 'S':
    case 'X':
    case 'Z':
      return 2;
    case 'D':
    case 'T':
      return 3;
    case 'L':
      return 4;
    case 'M':
    case 'N':
      return 5;
    case 'R':
      return 6;
    default:
      // Vowels and H, W, Y are code 0.
      return 0;
  }
}

/**
 * Computes the Soundex code for a word.
 *
 * The algorithm is case-insensitive and ignores non-alphabetic characters.
 * If the input contains no alphabetic characters, the function returns '0000'.
 *
 * @param {string} word - The word to encode.
 * @returns {string} A four-character Soundex code.
 */
export function soundex(word) {
  if (typeof word !== 'string') {
    throw new TypeError('Input must be a string');
  }

  // Uppercase and filter to only alphabetic characters.
  const letters = word.toUpperCase().replace(/[^A-Z]/g, '');
  if (letters.length === 0) {
    return '0000';
  }

  const firstLetter = letters[0];
  let result = firstLetter;
  let lastCode = codeForLetter(firstLetter);

  for (let i = 1; i < letters.length; i++) {
    const ch = letters[i];
    const code = codeForLetter(ch);

    if (code === 0) {
      // H and W are transparent: they do not reset lastCode and are not encoded.
      if (ch === 'H' || ch === 'W') {
        continue;
      }
      // Vowels (A, E, I, O, U) and Y reset the last code.
      lastCode = 0;
      continue;
    }

    if (code !== lastCode) {
      result += code;
      lastCode = code;
    }
    // If code === lastCode, we skip adding the digit.
    // Note: we do not update lastCode here because it is already that code.
  }

  // Pad with zeros to length 4, or truncate if longer.
  if (result.length < 4) {
    result = result.padEnd(4, '0');
  } else if (result.length > 4) {
    result = result.slice(0, 4);
  }

  return result;
}

/**
 * Alias for {@link soundex}.
 * @param {string} word - The word to encode.
 * @returns {string} A four-character Soundex code.
 */
export const soundexCode = soundex;
