export const parts = [
  "head",
  "torso",
  "armL",
  "armR",
  "handL",
  "handR",
  "legL",
  "legR",
  "footL",
  "footR",
];
export const coveredBy = {
  head: "helmet",
  torso: "chest",
  armL: "chest",
  armR: "chest",
  handL: "gloves",
  handR: "gloves",
  legL: "legs",
  legR: "legs",
  footL: "boots",
  footR: "boots",
};
export function protection(s, part) {
  return s.armor?.[coveredBy[part]] === true ? 0.5 : 0;
}
export function damage(s, part, amount) {
  if (!parts.includes(part) || !Number.isFinite(amount) || amount <= 0)
    return 0;
  const hp = bodyHealth(s);
  const loss = Math.min(
    hp[part],
    Math.ceil(amount * (1 - protection(s, part))),
  );
  hp[part] -= loss;
  return loss;
}
export function bodyHealth(s) {
  if (!s.health || typeof s.health !== "object" || Array.isArray(s.health))
    s.health = {};
  for (const k of parts) {
    const hp = s.health[k];
    if (!Number.isFinite(hp) || hp > 100 || hp < 0) s.health[k] = 100;
  }
  return s.health;
}
// A level-ground jump lands at about 7 m/s. Only hard landings cause injury.
export function land(s, impact) {
  if (!(impact > 8.8)) return false;
  const amount = Math.ceil((impact - 8.8) * 5);
  for (const side of ["L", "R"]) {
    damage(s, "foot" + side, amount);
    damage(s, "leg" + side, Math.floor(amount / 2));
  }
  return true;
}
export function recover(s) {
  const hp = bodyHealth(s);
  for (const key of parts) hp[key] = Math.min(100, hp[key] + 12);
}
export function mobility(hp) {
  if (!hp) return 1;
  return 0.55 + 0.45 * ((hp.footL + hp.footR + hp.legL + hp.legR) / 400);
}
