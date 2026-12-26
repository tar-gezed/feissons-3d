// House on the slope below the road (BD TOPO 216586885 and 6886): u along its north side to the east, v towards the valley, from the north-west corner of its
// roof on the orthophotograph. Its ground floor opens on a slab under the great deck.
export const deckChaletAt = (u, v) => [-180.04 + 0.9626 * u - 0.271 * v, -75.04 + 0.271 * u + 0.9626 * v];
/** Deck and slab under it. */
export const DECK = 67.78, SLAB = 64.6;

export const deckChaletEdits = [
  { area: [[0.5, 7.4], [12.1, 7.4], [12.1, 11.15], [0.5, 11.15]].map(([u, v]) => deckChaletAt(u, v)), level: () => SLAB - 0.1, feather: 0.5 },
];
export const deckChaletPatches = [["deckChalet", [-184, -70, -166, -58], 0.25]];
