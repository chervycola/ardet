// Модули мира игры при загрузке берут со страницы игры её холст и окна. Здесь страницы игры нет:
// вместо ненайденного отдаётся пустой холст вне листа (у него есть и стиль, и getContext).
// Должен исполниться раньше модулей игры — поэтому импортируется в main.js первым.
// Кроме тех, чьё отсутствие — само сведение: веки пробуждения игры (ui/liaison.js ждёт с ответом, пока они есть).
const real = document.getElementById.bind(document);
const spare = new Map();
const ABSENT = new Set(['wakelids']);
document.getElementById = id => {
  const el = real(id);
  if (el || ABSENT.has(id)) return el;
  if (!spare.has(id)) spare.set(id, document.createElement('canvas'));
  return spare.get(id);
};
export const SHIM = true;
