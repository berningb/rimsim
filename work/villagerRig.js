// Metres, Y up, facing +Z. Rest pivots are in model space.
// The head and arms follow the body. Both legs pivot directly under the root.
export const pivots = {
  villager: {
    body: [0, 0.62, 0],
    head: [0, 1.21, 0],
    armL: [0.328, 1.09, 0],
    armR: [-0.328, 1.09, 0],
    axe: [-0.339, 0.625, 0.011], // Right fist, axe asset centred on the grip.
    legL: [0.133, 0.62, 0],
    legR: [-0.133, 0.62, 0],
  },
};
