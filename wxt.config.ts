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
    icons: {
      '16': 'icon/context2anki-16.png',
      '32': 'icon/context2anki-32.png',
      '48': 'icon/context2anki-48.png',
      '128': 'icon/context2anki-128.png'
    },
    permissions: ['activeTab', 'scripting', 'storage', 'contextMenus'],
    host_permissions: [
      'https://dict.youdao.com/*',
      'https://cn.bing.com/*',
      'https://en.wiktionary.org/*',
      'https://api.deepseek.com/*',
      'http://127.0.0.1/*',
      'http://localhost/*'
    ],
    optional_host_permissions: [
      'http://*/*',
      'https://*/*',
      'https://api.cognitive.microsofttranslator.com/*',
      'https://*.tts.speech.microsoft.com/*',
      'https://api.openai.com/*',
      'https://api.moonshot.cn/*',
      'https://generativelanguage.googleapis.com/*'
    ],
    action: {
      default_title: 'Context2Anki',
      default_icon: {
        '16': 'icon/context2anki-16.png',
        '32': 'icon/context2anki-32.png',
        '48': 'icon/context2anki-48.png'
      }
    },
    commands: {
      _execute_action: {
        description: '开启/关闭本页划词（等效于点击工具栏图标）',
        suggested_key: {
          default: 'Ctrl+Shift+D',
          mac: 'Ctrl+Shift+D'
        }
      }
    },
    web_accessible_resources: [
      {
        resources: ['icon/context2anki-trigger-96.png'],
        matches: ['http://*/*', 'https://*/*', 'file:///*']
      }
    ],
    options_ui: {
      page: 'options.html',
      open_in_tab: true
    },
    incognito: 'not_allowed',
    minimum_chrome_version: '120'
  }
});
