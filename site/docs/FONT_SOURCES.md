# Font sources

Public pages use the same two typefaces as the original frontend: **Cormorant Garamond** for editorial headings and **Plus Jakarta Sans** for body copy and UI text.

The WOFF2 files in `site/public/assets/fonts/` are the Latin subsets published by Google Fonts for those families:

| Local file | Google Fonts source | Face |
| --- | --- | --- |
| `cormorant-garamond-latin-normal.woff2` | `fonts.gstatic.com/s/cormorantgaramond/v21/...qXtK.woff2` | Cormorant Garamond normal, weights 400–600 |
| `cormorant-garamond-latin-italic.woff2` | `fonts.gstatic.com/s/cormorantgaramond/v21/...ImSo.woff2` | Cormorant Garamond italic, weights 400–500 |
| `plus-jakarta-sans-latin-normal.woff2` | `fonts.gstatic.com/s/plusjakartasans/v12/...20yw.woff2` | Plus Jakarta Sans normal, weights 400–700 |

Both families are distributed under the SIL Open Font License. The files are self-hosted and preloaded so first paint does not depend on a third-party stylesheet and text does not reflow after a late font swap. `font-display: optional` keeps the fallback face if a font is not ready in time.

The admin portal keeps its existing Google Fonts link, which also loads Manrope for dashboard UI.
