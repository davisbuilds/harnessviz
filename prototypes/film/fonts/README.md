# Fonts

The film serves its two typefaces itself, so the page makes no request to another site.

| File | Typeface | From |
| --- | --- | --- |
| `jetbrains-mono-latin-wght-normal.woff2` | JetBrains Mono, variable weight | `@fontsource-variable/jetbrains-mono` 5.3.0 |
| `newsreader-latin-opsz-normal.woff2` | Newsreader, variable weight and optical size | `@fontsource-variable/newsreader` 5.3.0 |
| `newsreader-latin-opsz-italic.woff2` | Newsreader italic, variable weight and optical size | `@fontsource-variable/newsreader` 5.3.0 |

The files are copied unmodified from the `files/` folder of those npm packages, and cover the packages' `latin` range. A character outside it (an arrow, a geometric shape) falls back to a system font.

Both typefaces are licensed under the SIL Open Font License 1.1: `OFL-JetBrainsMono.txt` and `OFL-Newsreader.txt` are the license files shipped in the packages.

SHA-256:

```text
18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e  jetbrains-mono-latin-wght-normal.woff2
6e4f2958c3a7c4a80acde4e5a679abe7e01bc1e30b92be3c7a8b696ef401d101  newsreader-latin-opsz-normal.woff2
5dfcd10d24af8c82927ba57f7983dd997f7b200594c09c35a1b1ed9fc4597506  newsreader-latin-opsz-italic.woff2
```
