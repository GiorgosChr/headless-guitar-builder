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
W('Basswood', '#dcc8a5', '#c0a47b', { ring: [5, .14, 2, .8], line: [.4, .5], fleck: .08, fibre: .035 });
W('Poplar', '#e6d6b6', '#c4ae84', { ring: [4.6, .2, 2, .8], line: [.4, .4], c: '#c0bc94', p: '#b09c92', streak: [.5, 15], fleck: .06, fibre: .035 });
W('Swamp Ash', '#e2c8a2', '#b58c5e', { ring: [5.4, .7, -2.4, .9], jitter: .2, pore: [.85, 6, .3, 1, .65], p: '#8f6a43' });
W('Ash', '#e3d3b6', '#ad8b60', { ring: [3.5, .62, -2.2, .9], cut: 'side', jitter: .16, pore: [.8, 5, .26, 1, .6], p: '#97774f' });
W('Mahogany', '#a5714f', '#85533a', { cut: 'side', ring: [7, .35, 2, .8], pore: [.55, 3.5, .22, 0, .65], p: '#57301f', ribbon: .35 });
W('Walnut', '#7d6552', '#4a382d', { ring: [3.6, .55, 2.6, .9], line: [.6, .35], jitter: .13, pore: [.75, 4, .24, .3, .7], p: '#30221b', c: '#4b3a30', streak: [.6, 11], fibre: .1 });
W('Maple', '#e5ccab', '#c9a67c', { ...MAPLE });
W('Flamed Maple', '#e4c9a6', '#c8a476', { ...MAPLE, ...FLAME(1.3) });
W('Quilted Maple', '#e6cda9', '#c89f70', { ...MAPLE, jitter: .02, line: [.35, .2], c: '#b87a3c', fig: ['quilt', 1, 1.2] });
W('Birdseye Maple', '#e3c7a2', '#b98c5c', { ...MAPLE, cut: [-14, 92, .02, 5], fig: ['birdseye', 1, 1], ...FLAME(.15) });
W('Spalted Maple', '#e2caa4', '#c4a47a', { ...MAPLE, c: '#a98a68', p: '#1d1713', fig: ['spalt', 1, 1.5] });
W('Spalted Tamarind', '#e4d2b4', '#c9b08a', { ...MAPLE, c: '#8f7a62', p: '#15100d', fig: ['spalt', 1, 1.5] });
W('Flamed Spalted Maple', '#e2c9a2', '#c4a47a', { ...MAPLE, c: '#a98a68', p: '#1d1713', fig: ['spalt', 1, 1.5], ...FLAME(.8) });
const ROASTED = { ...MAPLE, cut: 'rift', jitter: .04, line: [.75, .3], ring: [3.1, .35, -2, .7], fleck: .42, tone: .22, fibre: .09 };                // baked: straight dark growth lines and ray flecks stand out
W('Roasted Maple', '#a16b3d', '#724423', { ...ROASTED });
W('Roasted Flamed Maple', '#a96f3e', '#784624', { ...ROASTED, ...FLAME(1.2) });
W('Roasted Birdseye Maple', '#a96f3e', '#6b3d1f', { ...ROASTED, cut: [-14, 92, .02, 5], fig: ['birdseye', 1, 1], ...FLAME(.15) });
W('Poplar Burl', '#cda870', '#7a5227', { ...BURL(1, 1), p: '#33200f' });
W('Purpleheart', '#76465f', '#572c46', { cut: 'side', ring: [4.2, .36, 2, .8], pore: [.4, 3.5, .18, 0], p: '#3b1a33', ribbon: .25, fibre: .08 });
W('Zebrawood', '#caa97a', '#54382a', { ring: [5.2, .2, 3, 1], line: [1, 1.7], cut: [-300, 60, .05, 3], jitter: .1, pore: [.4, 5, .2, 0], p: '#5b3c22', fibre: .09 });
W('Royal Ebony', '#6a5040', '#1f1916', { ring: [7, .8, 1, .8], cut: 'rift', pore: [.2, 3, .12, 0], p: '#120d0b', c: '#1c1715', streak: [.95, 9], fibre: .08 });
W('Ebony', '#2b2624', '#171311', { ring: [5, .35, 2, .8], cut: 'rift', pore: [.25, 3, .12, 0], p: '#0c0a09', c: '#45372e', streak: [.35, 8], fibre: .08 });
W('Ebony (Less Colour Variation)', '#241f1e', '#171413', { ring: [5, .25, 2, .8], cut: 'rift', pore: [.25, 3, .12, 0], p: '#0b0909', fibre: .06 });
W('Palemoon Ebony', '#cdae7d', '#b3915f', { ring: [8, .2, 2, .8], pore: [.2, 3, .12, 0], p: '#5a4632', c: '#1d1816', streak: [.95, 8], fibre: .06 });
W('Rosewood', '#63463a', '#38251f', { ring: [6, .55, 1.5, .8], cut: 'rift', pore: [.6, 3.5, .2, 0, .75], p: '#20130e', c: '#2e1e20', streak: [.7, 6], web: [.35, 3.2], fibre: .1 });

