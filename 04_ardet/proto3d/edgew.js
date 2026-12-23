// ЗАГЛУШКА (часть В собирается отдельно): W стоит впереди, лицом к идущему
export const STRIDE = 73;                                 // единиц земли на круг фазы (два шага) при полной силе бега
export const makeEdgeW = () => ({ on: false, said: false, x: 0, z: 0, yaw: 0, run: 0, ph: 0, stop: 0 });
export function edgeWStep(st, { dt, level, left, eye, yaw, frozen }) {
  if (!st.on && level >= 62) st.on = true;
  if (st.on && level < 45 && !frozen) { st.on = false; st.said = false; }
  if (st.on && !frozen) { st.x = eye[0] - Math.sin(yaw) * 48 + Math.cos(yaw) * 10; st.z = eye[1] + Math.cos(yaw) * 48 + Math.sin(yaw) * 10; st.yaw = Math.atan2(eye[0] - st.x, eye[1] - st.z); st.run = 1; st.ph += dt * 9; }
  if (frozen) { st.stop = 1; st.run = 0; }
  const say = st.on && !st.said && !frozen; if (say) st.said = true;
  return { on: st.on, x: st.x, z: st.z, yaw: st.yaw, run: st.run, ph: st.ph, stop: st.stop, say, gone: false };
}
