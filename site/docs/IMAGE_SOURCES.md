# Image sources

Almost all photography and brand marks used by this frontend come from the business's existing live website at **https://as-financial.vercel.app/**. The homepage hero uses the business-supplied `Happy Family, Secure Home Growth.png` instead. No stock photography is used.

## Brand assets

| Local file | Live source | Use |
| --- | --- | --- |
| `assets/img/brand/logo-full.png` | `https://as-financial.vercel.app/assets/img/brand/logo-full.png` | Header and footer logo |
| `assets/img/brand/logo-mark.png` | `https://as-financial.vercel.app/assets/img/brand/logo-mark.png` | Spare brand mark |
| `favicon.png` | `https://as-financial.vercel.app/assets/img/brand/favicon.png` | Browser icon |
| `assets/img/brand/favicon.png` | Same file | Local copy |

## Business photographs

The live JPEGs were copied locally and resized to 800px and 1200px variants (1600px for the hero) so the site makes no external image requests. The filenames below are the local 1200px versions; the `-800.jpg` and hero `-1600.jpg` variants are derived from the same source. The hero instead uses the supplied PNG, resized to 800/1200/1600px at its original aspect ratio. Matching `.webp` derivatives are generated from those same local files and served through `<picture>` with the originals as fallbacks; no new imagery or provenance is introduced by the conversion.

| Local 1200px file | Live source |
| --- | --- |
| `hero-home-1200.jpg` | `Happy Family, Secure Home Growth.png` supplied for the homepage hero; exported at the same 16:9-style framing as 800/1200/1600px JPEG and WebP variants |
| `statement-home-1200.jpg` | `https://as-financial.vercel.app/assets/img/hero-family.jpg` |
| `about-advisor-1200.jpg` | `https://as-financial.vercel.app/assets/img/office.jpg` |
| `about-office-1200.jpg` | `https://as-financial.vercel.app/assets/img/office.jpg` |
| `assets/img/original/storefront.jpg` | `https://as-financial.vercel.app/assets/img/poster/storefront.jpg` |
| `home-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/home-loan.jpg` |
| `mortgage-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/mortgage.jpg` |
| `personal-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/personal-loan.jpg` |
| `business-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/business-loan.jpg` |
| `education-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/education-loan.jpg` |
| `plot-and-land-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/plot.jpg` |
| `car-and-two-wheeler-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/car-loan.jpg` |
| `doctor-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/office.jpg` |
| `balance-transfer-and-top-up-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/keys.jpg` |
| `instant-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/gallery/instant.jpg` |
| `gold-loans-1200.jpg` | `https://as-financial.vercel.app/assets/img/keys.jpg` |
| `insurance-1200.jpg` | `https://as-financial.vercel.app/assets/img/family.jpg` |
| `guide-documents-commonly-needed-for-a-home-loan-1200.jpg` | `https://as-financial.vercel.app/assets/img/keys.jpg` |
| `guide-ways-to-strengthen-your-loan-application-profile-1200.jpg` | `https://as-financial.vercel.app/assets/img/office.jpg` |
| `guide-when-a-balance-transfer-may-be-worth-considering-1200.jpg` | `https://as-financial.vercel.app/assets/img/mortgage.jpg` |
| `guide-how-emi-tenure-and-interest-rate-affect-total-cost-1200.jpg` | `https://as-financial.vercel.app/assets/img/business-loan.jpg` |
| `guide-part-prepayment-what-to-check-before-paying-extra-1200.jpg` | `https://as-financial.vercel.app/assets/img/keys.jpg` |
| `guide-preparing-for-a-business-loan-discussion-1200.jpg` | `https://as-financial.vercel.app/assets/img/business-loan.jpg` |
| `guide-ways-to-improve-your-credit-profile-before-applying-1200.jpg` | `https://as-financial.vercel.app/assets/img/personal-loan.jpg` |
| `guide-when-a-balance-transfer-may-make-sense-1200.jpg` | `https://as-financial.vercel.app/assets/img/mortgage.jpg` |

The home hero uses the live site's full-resolution `hero-family-home.jpg` (1600×901), copied to `assets/img/original/` and resized proportionally to `hero-home-800/1200/1600` in JPG and WebP. No cropping or new photography was introduced.

## Home loan section — exact originals

The home page loan section uses unresized copies of the business's original source photographs, copied into `assets/img/original/`. These are the same files used by the original site; only their storage location changed so the new frontend stays self-contained.

| Local file | Original source |
| --- | --- |
| `assets/img/original/home-loan.jpg` | `https://as-financial.vercel.app/assets/img/home-loan.jpg` |
| `assets/img/original/mortgage.jpg` | `https://as-financial.vercel.app/assets/img/mortgage.jpg` |
| `assets/img/original/personal-loan.jpg` | `https://as-financial.vercel.app/assets/img/personal-loan.jpg` |
| `assets/img/original/business-loan.jpg` | `https://as-financial.vercel.app/assets/img/business-loan.jpg` |
| `assets/img/original/education-loan.jpg` | `https://as-financial.vercel.app/assets/img/education-loan.jpg` |
| `assets/img/original/plot.jpg` | `https://as-financial.vercel.app/assets/img/plot.jpg` |
| `assets/img/original/car-loan.jpg` | `https://as-financial.vercel.app/assets/img/car-loan.jpg` |
| `assets/img/original/office.jpg` | `https://as-financial.vercel.app/assets/img/office.jpg` |
| `assets/img/original/keys.jpg` | `https://as-financial.vercel.app/assets/img/keys.jpg` |
| `assets/img/original/gallery/instant.jpg` | `https://as-financial.vercel.app/assets/img/gallery/instant.jpg` |
| `assets/img/original/family.jpg` | `https://as-financial.vercel.app/assets/img/family.jpg` |

Some product categories do not have a dedicated photograph on the existing site. Where that is the case, a closely related published business image is reused rather than introducing unrelated stock imagery. No watermark or text overlay was added.

The home loan cards use landscape photos shown in full (`object-fit: contain`, no cropping). The personal and instant loan cards reuse `assets/img/original/family.jpg` and `assets/img/original/office.jpg` so every card image stays landscape and uncropped.

The "Why AS Financial" section on the home page and the matching visual on the About page use the live site's actual office-front photograph (`poster/storefront.jpg`, 638×806) at its native resolution in a portrait frame; it is not upscaled.

Lender card logos are the official files published at `https://as-financial.vercel.app/assets/img/lenders/`, copied locally so the directory makes no external image requests.

The earlier Unsplash-derived WebP files are no longer referenced and were removed from the site.
