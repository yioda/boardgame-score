document.getElementById('players').addEventListener('click', event => {
  const button = event.target.closest('button[data-step]');
  if (!button) return;
  const input = button.closest('.entry').querySelector('.points');
  const value = input.valueAsNumber;
  const current = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  const next = Math.max(0, current + Number(button.dataset.step));
  if (Number.isSafeInteger(next)) input.value = next;
});

// Select all numeric content on focus so typing always replaces the value.
const selectAll = event => event.target.select();
document.addEventListener('focusin', event => {
  if (event.target.matches('input[type=number]')) selectAll(event);
});