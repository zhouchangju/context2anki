import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  webExt: {
    // Keep extension settings between development restarts without changing the user's normal Chrome profile.
    chromiumArgs: ['--user-data-dir=.wxt/chrome-data']
  },
  manifest: {
    name: 'Context2Anki',
    description: 'Minimal English lookup and Anki capture for web reading.',
    permissions: ['storage'],
    host_permissions: [
      'https://dict.youdao.com/*',
      'https://api.deepseek.com/*',
      'http://127.0.0.1/*',
      'http://localhost/*'
    ],
    action: {
      default_title: 'Context2Anki'
    },
    options_ui: {
      page: 'options.html',
      open_in_tab: true
    },
    incognito: 'not_allowed',
    minimum_chrome_version: '120'
  }
});