// Photographed woods: the photos are listed in wood-photos.js
W('Maple / Pinstriped Walnut Stripe', '#e3cfae', '#c9ae82');

export const BODY_WOODS = woodOpts(['Alder', 'Basswood', 'Swamp Ash', 'Ash', 'Mahogany', 'Poplar']);
export const TOP_WOODS = woodOpts(['Flamed Maple', 'Quilted Maple', 'Spalted Maple', 'Flamed Spalted Maple', 'Maple', 'Poplar Burl']);
export const BOARD_WOODS = woodOpts(['Ebony', 'Ebony (Less Colour Variation)', 'Royal Ebony', 'Palemoon Ebony', 'Rosewood', 'Maple', 'Birdseye Maple', 'Flamed Maple', 'Roasted Maple', 'Roasted Birdseye Maple', 'Roasted Flamed Maple']);

// Neck: main wood, stripe woods from the centre out as [halfStart, halfEnd] fractions of the half width
const N = (name, main, ...stripes) => ({ id: slug(name), name, wood: slug(main), stripes: stripes.map(([w, a, b]) => [slug(w), a, b]) });
const five = (a, b) => N(`5-Piece ${a} / 2 ${b} Stripes`, a, [b, .24, .42]);
export const NECKS = [N('3-Piece Maple / Pinstriped Walnut Stripe', 'Maple / Pinstriped Walnut Stripe'), ...['Maple', 'Walnut', 'Mahogany', 'Roasted Maple'].map(n => N(n, n)),
  five('Maple', 'Walnut'), five('Maple', 'Mahogany'), five('Walnut', 'Maple'), five('Walnut', 'Mahogany'), five('Mahogany', 'Maple'), five('Mahogany', 'Walnut'),
  N('7-Piece Maple / Walnut / Mahogany', 'Maple', ['Walnut', .14, .26], ['Mahogany', .48, .62])];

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
// Pickup parts sold by Bare Knuckle and Seymour Duncan. tex: pattern in electronics.js, age: also sold aged
const passive = s => s.pu === 'passive-humbuckers', open = s => passive(s) && s.puCover === 'uncovered-open-coils', hum = s => /h/.test(s.puLay), solo = s => /s/.test(s.puLay);
// Active pickups (Seymour Duncan, EMG) and Fishman's: only the sets, sizes and colours these makers sell
const sealed = s => /^(active|fishman)/.test(s.pu), fish = s => s.pu === 'fishman-style', core = s => fish(s) && s.fluence.startsWith('open'), upTo = n => s => +s.strings <= n;
const SETS = { 'passive-humbuckers': /h/, 'single-coils': /^s+$/, 'active-humbuckers': /^(hh?|hss|sss)$/, 'fishman-style': /^(hh?|hss|hsh|hs|sss)$/ }, inSet = (id, s) => SETS[s.pu].test(id) && (!sealed(s) || upTo(6)(s) || /^hh?$/.test(id));
const plain = s => !fish(s) || s.fluence === 'modern', metalOn = s => fish(s) ? upTo(7)(s) : upTo(6)(s) && /^hh?$/.test(s.puLay), bars = s => sealed(s) && hum(s) && !core(s) && !upTo(7)(s);      // bars: long pickups that are never put in a ring
const SEALED = [['Black #17171a', plain, 1], ['White #efece4', s => plain(s) && (fish(s) || /[69]/.test(s.strings)), 1], ['Red #c4202b', s => fish(s) && plain(s) && upTo(8)(s), 1], ['Black Chrome #34343a', s => !fish(s) && metalOn(s)], ['Gold #dcb765; Nickel #cdc8bd', metalOn], ['Black Nickel #5d564e', s => fish(s) && metalOn(s)], ['Brushed Stainless #b7b5b1', s => fish(s) && upTo(8)(s)], ['Brushed Black Nickel #6a635b', s => fish(s) && plain(s) && metalOn(s)]].flatMap(([str, when, flat]) => L(str, { when, ...flat && { type: 'plain' } }));
// Humbuckers in the size of a single coil (Seymour Duncan): for six strings, in black, white, cream or parchment
const ofSingles = (o, s) => (sealed(s) ? /^(black|white)$/ : s.rods === 'magnet-rods' ? /./ : /^(black|white|cream|parchment)$/).test(o.id);
const covered = s => passive(s) && !open(s), as = (...v) => ({ when: s => !covered(s) || v.includes(s.puCover) }), any = as('covered', 'radiator', 'tv'), full = as('covered');
const BOBBINS = [
  ...L('Black #0e0d12; White #f9f5f2; Cream #e7dbb5; Parchment #ece8dc; Grey #b1b1b1; Red #ce212d; Pink #e0269b; Orange #f49231; Yellow #fadc42; Lime #bfd602; Green #029c3c; Blue #022978; Purple #641f77; Pastel Pink #dcb6ab; Pastel Green #c5d499; Pastel Blue #9edefd', { age: 1 }),
  ...L('Black Stained Wood #323230; White Stained Wood #f6f6f5; Cream Stained Wood #fdf9d4; Grey Stained Wood #abaca6; Red Stained Wood #bb3025; Pink Stained Wood #be1986; Orange Stained Wood #e6a605; Yellow Stained Wood #f4e728; Lime Stained Wood #c7d60d; Green Stained Wood #61b827; Blue Stained Wood #3a3c80; Purple Stained Wood #653d6e; Pastel Pink Stained Wood #cda89d; Pastel Green Stained Wood #c7c090; Pastel Blue Stained Wood #98bbcb', { tex: 'grain' }),
  ...L('Red, White & Black Stripes #b3161c #f4f2ec #0e0d12; White & Black Stripes #f4f2ec #0e0d12 #0e0d12; Yellow & Black Stripes #0e0d12 #e3d021 #e3d021; Grey & Black Stripes #0e0d12 #7f858c #7f858c', { tex: 'stripes' }),
];
const COVERS = [
  ...L('Nickel #cdc8bd; Gold #dcb765; Raw Nickel #aeaa97', { ...any, age: 1 }), ...L('Chrome #d3d6d9; Black #2a2a2c; Brushed Nickel #b9b7ad', any), ...L('Black Nickel #5d564e; Black Chrome #2f2f33', full), ...L('White Powder Coat #eeeae8; Eliminator Red #b01820', { ...full, type: 'plain' }),
  ...L('Burnt Chrome #4f86c6; Burnt Chrome Battleworn #4f86c6', { ...as('covered', 'tv'), tex: 'burnt' }), ...L('Chrome Battleworn #bcbdbf; Gold Battleworn #dcb765; Black Battleworn #2a2a2c', { ...any, tex: 'worn' }), ...L('Tyger #cecaae; Gold Tyger #dcb765', { ...any, tex: 'tyger' }),
  ...L('Camo #7b7363; Camo Battleworn #7b7363', { ...any, tex: 'camo' }), ...L('Carbon Fibre #2b2b30', { ...any, tex: 'carbon' }),
  ...L('Black Camo Print #474648 #f0e7d5 #474648; Blue Camo Print #066faf #6fa0af #565253; Green Camo Print #129a5c #6b8b7b #504f4f; Pink Camo Print #cb2f86 #c08ab0 #5e5b5f; Purple Camo Print #4540a0 #7883b2 #5a595d; Red Camo Print #cb2526 #ae706a #5e5757', { ...full, tex: 'print' }),
  ...L('Raw Nickel, Gold Mesh #aeaa97 #8f7638; Raw Nickel, Tortoise Shell #aeaa97 #5a1f10', { ...as('mesh'), type: 'multi' }),
];
const SINGLES = [...L('White #f9f5f2; Parchment #ece8dc; Cream #e7dbb5; Mint Green #e2f1d0; Black #0e0d12', { age: 1 }), ...L('Grey #b1b1b1; Red #ce212d; Pink #e0269b; Orange #f49231; Yellow #fadc42; Lime #bfd602; Green #029c3c; Blue #022978; Purple #641f77; Pastel Pink #dcb6ab; Pastel Green #c5d499; Pastel Blue #9edefd')].map(o => ({ ...o, when: s => ofSingles(o, s) }));
export const HW = L('Black #1d1d20; Chrome #c9ccd1; Gold #d1a344; Nickel #b8b0a0; White #eceae4');
export const TINTS = L('None; Black #15151a; Baked #6b3a18; Aqua #14a0ac; Blue #1c4fc0; Green #1c8a40; Pink #e84a94; Purple #6a2bab; Red #b01820');

