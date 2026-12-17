// World-space rest pivots in metres. Y up, +Z forward. L is +X.
// Tips parent to matching wings, ears to head. Other parts parent to body.
export const pivots = {
  bird: {
    body: [0, 0, 0],
    wingL: [0.13, 0.045, 0],
    wingR: [-0.13, 0.045, 0],
    tipL: [0.49, 0.055, -0.035],
    tipR: [-0.49, 0.055, -0.035],
    tail: [0, 0, -0.23],
    head: [0, 0.05, 0.17],
  },
  hare: {
    body: [0, 0.26, 0],
    hindL: [0.145, 0.245, -0.16],
    hindR: [-0.145, 0.245, -0.16],
    foreL: [0.105, 0.22, 0.18],
    foreR: [-0.105, 0.22, 0.18],
    tail: [0, 0.25, -0.34],
    head: [0, 0.32, 0.18],
    earL: [0.085, 0.485, 0.24],
    earR: [-0.085, 0.485, 0.24],
  },
};
