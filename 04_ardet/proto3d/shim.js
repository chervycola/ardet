// Модули мира игры при загрузке берут со страницы игры её холст и окна. Здесь страницы игры нет:
// вместо ненайденного отдаётся пустой холст вне листа (у него есть и стиль, и getContext).
// Должен исполниться раньше модулей игры — поэтому импортируется в main.js первым.
const real = document.getElementById.bind(document);
const spare = new Map();
document.getElementById = id => {
  const el = real(id);
  if (el) return el;
  if (!spare.has(id)) spare.set(id, document.createElement('canvas'));
  return spare.get(id);
};
export const SHIM = true;
