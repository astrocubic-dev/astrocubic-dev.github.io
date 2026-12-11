(() => {
  const colors = ["red", "moon", "gold", "blue"];
  const key = "astrocubic-last-wordmark-color";
  let previous;
  try { previous = sessionStorage.getItem(key); } catch {}
  const choices = colors.filter(color => color !== previous);
  const color = choices[Math.floor(Math.random() * choices.length)];
  document.documentElement.dataset.wordmarkColor = color;
  try { sessionStorage.setItem(key, color); } catch {}
})();
