import { useEffect, useState } from 'react';
import type { Settings } from '../../domain/types';

type SafeSettings = Omit<Settings, 'apiKey'> & { apiKeyConfigured: boolean };

async function request<T>(message: unknown): Promise<T> {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) throw new Error(response?.error?.message ?? '请求失败。');
  return response.data as T;
}

export function OptionsApp() {
  const [settings, setSettings] = useState<SafeSettings | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void request<SafeSettings>({ type: 'GET_OPTIONS' })
      .then(setSettings)
      .catch(error => setStatus(error instanceof Error ? error.message : '无法读取设置。'));
  }, []);

  if (!settings) return <main className="options-shell"><p>正在读取设置…</p></main>;

  const update = <K extends keyof SafeSettings>(key: K, value: SafeSettings[K]) => {
    setSettings(current => (current ? { ...current, [key]: value } : current));
  };

  const save = async () => {
    setBusy(true);
    try {
      const next = await request<SafeSettings>({
        type: 'SAVE_OPTIONS',
        patch: {
          apiKey,
          modelId: settings.modelId,
          ankiUrl: settings.ankiUrl,
          deckName: settings.deckName,
          modelName: settings.modelName
        }
      });
      setSettings(next);
      setApiKey('');
      setStatus('设置已保存。');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '保存失败。');
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (type: 'TEST_DEEPSEEK' | 'SETUP_ANKI') => {
    setBusy(true);
    try {
      const result = await request<{ message: string }>({ type });
      setStatus(result.message);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '操作失败。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="options-shell">
      <header>
        <p className="eyebrow">Context2Anki</p>
        <h1>最小设置</h1>
        <p>仅保存你主动选中的英文与有限上下文。API Key 只保存在本机扩展存储，不会同步。</p>
      </header>

      <section>
        <h2>DeepSeek</h2>
        <label>
          API Key {settings.apiKeyConfigured && <span className="configured">已配置</span>}
          <input
            type="password"
            value={apiKey}
            onChange={event => setApiKey(event.target.value)}
            placeholder={settings.apiKeyConfigured ? '留空则保留当前 Key' : 'sk-…'}
            autoComplete="off"
          />
        </label>
        <label>
          默认模型
          <select value={settings.modelId} onChange={event => update('modelId', event.target.value as Settings['modelId'])}>
            <option value="deepseek-v4-flash">DeepSeek V4 Flash</option>
            <option value="deepseek-v4-pro">DeepSeek V4 Pro</option>
          </select>
        </label>
      </section>

      <section>
        <h2>AnkiConnect</h2>
        <label>
          地址
          <input value={settings.ankiUrl} onChange={event => update('ankiUrl', event.target.value)} />
        </label>
        <label>
          目标牌组
          <input value={settings.deckName} onChange={event => update('deckName', event.target.value)} />
        </label>
        <label>
          Note Type
          <input value={settings.modelName} onChange={event => update('modelName', event.target.value)} />
        </label>
      </section>

      <div className="actions">
        <button type="button" onClick={() => void save()} disabled={busy}>保存设置</button>
        <button type="button" className="secondary" onClick={() => void runAction('TEST_DEEPSEEK')} disabled={busy}>测试 DeepSeek</button>
        <button type="button" className="secondary" onClick={() => void runAction('SETUP_ANKI')} disabled={busy}>创建 / 校验 Anki 模板</button>
      </div>
      {status && <p className="status" role="status">{status}</p>}
    </main>
  );
}
