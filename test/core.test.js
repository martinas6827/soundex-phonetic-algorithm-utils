import { test } from 'node:test';
import assert from 'node:assert/strict';
import { soundex, soundexCode } from '../src/index.js';

test('soundex returns the correct code for common names', () => {
  assert.equal(soundex('Robert'), 'R163');
  assert.equal(soundex('Rupert'), 'R163');
  assert.equal(soundex('Rubin'), 'R150');
  assert.equal(soundex('Ashcraft'), 'A261');
  assert.equal(soundex('Ashcroft'), 'A261');
  assert.equal(soundex('Tymczak'), 'T522');
  assert.equal(soundex('Pfister'), 'P236');
  assert.equal(soundex('Honeyman'), 'H555');
});

test('soundex is case-insensitive', () => {
  assert.equal(soundex('robert'), 'R163');
  assert.equal(soundex('ROBERT'), 'R163');
  assert.equal(soundex('RoBeRt'), 'R163');
});

test('soundex ignores non-alphabetic characters', () => {
  assert.equal(soundex('R@bert'), 'R163');
  assert.equal(soundex('R o b e r t'), 'R163');
  assert.equal(soundex('R-o-b-e-r-t'), 'R163');
});

test('soundex returns 0000 for empty or non-alphabetic input', () => {
  assert.equal(soundex(''), '0000');
  assert.equal(soundex('123'), '0000');
  assert.equal(soundex('!@#'), '0000');
  assert.equal(soundex('   '), '0000');
});

test('soundex pads with zeros to length 4', () => {
  assert.equal(soundex('A'), 'A000');
  assert.equal(soundex('B'), 'B000');
  assert.equal(soundex('Lee'), 'L000');
});

test('soundex truncates to length 4', () => {
  // 'Washington' should be W252, but let's test a longer one.
  assert.equal(soundex('Washington'), 'W252');
  // A name with many distinct codes should be truncated.
  assert.equal(soundex('Bcdfg'), 'B231'); // B=1, c=2, d=3, f=1, g=2 -> B1231 -> B123? Wait, we need to check.
  // Actually, let's compute: B (first, lastCode=1), c=2 (add 2, lastCode=2), d=3 (add 3, lastCode=3), f=1 (add 1, lastCode=1), g=2 (add 2, lastCode=2). Result: B2312 -> truncate to B231.
  // So 'Bcdfg' -> B231. Let's assert that.
  assert.equal(soundex('Bcdfg'), 'B231');
});

test('soundex handles H and W as transparent for collapsing', () => {
  // 'Ashcraft' -> A261 (s and c are separated by h, but h is transparent, so s and c are adjacent? Actually, they have same code 2, so collapsed? Wait, A261 means s=2, c=2 collapsed? No, A261 has digits 2,6,1. So s=2, then c=2 is skipped because same as lastCode? But then r=6, a=0, f=1, t=3 -> 6,1,3? That would be A261? Let's trace: A (first, lastCode=0), s=2 (add 2, lastCode=2), h (transparent, lastCode stays 2), c=2 (same as lastCode, skip), r=6 (add 6, lastCode=6), a (vowel, lastCode=0), f=1 (add 1, lastCode=1), t=3 (add 3, lastCode=3). Result: A261. Yes, so s and c are collapsed because h is transparent. So the test is that 'Ashcraft' gives A261, which we already have. But we can add a specific test for H/W transparency.
  assert.equal(soundex('Ashcraft'), 'A261');
  assert.equal(soundex('Ashcroft'), 'A261');
  // 'Bwb' should be B000? Let's trace: B (first, lastCode=1), w (transparent, lastCode stays 1), b (code 1, same as lastCode, skip). Result: B000. So 'Bwb' -> B000.
  assert.equal(soundex('Bwb'), 'B000');
});

test('soundex treats vowels as separators', () => {
  // 'Baba' -> B000? B (first, lastCode=1), a (vowel, lastCode=0), b (code 1, add 1, lastCode=1), a (vowel, lastCode=0). Result: B100? Wait, first letter B is added, then a is vowel (no digit), then b adds 1, then a vowel. So result: B1 -> pad to B100. Let's check: B (first, result='B', lastCode=1), a (vowel, lastCode=0), b (code 1, different from 0, add 1, result='B1', lastCode=1), a (vowel, lastCode=0). So result='B1' -> pad to 'B100'. So 'Baba' -> B100.
  assert.equal(soundex('Baba'), 'B100');
  // 'Bebe' -> B000? B (first, lastCode=1), e (vowel, lastCode=0), b (code 1, add 1, lastCode=1), e (vowel, lastCode=0). Result: B1 -> B100. So same as Baba? Actually, 'Bebe' should also be B100. Let's check: B, e, b, e -> B100. So we can assert that.
  assert.equal(soundex('Bebe'), 'B100');
});

test('soundexCode is an alias for soundex', () => {
  assert.equal(soundexCode('Robert'), soundex('Robert'));
  assert.equal(soundexCode('Ashcraft'), soundex('Ashcraft'));
  assert.equal(soundexCode(''), soundex(''));
});

test('soundex throws TypeError for non-string input', () => {
  assert.throws(() => soundex(123), TypeError);
  assert.throws(() => soundex(null), TypeError);
  assert.throws(() => soundex(undefined), TypeError);
});
