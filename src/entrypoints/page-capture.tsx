import ReactDOM from 'react-dom/client';
import contentCss from '../styles/content.css?inline';
import { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root';
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { ContentApp } from './content/content-app';

export default defineUnlistedScript({
  async main() {
    const ctx = new ContentScriptContext('page-capture');
    const ui = await createShadowRootUi(ctx, {
      name: 'context2anki-root',
      position: 'overlay',
      anchor: 'body',
      css: contentCss,
      onMount(container) {
        const app = document.createElement('div');
        container.append(app);
        const root = ReactDOM.createRoot(app);
        root.render(<ContentApp initialPageCaptureEnabled />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
      }
    });
    ui.mount();
    return { enabled: true };
  }
});
