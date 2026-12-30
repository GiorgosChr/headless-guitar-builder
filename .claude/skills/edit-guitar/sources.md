# Measurements and where they came from

Looked up in December 2026. Downloads go into a temporary folder, never into the repo.

| Part | Source | In the code |
| --- | --- | --- |
| Hipshot Solo bridge | Drawing [4HS](https://docs.hipshotproducts.com/4HS_HEADLESS_GUITAR_SOLO_DIMENSIONS.pdf), [product page](https://hipshotproducts.com/products/headless-solo-guitar-bridge) | `BRIDGES`, `hipshotSolo` |
| Hipshot fixed bridge | Drawing [4H600](https://docs.hipshotproducts.com/4H600_6_STRING_GUITAR_HEADLESS_FIXED_BRIDGE.pdf) | `BRIDGES`, `hipshotFixed` |
| Hipshot tremolo | Drawing [4HV060](https://docs.hipshotproducts.com/4HV060_6_STG_GUITAR_HEADLESS_TREMOLO.pdf) | `BRIDGES`, `hipshotTremolo` |
| Hipshot Traditional headpiece | Drawings for [6](https://docs.hipshotproducts.com/4HH600SP_-_6_STRING_TRADITIONAL_GUITAR_HEADPIECE_DIMENSIONS.pdf), [7](https://docs.hipshotproducts.com/4HH700SP_-_7_STRING_TRADITIONAL_GUITAR_HEADPIECE_DIMENSIONS.pdf) and [8 strings](https://docs.hipshotproducts.com/4HH800SP_8_STRING_TRADITIONAL_GUITAR_HEADPIECE.pdf), [product page](https://hipshotproducts.com/products/guitar-headpieces) | `headpiece` in hardware.js |
| Hipshot LowPro headpiece | Drawings for [6](https://docs.hipshotproducts.com/4HH600LP_6_STRING_LOW_PRO_GUITAR_HEADPIECE.pdf), [7](https://docs.hipshotproducts.com/4HH700LP_7_STRING_LOWPRO_GUITAR_HEADPIECE.pdf) and [8 strings](https://docs.hipshotproducts.com/4HH800LP_8_STRING_LOWPRO_GUITAR_HEADPIECE.pdf). That it sits at the very end of the neck: photo of a [converted Epiphone](https://www.premierguitar.com/pro-advice/reader-guitar-of-the-month/epiphone-kat) | `headpiece`, and `short` in head.js and neck.js |
| Boden and Sälen: tail edge, forearm, belly, heel, rear cover, bolts, strap pins | Strandberg product photos such as the [Boden Essential](https://strandbergguitars.com/en-US/product/boden-essential-6-transformative-teal), and back views in the Reverb listings [92561783](https://reverb.com/item/92561783-strandberg-boden-original-n2-8-8-string-headless-black-denim-burst-satin), [104955744](https://reverb.com/item/104955744-strandberg-guitars-boden-original-7-2019-red) and [92410301](https://reverb.com/item/92410301-strandberg-boden-original-n2-7-black-denim-burst-satin-c2506371) | `NOTCH`, shapes.js, surface.js, layout.js |
| Strandberg head | Mean of seven necks in Strandberg's product photos | head.js |
| Neck profiles | The slope that all the asymmetric ones share: figures 8 to 14 of the EndurNeck patent, [US 9,029,670](https://patents.google.com/patent/US9029670B2/en). Other makers shift other shapes along the neck in the same way: [Shark Guitars](https://sharkguitars.com/blog/guitar-v20-features/the-shark-neck-system). Apart from the slope the cuts are typical shapes, not measured | `profile` in neck.js |
| Truss rod access | Strandberg's [support page](https://support.strandbergguitars.com/article/78-how-to-adjust-truss-rod) and [guide](https://strandbergguitars.com/magazine/how-to-adjust-the-truss-rod-of-your-strandberg-guitar), StewMac's [spoke wheel](https://www.stewmac.com/shop-by-brand/stewmac/spoke-wheel-truss-rod-nut) | `ROD` in neck.js, hardware.js |
| Mini Kyber style head | Kiesel's [Kyber](https://www.kieselguitars.com/series/guitar/kyber-headless) and [gallery](https://www.kieselguitars.com/gallery/173355) | head.js |
| Jack plate on the back | Kiesel Kybers in the Reverb listings [103954350](https://reverb.com/item/103954350-kiesel-kyber-headless-6) and [104934931](https://reverb.com/item/104934931-kiesel-kyber-headless-multiscale-7), Kiesel's [back plates](https://www.kieselguitars.com/parts/backplates/control-cavity-cover) | `JACK` in electronics.js, `backJack` in layout.js |
| Blade switch and its cap | [Cap 1](https://www.guitarselectric.co.uk/product/5_way_switch_crl_tip_5mm_wide_slot), [cap 2](https://guitarrepairparts.com/products/wd-music-sskw-plastic-5-way-blade-toggle-pickup-selector-switch-tip-white), [switch](https://fender.com/en-US/parts/controls-switches/5-position-stratocaster-pickup-selector-switch/0991367000.html) | electronics.js |
| Pickup covers, coils, screws, rings | Bare Knuckle: [humbucker builder](https://www.bareknucklepickups.co.uk/pickup-builder/humbucker/juggernaut), [single-coil builder](https://www.bareknucklepickups.co.uk/pickup-builder/strat/the-mothers-milk-single-coil), [covers](https://www.bareknucklepickups.co.uk/shop/pickup-covers), [pole screws](https://www.bareknucklepickups.co.uk/shop/humbucker-pole-screws), [rings](https://www.bareknucklepickups.co.uk/shop/pickup-rings). Seymour Duncan: [shop floor custom](https://www.seymourduncan.com/blog/latest-updates/seymour-duncan-shop-floor-custom-options), [custom shop](https://customshop.seymourduncan.com/guitar-custom-shop-options/) | `COVERS`, `BOBBINS`, `SINGLES` in data.js |
| Quilted maple | [The Wood Database](https://www.wood-database.com/quilted-maple/), good for other woods too | `wQuilt` in woods.js |
| Relic | What each level means: [Fender Custom Shop levels](https://www.peachguitars.com/our-blog/gear-guide/fender-custom-shop-relic-guide-every-2025-finish-option-explained.htm), [Andertons](https://blog.andertons.co.uk/learn/relic-guitars). Photos: Reverb listings [94501041](https://reverb.com/item/94501041), [92976409](https://reverb.com/item/92976409) and [89707956](https://reverb.com/item/89707956) (heavy), [77359756](https://reverb.com/item/77359756) and [93115723](https://reverb.com/item/93115723) (medium), [73457805](https://reverb.com/item/73457805) (light), [102130106](https://reverb.com/item/102130106) (lacquer cracks), [51640438](https://reverb.com/item/51640438) and [104618930](https://reverb.com/item/104618930) (maple fretboard and neck) | relic.js |
| Cracked finish | Jackson's crackle paint: [zZounds](https://www.zzounds.com/item--JAC2916343521), Reverb listings [100878663](https://reverb.com/item/100878663), [104026375](https://reverb.com/item/104026375) and [56703342](https://reverb.com/item/56703342) | `crackle` in finish.js |
| Ash | [White ash](https://www.wood-database.com/white-ash/) and [black ash](https://www.wood-database.com/black-ash/) | `W('Ash')`, `W('Swamp Ash')` |
| The options themselves | Kiesel's custom builder, and the [virtual guitar builder](https://virtual-guitar-builder.co.uk/v1/) the owner gave as a reference | `SECTIONS` |

Strandberg's EGS bridges and string locks and Kiesel's string lock were taken out in December 2026, because the owner wants only Hipshot hardware for now. Their code is still in `js/hardware.js` at commit `4e6defb`.

## Measuring from a photo

Take a straight front or back view. Cut out the silhouette of the body, fit it onto `bodyOutline('boden', 6, …)` by moving, turning and scaling only, and read positions off in mm. If it only fits with different scales across and along, the photo was taken at an angle: leave it out. Use several photos and take the mean.

The wider bodies haven't been measured yet. 92410301 and 104955744 are 7-string Bodens and 92561783 is an 8-string, so they are the place to start.

## Getting the files

- **Hipshot drawings** only load over `https` with a browser's name: `curl -sL -A "Mozilla/5.0" <link> -o drawing.pdf`.
- **Reverb** gives a listing as JSON, with links to its photos under `photos[]._links.full.href`: `curl -s -H "Accept-Version: 3.0" https://api.reverb.com/api/listings/<number>`. The photos often include the back. Listings disappear some time after the sale.
- **Strandberg**: the source of a product page lists all its pictures (host `strandbergs.cdn-norce.tech`, `?w=1600` sets the size).
- **Kiesel**: gallery pages link to their pictures on Cloudinary.
- Some shops refuse scripts with 403 or 429. Try those pages in a browser.
