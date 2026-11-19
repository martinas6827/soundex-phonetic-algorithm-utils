# soundex-phonetic-algorithm-utils

Computes a four-character Soundex phonetic code for a word to match similar-sounding English names.

## Usage

```js
import { soundex } from 'soundex-phonetic-algorithm-utils';

soundex('Robert');   // 'R163'
soundex('Rupert');   // 'R163'
soundex('Ashcraft'); // 'A261'
soundex('Tymczak');  // 'T522'
```

The package also exports `soundexCode` as an alias for `soundex`.

## Why this library exists

The Soundex algorithm is a classic phonetic indexing scheme, but implementations vary in how they handle edge cases such as non-alphabetic characters, the letters H and W, and short inputs. This library provides a single, well-defined interpretation that matches the most common reference behavior (e.g., `Ashcraft` → `A261`, `Pfister` → `P236`). The trade-off is that we deliberately ignore non-alphabetic characters and return `'0000'` for inputs with no letters, rather than throwing or returning an empty string. This makes the output predictable and always four characters long.

## Awkward edge

The treatment of H and W is the most common source of confusion. In this implementation, H and W are transparent for the purpose of collapsing adjacent identical codes: they are not encoded themselves, and they do not break the adjacency of two identical codes. For example, `Ashcraft` produces `A261` because the `s` (code 2) and `c` (code 2) are treated as adjacent despite the `h` between them. Vowels, by contrast, do break adjacency. If you need a different rule, you will need to modify the source.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

