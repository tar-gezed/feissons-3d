// How much dirt the renders carry: largest share of the light taken away by blotches, runs of rain and lichen.
// The owner wants clean, beautiful walls, as they are on Street View. tests/unit/wear.test.js holds the ceilings.
const share = (value) => value.toFixed(3);

export const WEAR = {
  painted: { blotch: share(0.025), rain: share(0.02) },
  bare: { blotch: share(0.07), rain: share(0.06) },
  aged: { blotch: share(0.16), rain: share(0.12), lichen: share(0.16) },
};