// ---- bridges, all by Hipshot and drawn from the maker's drawings. front, tail: mm from the saddles to the front edge, and back to where the tuner knobs start ----
const BR = (name, front, tail, p) => ({ id: slug(name), name, front, tail, ...p });
export const BRIDGES = [BR('Hipshot Solo (individual bridges)', 7.8, 43), BR('Hipshot Fixed (one-piece)', 5.5, 54.6), BR('Hipshot Tremolo', 7, 50.2, { arm: 1 })];

// ---- groups. ui: chips | swatch | wood | select | range | color ----
const is = (k, ...v) => s => v.includes(s[k]);
const hasTop = s => s.topType !== 'none';
const paints = s => s.finish !== 'natural', filled = s => /^(solid|metal)$/.test(s.finish) || s.finish === 'custom' && s.customKind !== 'translucent';
const inches = a => a.map(([b, t]) => ({ id: b === t ? `${b}` : `${b}-${t}`, name: b === t ? `${b}"` : `${b}"–${t}"`, b, t }));
const G = (id, label, ui, opts, x = {}) => ({ id, label, ui, opts: typeof opts === 'string' ? L(opts) : opts, ...x });
export const SECTIONS = [
  ['Model', [
    G('shape', 'Body shape', 'chips', [{ id: 'boden', name: 'Boden' }, { id: 'salen', name: 'Sälen' }]),
    G('hand', 'Orientation', 'chips', 'Right-handed; Left-handed'),
    G('strings', 'Strings', 'chips', ['6', '7', '8', '9'].map(n => ({ id: n, name: n })), { def: '7' }),
    G('scaleType', 'Scale', 'chips', 'Multiscale; Fixed'),
    G('multi', 'Multiscale length (bass–treble)', 'chips', inches([[26.5, 25.5], [27, 25.5], [27, 26.5]]), { def: '26.5-25.5', when: is('scaleType', 'multiscale') }),
    G('fixed', 'Fixed scale length', 'chips', inches([25.5, 26.5, 27].map(v => [v, v])), { when: is('scaleType', 'fixed'), def: '25.5' }),
  ]],
  ['Body', [
    G('joint', 'Construction', 'chips', 'Bolt-on; Set neck; Neck-through'),
    G('body', 'Body wood', 'wood', BODY_WOODS, { def: 'swamp-ash' }),
    G('pieces', 'Body blank', 'chips', [{ id: '1-piece', name: '1-piece' }, { id: 'standard-2-piece', name: '2-piece' }, { id: '3-piece', name: '3-piece' }], { def: 'standard-2-piece' }),
    G('topType', 'Top', 'chips', [{ id: 'veneer', name: 'Veneer (0.6 mm)' }, { id: 'half', name: 'Laminate cap (1/4")' }, { id: 'none', name: 'No top (body wood)' }], { hint: 'The thickness shows on the sides, unless they are painted.' }),
    G('top', 'Veneer / top wood', 'wood', TOP_WOODS, { def: 'poplar-burl', when: hasTop }),
    G('grade', 'Figure grade', 'chips', 'Standard; 5A; 7A', { when: hasTop, def: '5a' }),
    G('match', 'Top layout', 'chips', 'Bookmatched; Single piece; Chevron', { when: hasTop }),
    G('ash', 'Ash treatment', 'chips', 'None; Antique Ash; Blacked Out Ash; Summer Ash', { when: s => /ash$/.test(s.body) }),
    G('edges', 'Body edges', 'chips', 'Standard; Beveled; Rounded; Sculpted'),
    G('binding', 'Body binding', 'chips', [...L('None; Natural Top Wood'), ...L('Natural Top Wood on Bevel', { when: s => s.edges !== 'standard' }), ...L('Deep Natural Top Wood; Multi-Layer; Black; White; Cream; Abalone')]),
    G('fhole', 'F-hole', 'chips', 'None; F-hole', { when: is('shape', 'salen') }),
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
    G('crack', 'Cracked finish', 'chips', [['none', 'None'], ['all', 'Front, back & sides'], ['front', 'Front only'], ['back', 'Back & sides only']].map(([id, name]) => ({ id, name })), { when: filled, hint: 'Crackle paint: the colour above splits into islands and shows a second colour in the gaps.' }),
    G('under', 'Colour under the cracks', 'swatch', [...SOLIDS, ...METALS.map(o => ({ ...o, type: 'metal' }))], { when: s => filled(s) && s.crack !== 'none', def: 'silver' }),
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
    G('relic', 'Relic', 'chips', [['none', 'None'], ['cracked-lacquer-only', 'Cracked lacquer only', s => /gloss/.test(s.coat)], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']].map(([id, name, when]) => ({ id, name, when, also: { aged: /medium|heavy/.test(id) ? 'aged' : 'new' } })), { hint: 'Worn finish, neck and hardware; a gloss top coat cracks as well. Or only the cracks, on a gloss top coat that is otherwise new.' }),
  ]],
  ['Neck', [
    G('neck', 'Neck wood', 'wood', NECKS, { def: '3-piece-maple-pinstriped-walnut-stripe' }),
    G('profile', 'Neck profile', 'wood', [{ id: 'rounded-c', name: 'Rounded C' }, { id: 'rounded-d', name: 'Rounded D' }, { id: 'endurneck-style-trapezoidal', name: 'EndurNeck style' }, { id: 'asymmetric-c', name: 'Asymmetric C' }, { id: 'asymmetric-v', name: 'Asymmetric V' }].map(o => ({ ...o, section: true })), { def: 'endurneck-style-trapezoidal', hint: 'Cut across at the nut, bass side on the left. Dashed: the same neck at the body.' }),
    G('neckFin', 'Back of neck finish', 'chips', 'Raw / Satin; Tung Oil; Clear Satin; Clear Gloss; Painted Gloss (body colour); Painted Satin (body colour)'),
    G('tip', 'Head shape', 'chips', 'Strandberg style; Mini Kyber style; Flush'),
    // the face of the head; `also` makes a choice visible at once: the top comes with the finish of the body, other woods without paint
    G('overlay', 'Head face', 'wood', [{ id: 'board', name: 'Continues the fretboard', from: 'board' }, { id: 'top', name: 'Matches the body top', from: 'top', also: { headFin: 'painted-body-colour' } }, ...TOP_WOODS].map(o => ({ also: { headFin: 'natural' }, ...o })), { when: s => s.hpiece !== 'hipshot-lowpro' }),
    G('headFin', 'Head finish', 'chips', [{ id: 'natural', name: 'Natural' }, { id: 'painted-body-colour', name: 'Body finish' }, { id: 'black', name: 'Black' }], { when: s => s.hpiece !== 'hipshot-lowpro' }),
    G('truss', 'Truss rod access', 'chips', [{ id: 'head', name: 'In the end of the head (Strandberg style)' }, { id: 'wheel', name: 'Spoke wheel above the neck pickup' }]),
  ]],
  ['Fretboard', [
    G('board', 'Fretboard wood', 'wood', BOARD_WOODS, { def: 'palemoon-ebony' }),
    G('treat', 'Fretboard treatment', 'swatch', [...TINTS, ...L('Black Denim #2c3036; Painted White #f2f0ea')]),
    G('frets', 'Fret count', 'chips', ['22', '24'].map(n => ({ id: n, name: n })), { def: '24' }),
    G('radius', 'Fretboard radius', 'chips', inches([...[7.25, 9.5, 10, 12, 14, 16, 20].map(v => [v, v]), [10, 16], [12, 16], [16, 20]]), { def: '20', hint: 'A small number is rounder, a large one flatter. Two numbers: rounder at the nut, flatter towards the body.' }),
    G('inlay', 'Inlay shape', 'select', 'Staggered Offset Dots; Offset Dots (bass side); Centre Dots; Staggered Offset Rings; Centre Rings; Blocks; Diamonds; Hexagons; Crescent Moons; Crescent Moon + Staggered Dots; Yin Yang; Neo Circle (12th); Acrylic Fret Lines; Acrylic Fret Lines + Dots; None (side dots only)'),
    G('inlayMat', 'Inlay material', 'swatch', INLAY_MATS, { when: s => s.inlay !== 'none-side-dots-only' }),
    G('side', 'Side dots', 'chips', 'Luminlay Green; Luminlay Blue; Luminlay Orange; White; Black; White Side Bars'),
    G('boardBind', 'Fretboard binding', 'chips', 'None; Black #101012; White #f3f1ea; Cream #ead9ae; Flamed Maple #e3c287'),
    G('scallop', 'Scalloped fretboard', 'chips', 'No; Yes'),
    G('nut', 'Nut', 'chips', 'Black TUSQ #17171a; Ivory TUSQ #efe6cd; Brass #c9a14a; Bone #e9ddc0; Zero fret #c9ccd1'),
  ]],
  ['Pickups & electronics', [
    G('pu', 'Pickups', 'chips', [['passive-humbuckers', 'Passive humbuckers'], ['active-humbuckers', 'Active'], ['fishman-style', 'Fishman style'], ['single-coils', 'Single coils']].map(([id, name]) => ({ id, name })), { def: 'fishman-style' }),
    G('puLay', 'Pickup layout', 'chips', [['hh', 'Two humbuckers'], ['h', 'Bridge humbucker only'], ['hsh', 'Humbucker, single, humbucker'], ['hs', 'Single neck, humbucker bridge'], ['hss', 'Two singles, humbucker bridge'], ['sss', 'Three single coils'], ['ss', 'Two single coils']].map(([id, name]) => ({ id, name, when: s => inSet(id, s) })), { near: (a, b) => a[0] + a.at(-1) === b[0] + b.at(-1), hint: 'Active and Fishman pickups: only the sets one can buy for this number of strings.' }),
    G('fluence', 'Fishman humbucker', 'chips', [['modern', 'Modern', 9], ['classic', 'Classic', 6], ['open-core-classic', 'Open Core Classic', 8], ['open-core-modern', 'Open Core Modern', 8]].map(([id, name, n]) => ({ id, name, when: upTo(n) })), { when: s => fish(s) && hum(s) }),
    G('puCover', 'Humbucker style', 'chips', [{ id: 'uncovered-open-coils', name: 'Uncovered (open coils)' }, { id: 'covered', name: 'Covered' }, { id: 'radiator', name: 'Radiator' }, { id: 'tv', name: 'TV' }, { id: 'mesh', name: 'Slotted with mesh' }], { when: s => passive(s) && hum(s) }),
    G('puMetal', 'Cover finish', 'swatch', COVERS, { when: covered }),
    G('bobOut', 'Outer bobbins', 'swatch', BOBBINS, { when: s => open(s) || covered(s) && /radiator|tv/.test(s.puCover), hint: 'The ones nearest the neck and the bridge.' }),
    G('bobIn', 'Inner bobbins', 'swatch', BOBBINS, { when: s => open(s) || covered(s) && /radiator|tv/.test(s.puCover) }),
    G('poles', 'Pole pieces', 'chips', [{ id: 'screws-and-slugs', name: 'Screws & slugs' }, { id: 'screws', name: 'Screws in both rows' }, { id: 'hex-bolts', name: 'Hex bolts' }, { id: 'rails', name: 'Rails', when: open }, { id: 'double-rails', name: 'Double rails (four in total)', when: open }, { id: 'none', name: 'None (solid cover)', when: s => passive(s) && s.puCover === 'covered' }], { when: s => passive(s) && s.puCover !== 'mesh' }),
    G('puCore', 'Bobbins', 'swatch', [...L('Black #0e0d12; White #f4f1ea; Red #c4202b'), ...L('Zebra #e4d3ba #0e0d12; Reverse Zebra #0e0d12 #e4d3ba', { type: 'multi' })], { when: s => core(s) && hum(s), hint: 'Zebra: the bobbins nearest the neck and the bridge are cream. Reverse: the inner ones.' }),
    G('poleCol', 'Pole finish', 'chips', [...L('Nickel #c9c4b8'), ...L('Black #1b1b1d', { when: s => !fish(s) }), ...L('Gold #d1a344', { when: s => !fish(s) && s.poles !== 'rails' }), ...L('Burnt Chrome #4a3f86', { when: s => !fish(s) && !/rails/.test(s.poles) }), ...L('Black Nickel #5d564e', { when: fish })], { when: s => hum(s) && (fish(s) ? s.fluence === 'open-core-modern' : passive(s) && s.puCover !== 'mesh' && s.poles !== 'none') }),
    G('puSolid', 'Humbucker cover', 'swatch', SEALED, { near: (a, b) => /^black-/.test(a) && /^black-/.test(b), when: s => sealed(s) && hum(s) && !core(s) }),
    G('rods', 'Pickups of single-coil size', 'chips', [['magnet-rods', 'Single coil', 9], ['rails', 'Humbucker, rails', 6], ['screws', 'Humbucker, 12 screws', 6], ['split', 'Humbucker, 3 + 3 screws', 6], ['hex', 'Humbucker, screws & hex bolts', 6]].map(([id, name, n]) => ({ id, name, when: upTo(n) })), { when: s => solo(s) && !sealed(s) && upTo(6)(s) }),
    G('puSingle', 'Single-coil covers', 'swatch', SINGLES, { when: s => solo(s) && !(sealed(s) && hum(s) && !fish(s)), def: 'black' }),
    G('aged', 'Pickup ageing', 'chips', 'New; Aged', { when: s => !sealed(s) && ['puMetal', 'bobOut', 'bobIn', 'puSingle'].some(id => visible(GROUPS.find(g => g.id === id), s) && opt(s, id)?.age), hint: 'Worn plating and yellowed plastic.' }),
    G('mount', 'Mounting', 'chips', [...L('Direct Mount'), ...L('Black Rings #17171a; Cream Rings #e9d9ae', { when: s => !bars(s) })], { when: s => !bars(s) }),
    G('controls', 'Number of knobs', 'chips', [['1', '1 knob', 1], ['2', '2 knobs', 2], ['2s', '2 knobs, one stacked', 2], ['3', '3 knobs', 3], ['4', '4 knobs', 4]].map(([id, name, k]) => ({ id, name, k })), { def: '2' }),
    G('knob', 'Knob style', 'chips', 'Metal; Metal, Abalone Top; Metal, White Pearl Top; Black, no line #17171a; Black Plastic #17171a; White Plastic #f0eee8; Cream Plastic #ead9ae; Tamarind Wood #8a5a34; Ebony #1d1817'),
    G('switch', 'Pickup selector', 'chips', '5-Way Blade; 3-Way Toggle; None'),
    G('tipCol', 'Selector cap', 'chips', 'Black #121214; White #f0eee8; Cream #ead9ae; Match Hardware', { when: s => s.switch !== 'none' }),
    G('mini', 'Extra switches', 'chips', [['none', 'None', 0], ['one', 'One mini switch', 1], ['two', 'Two mini switches', 2], ['kill', 'LED kill switch', 1]].map(([id, name, k]) => ({ id, name, k }))),
    G('jack', 'Output jack', 'chips', 'Angled, on the back; Side'),
  ]],
  ['Hardware', [
    G('hw', 'Hardware colour', 'swatch', HW),
    G('bridge', 'Bridge system', 'chips', BRIDGES),
    G('hpiece', 'Headpiece', 'chips', [{ id: 'hipshot-headpiece', name: 'Hipshot Traditional' }, { id: 'hipshot-lowpro', name: 'Hipshot LowPro', when: is('tip', 'flush') }], { hint: 'The smaller LowPro is screwed to the end of the neck, so it needs the flush head shape.' }),
    G('cover', 'Rear cavity cover', 'chips', [...L('Black'), { id: 'match-body', name: 'Matched grain (cut from the body)' }, ...L('Ebony; Purpleheart; Zebrawood; Roasted Flamed Maple')]),
    G('tremCover', 'Tremolo cover', 'chips', [...L('Black'), { id: 'match-body', name: 'Matched grain (cut from the body)' }, ...L('Ebony; Purpleheart; Roasted Flamed Maple; None')], { when: s => !!BRIDGES.find(b => b.id === s.bridge)?.arm }),
    G('guard', 'Pickguard', 'chips', 'None; Black Multi-Layer #17171a; Black Satin #242428; White #f2f0ea; White Pearloid #dfe2e2; Cream #ead9ae; Red Tortoise #7a2414; Mirror Gold #e0b850'),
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
    else { const o = optsFor(g, s); if (!o.some(x => x.id === s[g.id])) s[g.id] = (g.near && o.find(x => g.near(x.id, String(s[g.id]))) || o.find(x => x.id === g.def) || o[0] || g.opts[0]).id; }
  }
  return s;
}
// Crackle paint on the front, or on the back and sides
export const cracked = (s, rear) => filled(s) && (s.crack === 'all' || s.crack === (rear ? 'back' : 'front'));
export const opt = (s, id) => GROUPS.find(g => g.id === id).opts.find(o => o.id === s[id]);
// The build the site opens with, as a link. Links hold only what differs from each option's `def`: change this line, not a `def`, or links people have saved turn into other guitars
const START = 'scaleType=fixed&fixed=26.5&body=poplar&pieces=1-piece&trans=translucent-purple&caliW=65&neckFin=tung-oil&overlay=top&headFin=painted-body-colour&inlay=staggered-offset-rings&pu=passive-humbuckers&controls=1&cover=match-body';
export const encode = s => { const d = defaults(), q = new URLSearchParams(GROUPS.filter(g => String(s[g.id]) !== String(d[g.id])).map(g => [g.id, s[g.id]])).toString(); return q === START ? '' : q || 'shape=' + s.shape; };
export const decode = h => normalise(Object.fromEntries([...new URLSearchParams(h.replace(/^#/, '') || START)].filter(([k]) => GROUPS.some(g => g.id === k))));
export const specs = s => SECTIONS.map(([t, gs]) => [t, gs.filter(g => visible(g, s)).map(g => [g.label, g.ui === 'range' ? s[g.id] + ' mm' : g.ui === 'color' ? s[g.id] : opt(s, g.id).name])]);

// ---- geometry seen from above (mm, y down towards the tail, 0 = a fixed line on the body, nut at negative y) ----
const NOTCH = { boden: 52, salen: 43 };                                       // where the wood ends at the tail notch of the real bodies, on the centre line
export function geometry(s) {
  const n = +s.strings, sc = opt(s, s.scaleType === 'fixed' ? 'fixed' : 'multi'), b = sc.b * 25.4, t = sc.t * 25.4, avg = (b + t) / 2, bridge = opt(s, 'bridge');
  const dy = Math.min(14, Math.max(4, NOTCH[s.shape] - bridge.tail));          // mean saddle line: as far back as the tuners allow
  const m = 2 ** (-9 / 12), Ym = dy - avg * m;                                  // the 9th fret is the straight one
  const nutHalf = (n - 1) * 3.6, bridgeHalf = (n - 1) * 5.25;                  // outer strings, half spacing
  const fretY = (f, u) => Ym + (b + (t - b) * u) * (m - 2 ** (-f / 12));        // u: 0 bass string, 1 treble string
  const saddleY = u => Ym + (b + (t - b) * u) * m;
  const nutY = u => fretY(0, u);
  const stringX = (u, y) => { const k = (y - nutY(u)) / (saddleY(u) - nutY(u)); return (2 * u - 1) * (nutHalf + (bridgeHalf - nutHalf) * k); };
  const edge = y => nutHalf + 3.4 + (bridgeHalf - nutHalf) * (y - dy + avg) / avg;   // half width of the board
  const slope = (saddleY(0) - saddleY(1)) / (2 * bridgeHalf);                   // of the saddle line, up towards the treble side
  return { n, b, t, avg, dy, slope, tail: { Y: 1 - dy - bridge.tail, slope }, bridge, fretY, nutY, saddleY, stringX, edge, frets: +s.frets };
}
