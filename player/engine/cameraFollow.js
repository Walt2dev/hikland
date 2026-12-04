// Utilidades de camara: amortiguacion angular con zona muerta.
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function dampAngle(current, target, dt, rate, deadzone = 0.03) {
  const diff = wrapAngle(target - current);
  if (Math.abs(diff) <= deadzone) return current;
  const k = 1 - Math.exp(-Math.max(0, rate) * Math.max(0, dt));
  return current + diff * k;
}
