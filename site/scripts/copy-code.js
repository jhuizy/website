document.querySelectorAll('.copy-button').forEach((button) => {
  button.addEventListener('click', async () => {
    const sample = button.closest('.code-sample');
    const code = sample?.querySelector('pre code');
    const status = sample?.querySelector('.copy-status');

    if (!code || !status) return;

    try {
      await navigator.clipboard.writeText(code.textContent.trimEnd());
      button.textContent = 'Copied';
      status.textContent = 'Code copied to clipboard.';
    } catch (error) {
      button.textContent = 'Try again';
      status.textContent = 'Copy failed. Select the code and copy it manually.';
    }

    window.setTimeout(() => {
      button.textContent = 'Copy';
      status.textContent = '';
    }, 1800);
  });
});
