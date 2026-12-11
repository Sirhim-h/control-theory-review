const control = document.getElementById('routh-gain');
const output = document.getElementById('routh-gain-value');
const result = document.getElementById('routh-gain-result');

function updateRouthSigns() {
  const ticks = Number(control.value);
  output.textContent = (ticks / 10000).toFixed(4);
  if (ticks === 0) {
    result.textContent = 'K = 0 时有原点根，闭环不满足渐近稳定。';
  } else if (ticks < 336) {
    result.textContent = '首列 +、+、+、+、+ · 0 个右半平面根 · 渐近稳定';
  } else if (ticks === 336) {
    result.textContent = 's¹ 行为全零行 · 辅助多项式给出一对纯虚根 · 稳定边界';
  } else if (ticks === 400) {
    result.textContent = 's² 行首项为零，代入 ε→0⁺ · 首列 +、+、+、−、+ · 2 个右半平面根';
  } else {
    const signs = ticks < 400 ? '+、+、+、−、+' : '+、+、−、+、+';
    result.textContent = '首列 ' + signs + ' · 2 个右半平面根 · 不稳定';
  }
}

control.addEventListener('input', updateRouthSigns);
updateRouthSigns();
