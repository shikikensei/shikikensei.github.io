/*
 * 表示モードの切り替え。head で同期的に読み込み、描画の前に保存済みの選択を反映する。
 * <select data-theme-select> があれば操作欄として使う。選択は全ツールで共有する。
 */
(() => {
  const KEY = 'shiki:theme';
  const MODES = ['light', 'dark'];

  const load = () => {
    try {
      const mode = localStorage.getItem(KEY);
      return MODES.includes(mode) ? mode : 'auto';
    } catch {
      return 'auto';
    }
  };
  const save = (mode) => {
    try {
      if (mode === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, mode);
    } catch {
      // 保存できない設定のブラウザでは、このページを開いている間だけ反映する。
    }
  };
  const apply = (mode) => {
    if (mode === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = mode;
  };

  apply(load());
  document.addEventListener('DOMContentLoaded', () => {
    for (const select of document.querySelectorAll('select[data-theme-select]')) {
      select.value = load();
      select.addEventListener('change', () => {
        save(select.value);
        apply(select.value);
      });
    }
  });
})();
