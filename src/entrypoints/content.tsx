import '../styles/content.css';
import ReactDOM from 'react-dom/client';
import { createShadowRootUi, defineContentScript } from '#imports';
import { ContentApp } from './content/content-app';

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*', 'file:///*'],
  cssInjectionMode: 'ui',
  async main(ctx) {
    const ui = await createShadowRootUi(ctx, {
      name: 'context2anki-root',
      position: 'overlay',
      anchor: 'body',
      onMount(container) {
        const app = document.createElement('div');
        container.append(app);
        const root = ReactDOM.createRoot(app);
        root.render(<ContentApp />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
      }
    });
    ui.mount();
  }
});
