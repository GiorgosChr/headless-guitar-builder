// Every option on the site. Lists are "Name #hex #hex; Name ..." strings; ids are slugs of the names.
export const slug = s => s.toLowerCase().replace(/["”]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');
const L = (str, extra = {}) => str.split(';').map(s => s.trim()).filter(Boolean).map(s => {
  const c = s.match(/#[0-9a-f]{6}/gi) || [];
  const name = s.replace(/\s*#[0-9a-f]{6}/gi, '').trim();
  return { id: slug(name), name, c, ...extra };
});

// ---- woods: light colour, dark (growth ring) colour, then parameters read by params() in woods.js ----
export const WOODS = {};
const W = (name, a, b, p = {}) => { const id = slug(name); WOODS[id] = { id, name, a, b, ...p }; return id; };
const woodOpts = names => names.map(n => { const w = WOODS[slug(n)]; if (!w) throw Error('unknown wood ' + n); return { id: w.id, name: w.name, wood: w.id }; });
const FLAME = f => ({ flame: [f, 1.25] }), MAPLE = { ring: [4, .12, 2, .8], line: [.55, .3], fleck: .16, fibre: .035 }, BURL = (amount, scale) => ({ ring: [6, 0, 2, .5], fibre: 0, fig: ['burl', amount, scale] });
W('Alder', '#cba27c', '#a9784f', { ring: [5, .2, 2, .8], line: [.5, .3], fleck: .2, fibre: .05 });
W('Basswood', '#dcc8a5', '#c0a47b', { ring: [5, .12, 2, .8], line: [.35, .5], jitter: .2, fleck: .08, fibre: .035 });
W('Swamp Ash', '#e2c8a2', '#b58c5e', { ring: [5.4, .74, -2.1, .9], jitter: .34, pore: [.8, 5, .3, 1, .6], p: '#8f6a43' });
W('Roasted Alder', '#9b6d49', '#704629', { ring: [5, .2, 2, .8], line: [.5, .3], fleck: .2, fibre: .05 });
W('Roasted Swamp Ash', '#ae8157', '#75502f', { ring: [5.4, .74, -2.1, .9], jitter: .34, pore: [.8, 5, .3, 1, .6], p: '#4a2c17' });
W('Mahogany', '#a5714f', '#85533a', { ring: [7, .35, 2, .8], pore: [.55, 3.5, .22, 0, .65], p: '#57301f', ribbon: .35 });
W('African Mahogany (Khaya)', '#b07c58', '#93583a', { ring: [9, .25, 2, .8], pore: [.45, 5, .2, 0], p: '#64351f', ribbon: .8, fibre: .08, cut: 'quarter' });
W('Walnut', '#7d6552', '#4a382d', { ring: [4.5, .8, 2, .8], jitter: .15, pore: [.75, 4, .24, .3, .7], p: '#30221b', c: '#4b3a30', streak: [.55, 8], fibre: .1 });
W('Claro Walnut', '#87664c', '#463024', { ring: [6, .6, 2, .9], pore: [.6, 4, .22, .2], p: '#33211a', c: '#3a2a23', streak: [.75, 13], fibre: .1, ...FLAME(.55) });
W('Black Limba', '#c2a272', '#a4804f', { ring: [6, .3, 2, .8], pore: [.45, 6, .2, 0], p: '#6b4c2c', c: '#4c4033', streak: [.85, 8], fibre: .09 });
W('White Limba', '#d0b184', '#b5925f', { ring: [6, .3, 2, .8], pore: [.45, 6, .2, 0], p: '#8a673e', fibre: .08 });
W('Koa', '#a9774c', '#76482a', { ring: [6, .55, 2, .8], pore: [.45, 4, .2, 0], p: '#4f2c16', c: '#5f3a22', streak: [.55, 11], ribbon: .4, fibre: .09 });
W('Flamed Koa', '#ae7b4e', '#76482a', { ring: [6, .5, 2, .8], pore: [.4, 4, .2, 0], p: '#4f2c16', c: '#5f3a22', streak: [.5, 11], fibre: .08, ...FLAME(1.2) });
W('Maple', '#e5ccab', '#c9a67c', { ...MAPLE });
W('Flamed Maple', '#e4c9a6', '#c8a476', { ...MAPLE, ...FLAME(1.3) });
W('Quilted Maple', '#e4c8a5', '#c8a072', { ...MAPLE, fig: ['quilt', 1.15, 1.35] });
W('Birdseye Maple', '#e3c7a2', '#b98c5c', { ...MAPLE, cut: [-14, 92, .02, 5], fig: ['birdseye', 1, 1], ...FLAME(.15) });
W('Burled Maple', '#d9b48c', '#a06f48', { ...BURL(.9, 1), p: '#5a3620' });
W('Spalted Maple', '#e2caa4', '#c4a47a', { ...MAPLE, c: '#a98a68', p: '#1d1713', fig: ['spalt', 1, 1] });
W('Spalted Tamarind', '#e4d2b4', '#c9b08a', { ...MAPLE, c: '#8f7a62', p: '#15100d', fig: ['spalt', 1, 1] });
W('Flamed Spalted Maple', '#e2c9a2', '#c4a47a', { ...MAPLE, c: '#a98a68', p: '#1d1713', fig: ['spalt', 1, 1], ...FLAME(.8) });
W('Roasted Maple', '#b58558', '#8a5a35', { ...MAPLE });
W('Roasted Flamed Maple', '#b58356', '#875531', { ...MAPLE, ...FLAME(1.2) });
W('Roasted Birdseye Maple', '#b48255', '#7a4a2a', { ...MAPLE, cut: [-14, 92, .02, 5], fig: ['birdseye', 1, 1], ...FLAME(.15) });
W('Poplar Burl', '#cda870', '#7a5227', { ...BURL(1, 1), p: '#33200f' });
W('Buckeye Burl', '#d8bd92', '#8a6a4a', { ...BURL(1, 1), c: '#656a70', p: '#2c221c', fig: ['buckeye', 1, 1] });
W('Flamed Redwood', '#a4684a', '#74402b', { ring: [2.6, .5, 3, .5], cut: 'quarter', fibre: .05, ...FLAME(1) });
W('Redwood Burl', '#95593f', '#572a1c', { ...BURL(1, .8), p: '#2c130c' });
W('Amboyna Burl', '#b26e47', '#74371f', { ...BURL(1.1, .65), p: '#3a180c' });
W('Black Ash Burl', '#c2a078', '#7a5a39', { ...BURL(1.1, 1.15), p: '#3a2817' });
W('Birch', '#e2caa8', '#c7a67c', { ...MAPLE, ...FLAME(.3) });
W('Engelmann Spruce', '#e8d5b0', '#cba874', { ring: [1.5, .7, 3, .35], cut: 'quarter', jitter: .05, fibre: .04 });
W('Red Cedar', '#ae7a56', '#7c4830', { ring: [1.3, .7, 3, .4], cut: 'quarter', jitter: .05, fibre: .05 });
W('Purpleheart', '#76465f', '#572c46', { ring: [6, .4, 2, .8], pore: [.4, 3.5, .18, 0], p: '#3b1a33', ribbon: .25, fibre: .08 });
W('Zebrawood', '#c9a878', '#4d3322', { ring: [4.8, .3, 2, .9], line: [.95, 1.15], cut: 'quarter', jitter: .1, pore: [.4, 5, .2, 0], p: '#5b3c22', fibre: .08 });
W('Royal Ebony', '#6a5040', '#1f1916', { ring: [7, .8, 1, .8], cut: 'rift', pore: [.2, 3, .12, 0], p: '#120d0b', c: '#1c1715', streak: [.95, 9], fibre: .08 });
W('Ebony', '#332c29', '#1a1614', { ring: [8, .4, 2, .8], pore: [.25, 3, .12, 0], p: '#0c0a09', c: '#45372e', streak: [.35, 12], fibre: .08 });
W('Ebony (Less Colour Variation)', '#241f1e', '#171413', { ring: [8, .3, 2, .8], pore: [.25, 3, .12, 0], p: '#0b0909', fibre: .06 });
W('Palemoon Ebony', '#cdae7d', '#b3915f', { ring: [8, .2, 2, .8], pore: [.2, 3, .12, 0], p: '#5a4632', c: '#1d1816', streak: [.95, 8], fibre: .06 });
W('Macassar Ebony', '#77543d', '#201815', { ring: [5, .95, .8, .5], cut: 'quarter', pore: [.2, 3, .12, 0], p: '#140e0c' });
W('Rosewood', '#6b4a3a', '#3b261e', { ring: [6, .55, 1.5, .8], cut: 'rift', pore: [.6, 3.5, .2, 0, .75], p: '#20130e', c: '#2e1e20', streak: [.5, 8], web: .35, fibre: .1 });
W('Brazilian Rosewood', '#80523a', '#4a2a1c', { ring: [6, .5, 3, .9], pore: [.45, 3.5, .2, 0], p: '#1c0f0a', c: '#22130d', streak: [.35, 9], web: .85, fibre: .09 });
W('Cocobolo', '#8f5537', '#5a2a18', { ring: [6, .5, 3, .9], pore: [.35, 3.5, .18, 0], p: '#241009', c: '#2a120b', streak: [.3, 9], web: .85, fibre: .08 });
W('Bocote', '#a68353', '#4a3423', { ring: [5, .8, 4, .6], pore: [.35, 3.5, .18, 0], p: '#2a1b12', c: '#271a12', web: .7, fibre: .08 });
W('Ziricote', '#6e5a4a', '#372a22', { ring: [6, .55, 3, .9], cut: [-14, 60, .04, 6], pore: [.35, 3.5, .18, 0], p: '#16100d', c: '#15100d', streak: [.45, 12], web: 1, fibre: .08 });
W('Snakewood', '#8a472c', '#5a2817', { fig: ['snake', 1, 1], ring: [6, .3, 2, .8], p: '#24100b', fibre: .05 });
W('Bubinga', '#98604a', '#6b382c', { ring: [7, .5, 3, .8], pore: [.4, 3.5, .18, 0], p: '#4a1f18', ribbon: .4 });
W('Padouk', '#a04c32', '#702c1b', { ring: [8, .45, 2, .8], pore: [.55, 6, .26, 0], p: '#4c170b', c: '#6d2a1b', streak: [.4, 12], fibre: .09 });
W('Pau Ferro', '#87603f', '#52361f', { ring: [6, .5, 2, .8], pore: [.35, 3, .15, 0], p: '#372316', c: '#432b1d', streak: [.5, 9], web: .3, fibre: .08 });
W('Wenge', '#5b4433', '#231813', { ring: [1.7, .95, 1, .3], cut: 'rift', jitter: .1, pore: [.4, 6, .2, 0], p: '#8f7355' });
W('Lacewood', '#b58662', '#94603f', { fig: ['lace', 1, .8], fibre: .06 });
W('Bloodwood', '#8e3d34', '#661f1c', { ring: [7, .4, 2, .8], pore: [.25, 3, .15, 0], p: '#4a1210', ribbon: .35, fibre: .06 });
W('Goncalo Alves', '#ad7446', '#75452a', { ring: [7, .4, 2, .8], pore: [.25, 3, .15, 0], p: '#4e2b16', c: '#40241a', streak: [.85, 8] });
W('Canary', '#cda05c', '#ae7a3c', { ring: [7, .4, 2, .8], pore: [.25, 3, .15, 0], p: '#8a5626', c: '#9a5233', streak: [.7, 9], fibre: .06 });
W('Katalox', '#5a3d36', '#2a1b19', { ring: [6, .6, 2, .8], pore: [.25, 3, .15, 0], p: '#1a100f', c: '#3a2430', streak: [.4, 12] });
W('African Blackwood', '#352a26', '#191312', { ring: [6, .5, 2, .8], pore: [.25, 3, .12, 0], p: '#0e0a09', c: '#1a1413', streak: [.5, 9], fibre: .06 });
W('Olivewood', '#c09c6a', '#785735', { ring: [5, .5, 3, .9], cut: [-14, 60, .04, 6], c: '#57402c', streak: [.6, 8], web: .6, fibre: .06 });
W('Leopardwood', '#a97b58', '#593a28', { fig: ['lace', 1, .55], fibre: .05 });
W('Bog Oak', '#54483d', '#2a231e', { ring: [4, .8, -1.5, .5], pore: [.7, 5, .26, 1], p: '#17120f', fibre: .08 });
W('Tulipwood', '#cd9a77', '#9c4a40', { ring: [5, .95, 1.5, .7], cut: 'rift', pore: [.2, 3, .15, 0], p: '#7d3230', fibre: .06 });
W('Richlite Diamond Black', '#1c1c1e', '#161617', { ring: [3, .1, 2, .5], fibre: .015, tone: .02 });
W('Richlite Maple Valley', '#d9b077', '#c79b62', { ring: [3, .15, 2, .5], fibre: .02, tone: .02 });

// Photographed woods: the photos are listed in wood-photos.js
W('Maple / Pinstriped Walnut Stripe', '#e3cfae', '#c9ae82');

export const BODY_WOODS = woodOpts(['Alder', 'Basswood', 'Swamp Ash', 'Mahogany', 'African Mahogany (Khaya)', 'Walnut', 'Black Limba', 'White Limba', 'Koa', 'Flamed Koa', 'Roasted Alder', 'Roasted Swamp Ash', 'Maple', 'Purpleheart', 'Padouk', 'Zebrawood', 'Bubinga', 'Lacewood', 'Rosewood', 'Pau Ferro', 'Wenge', 'Bog Oak']);
export const TOP_WOODS = woodOpts(['Flamed Maple', 'Quilted Maple', 'Burled Maple', 'Birdseye Maple', 'Spalted Maple', 'Flamed Spalted Maple', 'Maple', 'Poplar Burl', 'Buckeye Burl', 'Redwood Burl', 'Amboyna Burl', 'Black Ash Burl', 'Flamed Redwood', 'Flamed Koa', 'Koa', 'Claro Walnut', 'Walnut', 'Royal Ebony', 'Macassar Ebony', 'Palemoon Ebony', 'Zebrawood', 'Ziricote', 'Cocobolo', 'Bocote', 'Purpleheart', 'Lacewood', 'Swamp Ash', 'Alder', 'Birch', 'Black Limba', 'Mahogany', 'Engelmann Spruce', 'Red Cedar', 'Olivewood']);
export const BOARD_WOODS = woodOpts(['Ebony', 'Ebony (Less Colour Variation)', 'Royal Ebony', 'Macassar Ebony', 'Palemoon Ebony', 'Rosewood', 'Maple', 'Birdseye Maple', 'Flamed Maple', 'Roasted Maple', 'Roasted Birdseye Maple', 'Roasted Flamed Maple', 'Richlite Diamond Black', 'Richlite Maple Valley', 'Ziricote', 'Zebrawood', 'Brazilian Rosewood', 'Cocobolo', 'Bocote', 'Snakewood', 'African Blackwood', 'Katalox', 'Pau Ferro', 'Wenge', 'Padouk', 'Bloodwood', 'Purpleheart', 'Bubinga', 'Goncalo Alves', 'Canary', 'Olivewood', 'Leopardwood', 'Tulipwood', 'Bog Oak', 'Flamed Koa']);
export const OVERLAY_WOODS = woodOpts(['Flamed Maple', 'Quilted Maple', 'Burled Maple', 'Birdseye Maple', 'Spalted Maple', 'Maple', 'Poplar Burl', 'Buckeye Burl', 'Flamed Koa', 'Koa', 'Claro Walnut', 'Walnut', 'Ebony', 'Ebony (Less Colour Variation)', 'Royal Ebony', 'Rosewood', 'Ziricote', 'Zebrawood', 'Swamp Ash', 'Black Limba', 'Mahogany', 'Flamed Redwood', 'Red Cedar', 'Engelmann Spruce', 'Bloodwood']);

// Neck: main wood, stripe woods from the centre out as [halfStart, halfEnd] fractions of the half width
const N = (name, main, ...stripes) => ({ id: slug(name), name, wood: slug(main), stripes: stripes.map(([w, a, b]) => [slug(w), a, b]) });
const three = (a, b) => N(`3-Piece ${a} / ${b} Stripe`, a, [b, 0, .16]), five = (a, b) => N(`5-Piece ${a} / 2 ${b} Stripes`, a, [b, .24, .42]);
export const NECKS = [N('3-Piece Maple / Pinstriped Walnut Stripe', 'Maple / Pinstriped Walnut Stripe'), ...['Maple', 'Flamed Maple', 'Birdseye Maple', 'Roasted Maple', 'Roasted Flamed Maple', 'Roasted Birdseye Maple', 'Mahogany', 'Walnut', 'Black Limba', 'Wenge', 'Koa', 'Padouk', 'Bubinga', 'Rosewood'].map(n => N(n, n)),
  three('Maple', 'Walnut'), three('Maple', 'Purpleheart'), three('Flamed Maple', 'Flamed Koa'), three('Walnut', 'Purpleheart'), three('Walnut', 'Maple'), three('Walnut', 'Bloodwood'), three('Walnut', 'Roasted Maple'),
  five('Maple', 'Walnut'), five('Maple', 'Purpleheart'), five('Maple', 'Black Limba'), five('Maple', 'White Limba'), five('Maple', 'Mahogany'), five('Walnut', 'Maple'), five('Walnut', 'Purpleheart'), five('Walnut', 'Mahogany'), five('Walnut', 'Black Limba'), five('Mahogany', 'Maple'), five('Mahogany', 'Walnut'), five('Black Limba', 'Maple'), five('Black Limba', 'Purpleheart'), five('Wenge', 'Bubinga'), five('Roasted Maple', 'Wenge'),
  N('7-Piece Maple / Walnut / Mahogany', 'Maple', ['Walnut', .14, .26], ['Mahogany', .48, .62]), N('7-Piece Walnut / Purpleheart / Maple', 'Walnut', ['Purpleheart', .14, .26], ['Maple', .48, .62]), N('3-Piece All-Maple', 'Maple', ['Birch', 0, .2])];

// ---- finishes ----
export const TRANS = L(`Translucent Aqua #0a9cb2; Translucent Carstairs Blue #2566a8; Translucent Crimson Red #960812; Translucent Emerald Green #06773f; Translucent Moss Green #77701a; Translucent Orange #e65a08; Translucent Pearl Blue #5f96c4; Translucent Sapphire Blue #0845a0; Translucent Teal #05686f; Translucent Vintage Yellow #e3b04a; Translucent White #d9d9d4; Translucent Pink #d83c7c; Translucent Purple #4a1f86; Black Cherry #4a0a18; Black Stain #232326; Deep Antique Brown #5e3416; Umber Stain #735031; Tiger's Eye Stain #a05a12; Deep Wine #560c2a; Lava Stain #c22e0e; Malibu Stain #0f4b91; Solana Stain #e04a1c; Imperial Stain #5c2560; Aurora Blue Stain #4f7686; Daisy Yellow Stain #e8bd1e; Forest Green Stain #1c5430; Fuchsia Stain #bf1d7d; Midnight Blue Stain #13224f; Purple Drink Stain #6a2a9c; Raspberry Jam Stain #941542; Scarlet Red Stain #bb1614; Whiskey Brown Stain #8a4c1b; White Wash #dcd8cc`).concat(
  L(`Deep Blue #0a3390; Deep Clear #e3c48c; Deep Green #0a5c2a; Deep Moss Green #5a5c14; Deep Red #900c12; Deep Teal #04565e; Saber Blue #0a5cb4; Saber Green #5f8a16`, { deep: 1 }));
// centre, middle, edge
export const BURSTS = L(`Aqua Burst #0c8f96 #0a62a0 #0b2f84; Autumn Burst #dc8a2c #b05a10 #46170a; Cherry Sunburst #e2a23a #b83a1a #5e0a10; Classic Sunburst #e6b04a #a8401a #120706; Dragon Burst #dc8a1e #b01a10 #230507; Honey Burst #e09a34 #b05c12 #552210; Lagoon Burst #3fb4a8 #0a7a8c #0a3558; Lizard Burst #b4c23a #3d8a26 #0c3216; Night Burst #0d7d92 #0b3f8a #060f38; Orange Burst #f0a030 #de5a0e #842404; Sunset Burst #ecc890 #d8661e #6a1a10; Tobacco Sunburst #d99a3a #87480f #170b06; Vintage Burst #dfb064 #a5672c #40220e; Monster Burst #40206e #14408e #0a7cb0; Reverse Monster Burst #0a7c9c #123a78 #2a184e; Sunset Coral Burst #f0983a #e8502e #b0183a; Violet Ember Burst #e0803a #9c2866 #280f48`);
export const SOLIDS = L(`Jet Black #0e0e10; Classic White #e0dac3; White/White #eceeef; Voorhees White #dcd8c8; Vintage Cream #e6d5a8; Primer Gray #a3b1b7; Acid Green #c4d816; Kiesel Racing Green #3fcb0c; British Racing Green #06291f; Olive Drab Green #47472f; Seafoam Green #9fd2ba; Surf Green #add4bc; Tropic #0ac8bd; Sky Blue #0c8bdc; Light Blue #9fcce6; Grabber Blue #0a6ad0; Royal Blue #1a3ab0; Purple #4b1f8c; Purple Lavender #9c84ca; Light Pink #efbccb; Pink #c96fb0; Hot Pink #fa2a76; Blood Red #7a0508; Ferrari Red #b20a14; Kiesel Racing Orange #f4560c; Hi Viz Yellow #e4e52c; McLaren Yellow #efbd10; Zaza Yellow #f2cc1c; Gambale Pearl Yellow #ecd06a; Black Pearl #1a1d24; Slate Blue #4b5e72; Sage #8a9a80; Oxblood #480e13`);
export const METALS = L(`80s Pink Purple Pearl #c23ca0; Black Magic Metallic #22232b; Blue Mist Metallic #7fa3bf; Copper Penny Metallic #a5512f; Grape Jelly Metallic #360d56; Gunmetal Gray Metallic #63676b; Lavender Metallic #a18fc4; Magma Orange Metallic #cc4416; Metallic Lambo Blue #0a7fc4; Metallic Lambo Orange #cc4416; Metallic Pearl Peach #f2624c; Radiation Green Metallic #68c42e; Red Metallic #a40612; Diamond Pearl White #ebebe8; Pearl Blue #0b557e; Gold Top #c29a45; Silver #b9bdc2; Emerald Metallic #0d6044`);
export const SPARKLES = L(`Aqua Sparkle #0a96b8; Crimson Red Sparkle #a80d1e; Emerald Green Sparkle #0b7c44; Orange Sparkle #dc6212; Pink Sparkle #e05094; Purple Sparkle #5f269c; Sapphire Blue Sparkle #0c58b0; Silver Sparkle #aeb3b8; Teal Sparkle #097178; Wine Sparkle #5e0e2c; Gold Sparkle #bb8e2e; Black Sparkle #1b1b20`).concat(
  L(`Rainbow Sparkle - Black #131318; Rainbow Sparkle - Blue Mist #7fa3bf; Rainbow Sparkle - Lambo Blue #0a7fc4; Rainbow Sparkle - Pearl Blue #1f6a9c; Rainbow Sparkle - Pearl Pink #e49cba; Rainbow Sparkle - Silver #aeb3b8; Rainbow Sparkle - White #e6e6e6`, { rainbow: 1 }), L('Rainbow Sparkle - Color Shift #2c5fd0 #8a2cc0', { rainbow: 1 }));
export const SPECIALS = [
  ...L('Black Fade #c8b190 #0b0b0c; Clear To Blue Fade #d8bf94 #0a4f86', { mode: 'fade', clear: 1 }), ...L('Pink To Purple Fade #dc2a60 #35105c; Teal To Blue Fade #0a9a98 #0e3a8c; Yellow To Red Fade #e8ac14 #b0141c; Aqua To Purple Fade #0fa9bd #45208a', { mode: 'fade' }),
  ...L('Blue To Purple Color Shift #1c55b8 #a03ad8; Green To Purple Color Shift #148a50 #8a34d0; Teal To Copper Color Shift #0c827e #d87a3c', { mode: 'shift' }),
  ...L('Black Crackle #101012 #d2d2cf; White Crackle #e8e8e4 #1a1a1c; Multi-Color Crackle Fade #101012 #bd2198 #0f7cbe #80be30; Unicorn Crackle #efecf1 #ea84c4 #66b9e2', { mode: 'crackle' }),
  ...L('Acid Green / Black Swirl #b9d61c #0e0e10; Hot Pink / Black Swirl #fa2a76 #0e0e10; Hot Pink / Purple / Black Swirl #fa2a76 #4b1f8c #0e0e10; Racing Green / Black Swirl #3fcb0c #0e0e10; Pink / Racing Green / Black Swirl #e07ab4 #3fcb0c #0e0e10; Purple / Sky Blue / Silver Swirl #4b1f8c #4aa8dc #b9bdc2; Red / Black Swirl #b20a14 #0e0e10; Royal Blue / White / Baby Blue Swirl #1a3ab0 #e6e4dc #9fcce6; Tropic / Purple / Silver Swirl #0ac8bd #4b1f8c #b9bdc2; Lava Swirl #f4560c #7a0508 #0e0e10', { mode: 'swirl' }),
  ...L('Black Denim #232125; Blue Denim #1f4270; Aqua Denim #1f5f68; Green Denim #26573a; Pink Denim #93356a; Red Denim #82161f', { mode: 'denim' }),
  ...L('Onyx - Aqua #14b8c6; Onyx - Blue #1c5ce6; Onyx - Racing Green #3fcb0c; Onyx - Pink #f04a96; Onyx - Purple #8038d0; Onyx - Red #cc1620; Onyx - White #e6e6e4; Onyx - Yellow #f0c41c; Onyx - Aqua To Blue Fade #14b8c6 #1c3ce0; Onyx - Pink To Purple Fade #f04a96 #702cc8', { mode: 'onyx' }),
  ...L('Diamond Acrylic Clear #cfd8da; Diamond Acrylic Aqua #35bcc6; Diamond Acrylic Blue #2460d8; Diamond Acrylic Green #28ac56; Diamond Acrylic Purple #7c40ca; Diamond Acrylic Red #cc2630', { mode: 'acrylic' }),
  ...L('Camo Hydro Dip #5c5f3c #363a26 #97895f #1b1c17', { mode: 'camo' }), ...L('Red Digital Camo Hydro Dip #c01226 #2a272a #4a474b #8c1a26', { mode: 'camo', digital: 1 }),
  ...L('Dark Matter #161c20 #050607; Blood Finish #e6e1d8 #7c0a0e; Eruption #aa0610 #0c0c0e #e8e6e0', { mode: 'splat' }), ...L('Viola Pasifae #5a0c80', { mode: 'metal' }), ...L('Carbon Fiber #17181a #5a5e64', { mode: 'carbon' }),
];
export const FLAKES = L('Aqua #14aebf; Black Rainbow #3a3a48; Cosmic #5a3cc0; Gold #d0a034; Green #28a04a; Monster #96cc30; Ocean #1868b4; Pink #e85a9e; Purple #8040c4; Red #c41e2e; Silver #b8bcc2');

export const INLAY_MATS = L('Mother of Pearl #e9ebe6; Abalone #4fa59b; White Acrylic #fafafa; Black Acrylic #101012; Green Acrylic #35c040; Red Acrylic #d81c24; Pink Acrylic #ff5aa5; Blue Acrylic #2468e8; Gold Metal Flake Acrylic #d3a237; Mirror Gold #edc65c; Luminlay Green #b8f5b0; Luminlay Blue #9fd8ff; Black / Pink / Green Staggered #101012 #ff5aa5 #35c040; Blue & White Staggered #2468e8 #fafafa; Clay #c9a577');
export const PICKUP_COLORS = [
  ...L('Black Coils #141416 #141416; White Coils #eeece4 #eeece4; Cream Coils #e9d9ae #e9d9ae; Cream/Black Coils #e9d9ae #141416; White/Black Coils #eeece4 #141416; Racing Green Coils #46d21a #46d21a; Racing Green/Black Coils #46d21a #141416; Purple Coils #6a2bc0 #6a2bc0', { pk: 'coil' }),
  ...L('Brushed Black Cover #2a2a2d; Brushed Chrome Cover #b9bcc0; Brushed Gold Cover #c79f4d; Aged Nickel Cover #a39c8d', { pk: 'cover' }),
  ...SOLIDS.filter(o => !/black|white|cream/i.test(o.name)).slice(0, 23).map(o => ({ ...o, id: 'painted-' + o.id, name: o.name + ' (Painted)', pk: 'paint' })),
  ...L('Gunmetal (Painted) #565b63; Blue Mist Metallic (Painted) #7fa9c9; Gold (Painted) #c79a3c; Color Shift (Painted) #6d3cc0; Green To Purple Color Shift (Painted) #2f8a70', { pk: 'paint' }),
  ...['Maple', 'Flamed Maple', 'Birdseye Maple', 'Roasted Maple', 'Roasted Flamed Maple', 'Roasted Birdseye Maple', 'Ebony', 'Royal Ebony', 'Rosewood', 'Purpleheart', 'Bloodwood', 'Zebrawood'].map(n => ({ id: 'wood-' + slug(n), name: 'Wooden Bobbins - ' + n, pk: 'wood', wood: slug(n), c: [] })),
];
export const HW = L('Black #1d1d20; Chrome #c9ccd1; Gold #d1a344; Nickel #b8b0a0; White #eceae4');
export const TINTS = L('None; Black #15151a; Baked #6b3a18; Aqua #14a0ac; Blue #1c4fc0; Green #1c8a40; Pink #e84a94; Purple #6a2bab; Red #b01820');

// ---- bridges ----
const BR = (name, p) => ({ id: slug(name), name, ...p });
export const BRIDGES = [
  BR('Hipshot Solo Headless (individual bridges)', { hl: 1, solo: 1, tail: 1 }),
  BR('Hipshot Headless Fixed (one-piece)', { hl: 1, plate: 1, tail: 1 }), BR('Hipshot Headless Tremolo', { hl: 1, plate: 1, tail: 1, arm: 1 }),
  BR('EGS Rev7 style (individual)', { hl: 1, solo: 1, tail: 1, egs: 1 }), BR('EGS Arc style (individual)', { hl: 1, solo: 1, tail: 1, egs: 2 }), BR('EGS Arc Tilt style Tremolo', { hl: 1, plate: 1, tail: 1, arm: 1, egs: 2 }),
  BR('Vega VT1 Ultra Trem (headless)', { hl: 1, plate: 1, tail: 1, arm: 1 }),
  BR('Hipshot Fixed Bridge', { hd: 1, plate: 1 }), BR('Hipshot Solo Single-String (headed)', { hd: 1, solo: 1 }), BR('Hipshot/Kiesel Tremolo', { hd: 1, plate: 1, arm: 1 }), BR('Gotoh 510 Tremolo', { hd: 1, plate: 1, arm: 1 }),
  BR('Original Floyd Rose Tremolo', { hd: 1, plate: 1, arm: 1, floyd: 1 }), BR('Evertune', { hd: 1, plate: 1, ever: 1 }), BR('Tune-O-Matic + String-Thru', { hd: 1, tom: 1 }), BR('Tune-O-Matic + Stop Tailpiece', { hd: 1, tom: 2 }),
];

// ---- groups. ui: chips | swatch | wood | select | range | color ----
const is = (k, ...v) => s => v.includes(s[k]);
const headless = is('config', 'headless'), headed = is('config', 'headed'), hasTop = s => s.topType !== 'none';
const not = f => s => !f(s), paints = s => s.finish !== 'natural';
const scales = a => a.map(([b, t]) => ({ id: b === t ? `${b}` : `${b}-${t}`, name: b === t ? `${b}"` : `${b}"–${t}"`, b, t }));
const G = (id, label, ui, opts, x = {}) => ({ id, label, ui, opts: typeof opts === 'string' ? L(opts) : opts, ...x });
export const SECTIONS = [
  ['Model', [
    G('shape', 'Body shape', 'chips', [{ id: 'boden', name: 'Boden' }, { id: 'salen', name: 'Sälen' }]),
    G('hand', 'Orientation', 'chips', 'Right-handed; Left-handed'),
    G('strings', 'Strings', 'chips', ['6', '7', '8', '9'].map(n => ({ id: n, name: n })), { def: '7' }),
    G('config', 'Headless or headed', 'chips', 'Headless; Headed'),
    G('scaleType', 'Scale', 'chips', 'Multiscale; Fixed'),
    G('multi', 'Multiscale length (bass–treble)', 'chips', scales([[25.5, 25], [26.25, 25.5], [26.5, 25.5], [27, 25.5], [27.5, 26], [28, 26], [28.5, 27], [30, 28]]), { def: '26.5-25.5', when: is('scaleType', 'multiscale') }),
    G('perp', 'Perpendicular fret', 'chips', ['5', '7', '9', '12'].map(n => ({ id: n, name: n })), { when: is('scaleType', 'multiscale'), def: '9' }),
    G('fixed', 'Fixed scale length', 'chips', scales([24.75, 25, 25.5, 26.5, 27, 29, 30].map(v => [v, v])), { when: is('scaleType', 'fixed'), def: '25.5' }),
  ]],
  ['Body', [
    G('joint', 'Construction', 'chips', 'Bolt-on; Set neck; Neck-through'),
    G('body', 'Body wood', 'wood', BODY_WOODS, { def: 'swamp-ash' }),
    G('pieces', 'Body blank', 'chips', 'Standard 2-piece; 1-Piece; 3-Piece'),
    G('chamber', 'Chambering', 'chips', 'Solid; Chambered'),
    G('topType', 'Top', 'chips', [{ id: 'veneer', name: 'Veneer (0.6 mm)' }, { id: 'half', name: 'Laminate cap (1/4")' }, { id: 'none', name: 'No top (body wood)' }]),
    G('top', 'Veneer / top wood', 'wood', TOP_WOODS, { def: 'poplar-burl', when: hasTop }),
    G('grade', 'Figure grade', 'chips', 'Standard; 5A; 7A', { when: hasTop, def: '5a' }),
    G('match', 'Top layout', 'chips', 'Bookmatched; Single piece; Chevron', { when: hasTop }),
    G('ash', 'Ash treatment', 'chips', 'None; Antique Ash; Blacked Out Ash; Summer Ash', { when: s => /ash$/.test(s.body) || hasTop(s) && s.top === 'swamp-ash' }),
    G('edges', 'Body edges', 'chips', 'Standard; Beveled; Rounded; Sculpted', { def: 'sculpted' }),
    G('binding', 'Body binding', 'chips', 'None; Natural Top Wood; Natural Top Wood on Bevel; Deep Natural Top Wood; Multi-Layer; Black; White; Cream; Abalone; Flamed Koa'),
    G('fhole', 'F-hole', 'chips', 'None; F-hole'),
  ]],
  ['Finish', [
    G('finish', 'Finish type', 'chips', [['natural', 'Natural'], ['trans', 'Translucent'], ['burst', 'Colour burst'], ['solid', 'Solid'], ['metal', 'Metallic'], ['sparkle', 'Sparkle'], ['special', 'Special'], ['custom', 'Custom colour']].map(([id, name]) => ({ id, name })), { def: 'trans' }),
    G('trans', 'Translucent / deep stain', 'swatch', TRANS, { when: is('finish', 'trans'), def: 'translucent-sapphire-blue' }),
    G('burst', 'Translucent burst', 'swatch', BURSTS, { when: is('finish', 'burst'), def: 'sunset-coral-burst' }),
    G('solid', 'Solid colour', 'swatch', SOLIDS, { when: is('finish', 'solid') }),
    G('metal', 'Metallic / pearl', 'swatch', METALS, { when: is('finish', 'metal') }),
    G('sparkle', 'Sparkle', 'swatch', SPARKLES, { when: is('finish', 'sparkle') }),
    G('special', 'Special finish', 'swatch', SPECIALS, { when: is('finish', 'special') }),
    G('customColor', 'Custom colour', 'color', null, { when: is('finish', 'custom'), def: '#7a1fd0' }),
    G('customKind', 'Custom colour type', 'chips', 'Translucent; Solid; Metallic', { when: is('finish', 'custom') }),
    G('cali', 'California burst', 'chips', 'None; California; Reverse California; Summer California; Summer Reverse California', { when: paints, hint: 'California: colour at the edge, clear centre. Reverse: colour in the centre, natural edge. Summer: amber instead of clear.', def: 'california' }),
    G('caliW', 'California burst width', 'range', null, { when: s => paints(s) && s.cali !== 'none', def: 62, min: 25, max: 100 }),
    G('edge', 'Black / edge burst', 'chips', 'None; Black Burst; Translucent Black Burst; Reverse Translucent Black Burst; White Burst; Honey Burst', { hint: 'Sits on top of the colour and any California burst.', def: 'black-burst' }),
    G('edgeW', 'Edge burst width', 'range', null, { when: s => s.edge !== 'none', def: 30, min: 8, max: 80 }),
    G('splat', 'Splatter overlay', 'swatch', [{ id: 'none', name: 'None', c: [] }, ...SOLIDS.filter(o => !/zaza|gambale|voorhees|slate|sage|oxblood|black pearl/i.test(o.name)), ...METALS.filter(o => /gold|mist|grape/i.test(o.name))]),
    G('splatStyle', 'Splatter style', 'chips', 'Smooth; Textured', { when: s => s.splat !== 'none' }),
    G('flake', 'Metal flake infusion', 'swatch', [{ id: 'none', name: 'None', c: [] }, ...FLAKES]),
    G('flakeStyle', 'Infusion level', 'chips', 'Standard; Artistry', { when: s => s.flake !== 'none' }),
    G('coat', 'Top coat', 'chips', 'Clear Gloss; Satin Matte; Ultra-Thin Raw Tone Satin; Tung Oil; Gloss Top / Raw Tone Body; Gloss Top / Tung Oil Body'),
    G('rear', 'Back & sides', 'chips', 'Match Top (with bursts); Match Top Colour (no bursts); Natural Clear; Black Back & Sides; Black Sides w/ Black Burst Back; White Back & Sides'),
  ]],
  ['Neck', [
    G('neck', 'Neck wood', 'wood', NECKS, { def: '3-piece-maple-pinstriped-walnut-stripe' }),
    G('profile', 'Neck profile', 'chips', 'EndurNeck style (trapezoidal); Standard C; Thinner; Ultra Thin; Thicker'),
    G('neckFin', 'Back of neck finish', 'chips', 'Raw / Satin; Tung Oil; Clear Satin; Clear Gloss; Painted Gloss (body colour); Painted Satin (body colour)'),
    G('rods', 'Reinforcement', 'chips', 'Carbon Fibre Rods; Titanium Rods; None'),
    G('tip', 'Headless end shape', 'chips', 'Strandberg style; Mini Kyber style; Flush', { when: headless }),
    G('head', 'Headstock shape', 'chips', 'Inline; Reverse Inline; 3+3 / 4+3 Split; Pointed Angled; Reverse Pointed Angled; V Shaped', { when: headed }),
    G('overlay', 'Headstock overlay', 'wood', [{ id: 'none', name: 'None' }, ...OVERLAY_WOODS]),
    G('headFin', 'Headstock finish', 'chips', 'Natural; Painted (body colour); Black'),
    G('trc', 'Truss rod cover', 'select', 'Black #151517; White #f0eee8; Cream #ead9ae; White Pearloid #dfe2e2; Red Tortoiseshell #7a2414; Ebony #1d1817; Purpleheart #6b2c58; Zebrawood #a87a45; Flamed Maple #e3c287; Delete', { when: headed }),
  ]],
  ['Fretboard', [
    G('board', 'Fretboard wood', 'wood', BOARD_WOODS, { def: 'palemoon-ebony' }),
    G('treat', 'Fretboard treatment', 'swatch', [...TINTS, ...L('Black Denim #2c3036; Painted White #f2f0ea')]),
    G('radius', 'Radius', 'chips', '20"; 14"; 12"-16" Compound; 12"; 10"'),
    G('frets', 'Fret count', 'chips', ['21', '22', '24', '27'].map(n => ({ id: n, name: n })), { def: '24' }),
    G('wire', 'Fret wire', 'select', 'Stainless Medium-Jumbo; Stainless Jumbo; Stainless Regular; Nickel Regular; Nickel Jumbo; Gold Medium-Jumbo; Gold Jumbo'),
    G('inlay', 'Inlay shape', 'select', 'Staggered Offset Dots; Offset Dots (bass side); Centre Dots; Staggered Offset Rings; Rings; Blocks; Diamonds; Hexagons; Crescent Moons; Crescent Moon + Staggered Dots; Yin Yang; Neo Circle (12th); Acrylic Fret Lines; Acrylic Fret Lines + Dots; None (side dots only)'),
    G('inlayMat', 'Inlay material', 'swatch', INLAY_MATS, { when: s => s.inlay !== 'none-side-dots-only' }),
    G('side', 'Side dots', 'chips', 'Luminlay Green; Luminlay Blue; Luminlay Orange; White; Black; White Side Bars'),
    G('boardBind', 'Fretboard binding', 'chips', 'None; Black #101012; White #f3f1ea; Cream #ead9ae; Flamed Maple #e3c287'),
    G('scallop', 'Scalloped fretboard', 'chips', 'No; Yes'),
    G('nut', 'Nut', 'chips', [...L('Black TUSQ #17171a; Ivory TUSQ #efe6cd; Brass #c9a14a; Bone #e9ddc0; Zero fret #c9ccd1'), ...L('Floyd Rose Locking Nut #55585e', { when: headed })]),
  ]],
  ['Pickups & electronics', [
    G('config2', 'Pickup layout', 'select', [['hh', 'Two Humbuckers'], ['h', 'Bridge Humbucker only'], ['hsh', 'Humbucker - Single - Humbucker'], ['hs', 'Humbucker - Single'], ['hss', 'Humbucker - Single - Single'], ['sss', 'Three Single Coils'], ['pp', 'Two P90s'], ['hp', 'Humbucker - P90']].map(([id, name]) => ({ id, name }))),
    G('bridgePu', 'Bridge pickup', 'select', 'Fishman Fluence Modern; .strandberg* POWR:D by Fishman; Kiesel Lithium; Kiesel Beryllium; Kiesel Polarity Active; Kiesel Thorium; Kiesel Illusionist; Kiesel McKinney Illusionist; Kiesel Vantium; Kiesel Vantium Alnico; Kiesel Greg Howe Parallax; Kiesel Holdsworth; Kiesel M12SD; Kiesel M22; Paul Masvidal Focus; Seymour Duncan JB; Seymour Duncan Perpetual Burn; Seymour Duncan Whole Lotta Humbucker; Seymour Duncan Nazgul; Suhr humbucker; EMG 57/66; Bare Knuckle Juggernaut; Kiesel AP90; Seymour Duncan Antiquity P90; Kiesel S60A Single; Kiesel AP11 Single; Seymour Duncan Little \'59 Mini-Humbucker; Customer supplied', { def: 'fishman-fluence-modern' }),
    G('neckPu', 'Neck pickup', 'select', 'Fishman Fluence Modern; .strandberg* POWR:D by Fishman; Kiesel Lithium; Kiesel Lithium Single; Kiesel Beryllium; Kiesel Beryllium Single; Kiesel Empyrean; Kiesel Vantium; Kiesel Holdsworth; Kiesel Frank Gambale; Kiesel S60A Single; Eric Gales Signature; Johnny Hiland Single; Seymour Duncan Jazz; Seymour Duncan Sentient; Suhr humbucker; EMG 57/66; Bare Knuckle Juggernaut; Kiesel AP90; Seymour Duncan Antiquity P90; Twin Blade Humbucker; Sustaniac System; Customer supplied', { when: s => s.config2 !== 'h' }),
    G('puColor', 'Pickup colour', 'swatch', PICKUP_COLORS),
    G('puTint', 'Wooden bobbin tint', 'swatch', TINTS, { when: s => /^wood-/.test(s.puColor) }),
    G('poles', 'Pole pieces', 'chips', 'Silver #c9ccd1; Black #0a0a0b; Gold #d1a344; Blades #9a9da2; None (sealed cover)'),
    G('mount', 'Mounting', 'chips', 'Direct Mount; Black Bezels #17171a; Cream Bezels #e9d9ae'),
    G('controls', 'Controls', 'select', [['vt', 'Volume + Tone', 2], ['vtpp', 'Volume + Push/Pull Coil-Split Tone', 2], ['v', 'Volume only (tone deleted)', 1], ['vx', 'Volume in tone position', -1], ['vvt', '2 Volume + Tone', 3], ['vvtt', '2 Volume + 2 Tone, push/pull splits', 4], ['vb', 'Master Volume + Blend', 2], ['vm', 'Volume + Stacked Mid Sweep', 2]].map(([id, name, k]) => ({ id, name, k }))),
    G('switch', 'Pickup selector', 'chips', '5-Way Blade; Slim-line 5-Way; 3-Way Toggle; None'),
    G('mini', 'Extra switches', 'chips', [['none', 'None', 0], ['split', 'Coil Split', 1], ['split2', 'Two Coil Splits', 2], ['phase', 'Phase', 1], ['kill', 'LED Killswitch', 1]].map(([id, name, k]) => ({ id, name, k }))),
    G('knob', 'Knobs', 'chips', 'Metal Dome; Metal w/ Abalone; Metal w/ White Pearl; Black Plastic #17171a; White Plastic #f0eee8; Cream Plastic #ead9ae; Tamarind Wood #8a5a34; Ebony #1d1817'),
    G('jack', 'Output jack', 'chips', 'Angled cup on the back (Strat style); Side; Front (flush)'),
  ]],
  ['Hardware', [
    G('hw', 'Hardware colour', 'swatch', HW),
    G('bridge', 'Bridge system', 'chips', BRIDGES.map(b => ({ ...b, when: b.hl ? headless : headed }))),
    G('hpiece', 'Headpiece / string locks', 'chips', 'Hipshot Headpiece; Hipshot Solo Locks (individual); EGS style String Locks', { when: headless }),
    G('tuners', 'Tuners', 'chips', 'Locking; Non-Locking', { when: headed }),
    G('buttons', 'Tuner buttons', 'chips', 'Match Hardware; White Pearloid #e6e8e6; Black Synthetic #17171a', { when: headed }),
    G('cover', 'Rear cavity cover', 'chips', 'Black; Ebony; Purpleheart; Zebrawood; Roasted Flamed Maple; Match Body'),
    G('tremCover', 'Tremolo cover', 'chips', 'Black; Ebony; Purpleheart; Roasted Flamed Maple; None', { when: s => !!BRIDGES.find(b => b.id === s.bridge)?.arm }),
    G('guard', 'Pickguard', 'chips', 'None; Black Multi-Layer #17171a; Black Satin #242428; White #f2f0ea; White Pearloid #dfe2e2; Cream #ead9ae; Red Tortoise #7a2414; Mirror Gold #e0b850'),
    G('strap', 'Strap buttons', 'chips', 'Standard; Dunlop Straplocks'),
  ]],
  ['Setup & extras', [
    G('gauge', 'String set', 'chips', 'Elixir 9-42; Elixir 10-46; Elixir 10-52; Elixir 11-56; Elixir 12-53; Elixir 13-72; Elixir 10-62; Elixir 10-74; Dunlop Super Bright', { def: 'elixir-10-46' }),
    G('tuning', 'Tuning', 'chips', 'Standard; Drop (lowest string −1 tone); Down 1/2 step; Down 1 step; Drop C; Drop B; C Standard; Drop E; F# Standard'),
    G('case', 'Case', 'chips', 'Gig Bag; Ultimate Soft Case; Black Tolex Hardshell; None'),
  ]],
];
export const GROUPS = SECTIONS.flatMap(s => s[1]);

// ---- state ----
export const visible = (g, s) => !g.when || g.when(s);
export const optsFor = (g, s) => g.opts.filter(o => !o.when || o.when(s));
export const defaults = () => Object.fromEntries(GROUPS.map(g => [g.id, g.def ?? g.opts[0].id]));
// Returns a state in which every value exists and is allowed; anything else falls back to the default or first allowed option.
export function normalise(input) {
  const s = { ...defaults(), ...input };
  for (const g of GROUPS) {
    if (g.ui === 'range') { const v = +s[g.id]; s[g.id] = v >= g.min && v <= g.max ? v : g.def; }
    else if (g.ui === 'color') { if (!/^#[0-9a-f]{6}$/i.test(s[g.id])) s[g.id] = g.def; }
    else { const o = optsFor(g, s); if (!o.some(x => x.id === s[g.id])) s[g.id] = (o.find(x => x.id === g.def) || o[0]).id; }
  }
  return s;
}
export const opt = (s, id) => GROUPS.find(g => g.id === id).opts.find(o => o.id === s[id]);
export const encode = s => { const d = defaults(); return new URLSearchParams(GROUPS.filter(g => String(s[g.id]) !== String(d[g.id])).map(g => [g.id, s[g.id]])).toString(); };
export const decode = h => normalise(Object.fromEntries([...new URLSearchParams(h.replace(/^#/, ''))].filter(([k]) => GROUPS.some(g => g.id === k))));
export const specs = s => SECTIONS.map(([t, gs]) => [t, gs.filter(g => visible(g, s)).map(g => [g.label, g.ui === 'range' ? s[g.id] + ' mm' : g.ui === 'color' ? s[g.id] : opt(s, g.id).name])]);

// ---- fretboard geometry (mm, y = 0 at the mean saddle line, nut at negative y) ----
export function geometry(s) {
  const n = +s.strings, sc = opt(s, s.scaleType === 'fixed' ? 'fixed' : 'multi'), b = sc.b * 25.4, t = sc.t * 25.4, avg = (b + t) / 2;
  const m = 2 ** (-(+s.perp) / 12), Ym = -avg * m;
  const nutHalf = (n - 1) * 3.6, bridgeHalf = (n - 1) * 5.25;               // outer strings, half spacing
  const fretY = (f, u) => Ym + (b + (t - b) * u) * (m - 2 ** (-f / 12));     // u: 0 bass string, 1 treble string
  const saddleY = u => Ym + (b + (t - b) * u) * m;
  const nutY = u => fretY(0, u);
  const stringX = (u, y) => { const k = (y - nutY(u)) / (saddleY(u) - nutY(u)); return (2 * u - 1) * (nutHalf + (bridgeHalf - nutHalf) * k); };
  const edge = y => { const k = (y + avg) / avg; return nutHalf + 3.4 + (bridgeHalf - nutHalf) * k; };  // half width of the board
  return { n, b, t, avg, fretY, nutY, saddleY, stringX, edge, frets: +s.frets };
}
