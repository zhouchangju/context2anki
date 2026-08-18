import { useEffect, useMemo, useState } from 'react';
import {
  ankiFieldDefinitions,
  inferAnkiFieldMap,
  isAllowedAnkiUrl,
  validateAnkiFieldMap
} from '../../domain/anki';
import { allowlistOrigins, toAllowlistHost } from '../../domain/allowlist';
import { aiProviders, getAiProvider } from '../../services/ai-providers';
import type {
  AiProviderId,
  AnkiFieldKey,
  AnkiMetadata,
  Settings
} from '../../domain/types';

type SafeSettings = Omit<Settings, 'apiKey' | 'azureTranslatorKey' | 'azureSpeechKey'> & {
  apiKeyConfigured: boolean;
  azureTranslatorKeyConfigured: boolean;
  azureSpeechKeyConfigured: boolean;
};
type BusyAction = 'save' | 'ai-test' | 'ai-clear' | 'azure-translator-clear' | 'azure-speech-clear' | 'anki-read' | 'anki-setup' | null;
type Status = { tone: 'success' | 'error' | 'info'; text: string };
type AnkiMetadataSnapshot = { ankiUrl: string; metadata: AnkiMetadata };
const createNewValue = '__context2anki_create_new__';

async function request<T>(message: unknown): Promise<T> {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) throw new Error(response?.error?.message ?? '请求失败。');
  return response.data as T;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function OptionsApp() {
  const [settings, setSettings] = useState<SafeSettings | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [azureTranslatorKey, setAzureTranslatorKey] = useState('');
  const [azureSpeechKey, setAzureSpeechKey] = useState('');
  const [savedAiProviderId, setSavedAiProviderId] = useState<AiProviderId | null>(null);
  const [savedModelId, setSavedModelId] = useState('');
  const [metadataSnapshot, setMetadataSnapshot] = useState<AnkiMetadataSnapshot | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [aiStatus, setAiStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState<BusyAction>(null);
  const [creatingDeck, setCreatingDeck] = useState(false);
  const [creatingModel, setCreatingModel] = useState(false);
  const [allowlistInput, setAllowlistInput] = useState('');
  const [allowlistStatus, setAllowlistStatus] = useState<Status | null>(null);
  const [allowlistOriginGranted, setAllowlistOriginGranted] = useState<boolean | null>(null);
  const [shortcutAssigned, setShortcutAssigned] = useState<boolean | null>(null);
  const [pendingAllowlistDomain, setPendingAllowlistDomain] = useState<string | null>(null);

  const loadSettings = () => {
    setStatus(null);
    void request<SafeSettings>({ type: 'GET_OPTIONS' })
      .then(value => {
        setSettings(value);
        setSavedAiProviderId(value.aiProviderId);
        setSavedModelId(value.modelId);
        void chrome.permissions.contains({ origins: [...allowlistOrigins] }).then(setAllowlistOriginGranted);
        // suggested_key is only auto-assigned on first install; reloading an
        // unpacked extension does not assign it, so surface a hint when empty.
        void chrome.commands.getAll().then(commands => {
          const action = commands.find(command => command.name === '_execute_action');
          setShortcutAssigned(Boolean(action?.shortcut));
        });
        const pendingDomain = new URLSearchParams(window.location.search).get('allowlistAdd');
        if (pendingDomain) {
          const normalized = toAllowlistHost(pendingDomain);
          if (normalized) {
            setAllowlistInput(normalized);
            setPendingAllowlistDomain(normalized);
          }
        }
      })
      .catch(error => setStatus({ tone: 'error', text: errorMessage(error, '无法读取设置。') }));
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const metadata = settings &&
    metadataSnapshot?.ankiUrl === settings.ankiUrl.trim()
    ? metadataSnapshot.metadata
    : null;
  const mappingErrors = useMemo(() => {
    if (!settings) return [];
    const knownFields = metadata?.modelName === settings.modelName && metadata.fieldNames.length > 0
      ? metadata.fieldNames
      : undefined;
    return validateAnkiFieldMap(settings.ankiFieldMap, knownFields);
  }, [metadata, settings]);

  if (!settings) {
    return (
      <main className="options-shell options-loading">
        <p className="eyebrow">Context2Anki</p>
        {status?.tone === 'error' ? (
          <>
            <p role="alert">{status.text}</p>
            <button type="button" onClick={loadSettings}>重试</button>
          </>
        ) : <p>正在读取设置…</p>}
      </main>
    );
  }

  const update = <K extends keyof SafeSettings>(key: K, value: SafeSettings[K]) => {
    setSettings(current => (current ? { ...current, [key]: value } : current));
  };

  const updateFieldMapping = (key: AnkiFieldKey, field: string) => {
    setSettings(current => current
      ? {
          ...current,
          ankiFieldMap: { ...current.ankiFieldMap, [key]: field }
        }
      : current);
  };

  const updateAnkiUrl = (value: string) => {
    update('ankiUrl', value);
    setMetadataSnapshot(null);
    setCreatingDeck(false);
    setCreatingModel(false);
  };

  const requestAiPermission = async (providerId: AiProviderId): Promise<boolean> => {
    if (providerId === 'deepseek') return true;
    const provider = getAiProvider(providerId);
    return chrome.permissions.request({ origins: [provider.permissionOrigin] });
  };

  const requestAzurePermission = async (): Promise<boolean> => {
    const origins = [
      settings.wordDictionaryId === 'wiktionary' && (settings.azureTranslatorKeyConfigured || azureTranslatorKey.trim())
        ? 'https://api.cognitive.microsofttranslator.com/*'
        : '',
      settings.pronunciationProvider === 'azure' && (settings.azureSpeechKeyConfigured || azureSpeechKey.trim())
        ? 'https://*.tts.speech.microsoft.com/*'
        : ''
    ].filter(Boolean);
    return origins.length === 0 || chrome.permissions.request({ origins });
  };

  const changeAiProvider = (providerId: AiProviderId) => {
    const provider = getAiProvider(providerId);
    setSettings(current => current
      ? { ...current, aiProviderId: providerId, modelId: provider.defaultModelId }
      : current);
    setApiKey('');
    setStatus(null);
    setAiStatus(null);
  };

  const save = async () => {
    if (!settings.modelId.trim()) {
      setStatus({ tone: 'error', text: '请填写模型 ID。' });
      return;
    }
    const providerChanged = savedAiProviderId !== null &&
      settings.aiProviderId !== savedAiProviderId;
    if (providerChanged && !apiKey.trim()) {
      setStatus({
        tone: 'error',
        text: `切换到 ${getAiProvider(settings.aiProviderId).name} 时需要填写新的 API Key。`
      });
      return;
    }
    if (!settings.deckName.trim() || !settings.modelName.trim()) {
      setStatus({ tone: 'error', text: '请选择目标牌组和 Note Type。' });
      return;
    }
    if (!isAllowedAnkiUrl(settings.ankiUrl)) {
      setStatus({
        tone: 'error',
        text: 'AnkiConnect 仅允许使用本机 http://127.0.0.1 或 http://localhost 地址。'
      });
      return;
    }
    if (mappingErrors.length > 0) {
      setStatus({ tone: 'error', text: mappingErrors[0] ?? 'Anki 字段映射无效。' });
      return;
    }
    setBusy('save');
    try {
      const permissionGranted = await requestAiPermission(settings.aiProviderId);
      if (!permissionGranted) {
        setStatus({
          tone: 'error',
          text: `未授权访问 ${getAiProvider(settings.aiProviderId).name}，设置没有保存。`
        });
        return;
      }
      const azurePermissionGranted = await requestAzurePermission();
      if (!azurePermissionGranted) {
        setStatus({ tone: 'error', text: '未授权访问 Azure，设置没有保存。' });
        return;
      }
      const next = await request<SafeSettings>({
        type: 'SAVE_OPTIONS',
        patch: {
          apiKey: apiKey.trim() || undefined,
          azureTranslatorKey: azureTranslatorKey.trim() || undefined,
          azureTranslatorRegion: settings.azureTranslatorRegion.trim(),
          azureSpeechKey: azureSpeechKey.trim() || undefined,
          azureSpeechRegion: settings.azureSpeechRegion.trim(),
          azureSpeechVoice: settings.azureSpeechVoice.trim(),
          aiProviderId: settings.aiProviderId,
          modelId: settings.modelId.trim(),
          wordDictionaryId: settings.wordDictionaryId,
          pronunciationProvider: settings.pronunciationProvider,
          ankiUrl: settings.ankiUrl.trim(),
          deckName: settings.deckName.trim(),
          modelName: settings.modelName.trim(),
          ankiFieldMap: settings.ankiFieldMap
        }
      });
      setSettings(next);
      setSavedAiProviderId(next.aiProviderId);
      setSavedModelId(next.modelId);
      setApiKey('');
      setAzureTranslatorKey('');
      setAzureSpeechKey('');
      setAiStatus(null);
      setStatus({ tone: 'success', text: '设置已保存。' });
    } catch (error) {
      setStatus({ tone: 'error', text: errorMessage(error, '保存失败。') });
    } finally {
      setBusy(null);
    }
  };

  const testAi = async () => {
    const hasUnsavedAiChanges = settings.aiProviderId !== savedAiProviderId ||
      settings.modelId.trim() !== savedModelId ||
      Boolean(apiKey.trim());
    if (hasUnsavedAiChanges) {
      setAiStatus({ tone: 'info', text: '请先保存 AI 模型设置，再测试连接。' });
      return;
    }
    setAiStatus(null);
    setBusy('ai-test');
    try {
      const permissionGranted = await requestAiPermission(settings.aiProviderId);
      if (!permissionGranted) {
        setAiStatus({
          tone: 'error',
          text: `未授权访问 ${getAiProvider(settings.aiProviderId).name}。`
        });
        return;
      }
      const result = await request<{ message: string }>({ type: 'TEST_AI' });
      setAiStatus({ tone: 'success', text: result.message });
    } catch (error) {
      setAiStatus({ tone: 'error', text: errorMessage(error, 'AI 模型测试失败。') });
    } finally {
      setBusy(null);
    }
  };

  const clearApiKey = async () => {
    setBusy('ai-clear');
    try {
      await request<SafeSettings>({ type: 'SAVE_OPTIONS', patch: { apiKey: null } });
      setSettings(current => current ? { ...current, apiKeyConfigured: false } : current);
      setApiKey('');
      setStatus({ tone: 'success', text: '已清除本机保存的 API Key。' });
    } catch (error) {
      setStatus({ tone: 'error', text: errorMessage(error, 'API Key 清除失败。') });
    } finally {
      setBusy(null);
    }
  };

  const clearAzureKey = async (kind: 'translator' | 'speech') => {
    const busyAction = kind === 'translator' ? 'azure-translator-clear' : 'azure-speech-clear';
    setBusy(busyAction);
    try {
      const next = await request<SafeSettings>({
        type: 'SAVE_OPTIONS',
        patch: kind === 'translator' ? { azureTranslatorKey: null } : { azureSpeechKey: null }
      });
      setSettings(next);
      if (kind === 'translator') setAzureTranslatorKey('');
      else setAzureSpeechKey('');
      setStatus({ tone: 'success', text: `已清除本机保存的 Azure ${kind === 'translator' ? 'Translator' : 'Speech'} Key。` });
    } catch (error) {
      setStatus({ tone: 'error', text: errorMessage(error, 'Azure Key 清除失败。') });
    } finally {
      setBusy(null);
    }
  };

  const ensureAllowlistPermission = (): Promise<boolean> => {
    // Must run synchronously off the click handler so Chrome treats it as a
    // user gesture; do not await anything before calling request().
    return chrome.permissions.request({ origins: [...allowlistOrigins] })
      .then(granted => {
        setAllowlistOriginGranted(granted);
        if (!granted) {
          setAllowlistStatus({ tone: 'error', text: '未授权，白名单无法在这些网站自动启用。' });
        }
        return granted;
      });
  };

  const addAllowlistDomain = async () => {
    const domain = toAllowlistHost(allowlistInput);
    if (!domain) {
      setAllowlistStatus({ tone: 'error', text: '请输入有效的网站域名，例如 reddit.com，或本机地址如 localhost。' });
      return;
    }
    if (settings && settings.allowlistDomains.includes(domain)) {
      setAllowlistStatus({ tone: 'info', text: `${domain} 已在白名单中。` });
      setAllowlistInput('');
      return;
    }
    // Request permission synchronously off the click before any other async work.
    if (!allowlistOriginGranted) {
      const granted = await ensureAllowlistPermission();
      if (!granted) return;
    }
    setBusy('save');
    try {
      const next = await request<SafeSettings>({
        type: 'SAVE_OPTIONS',
        patch: { allowlistDomains: [...(settings?.allowlistDomains ?? []), domain] }
      });
      setSettings(next);
      setAllowlistInput('');
      setPendingAllowlistDomain(null);
      setAllowlistStatus({ tone: 'success', text: `已将 ${domain} 加入白名单，进入该网站时会自动开启划词。` });
    } catch (error) {
      setAllowlistStatus({ tone: 'error', text: errorMessage(error, '加入白名单失败。') });
    } finally {
      setBusy(null);
    }
  };

  const removeAllowlistDomain = async (domain: string) => {
    if (!settings) return;
    setBusy('save');
    try {
      const next = await request<SafeSettings>({
        type: 'SAVE_OPTIONS',
        patch: { allowlistDomains: settings.allowlistDomains.filter(item => item !== domain) }
      });
      setSettings(next);
      setAllowlistStatus({ tone: 'info', text: `已将 ${domain} 从白名单移除。` });
    } catch (error) {
      setAllowlistStatus({ tone: 'error', text: errorMessage(error, '移除失败。') });
    } finally {
      setBusy(null);
    }
  };

  const readAnki = async (modelName = settings.modelName, preserveMapping = true) => {
    const requestedAnkiUrl = settings.ankiUrl.trim();
    if (!isAllowedAnkiUrl(requestedAnkiUrl)) {
      setStatus({
        tone: 'error',
        text: 'AnkiConnect 仅允许使用本机 http://127.0.0.1 或 http://localhost 地址。'
      });
      return null;
    }
    setBusy('anki-read');
    try {
      const result = await request<AnkiMetadata>({
        type: 'GET_ANKI_METADATA',
        ankiUrl: requestedAnkiUrl,
        modelName: modelName.trim()
      });
      setMetadataSnapshot({ ankiUrl: requestedAnkiUrl, metadata: result });
      setCreatingDeck(Boolean(settings.deckName) && !result.deckNames.includes(settings.deckName));
      setCreatingModel(Boolean(result.modelName) && !result.modelNames.includes(result.modelName));
      if (result.fieldNames.length > 0) {
        const fieldMap = inferAnkiFieldMap(
          result.fieldNames,
          preserveMapping ? settings.ankiFieldMap : undefined
        );
        setSettings(current => current ? { ...current, modelName: result.modelName, ankiFieldMap: fieldMap } : current);
      }
      setStatus({
        tone: 'success',
        text: result.fieldNames.length > 0
          ? `已读取 ${result.deckNames.length} 个牌组、${result.modelNames.length} 个 Note Type。`
          : `已连接 Anki；“${result.modelName || '未命名'}”尚不存在，可创建后再配置字段。`
      });
      return result;
    } catch (error) {
      setStatus({ tone: 'error', text: errorMessage(error, '无法读取 Anki。') });
      return null;
    } finally {
      setBusy(null);
    }
  };

  const selectDeck = (value: string) => {
    if (value === createNewValue) {
      setCreatingDeck(true);
      update('deckName', '');
      return;
    }
    setCreatingDeck(false);
    update('deckName', value);
  };

  const selectModel = (value: string) => {
    if (value === createNewValue) {
      setCreatingModel(true);
      update('modelName', '');
      return;
    }
    setCreatingModel(false);
    update('modelName', value);
    void readAnki(value, false);
  };

  const setupSelectedModel = async () => {
    if (!settings.deckName.trim() || !settings.modelName.trim()) {
      setStatus({ tone: 'error', text: '请先填写目标牌组和 Note Type。' });
      return;
    }
    if (!isAllowedAnkiUrl(settings.ankiUrl)) {
      setStatus({
        tone: 'error',
        text: 'AnkiConnect 仅允许使用本机 http://127.0.0.1 或 http://localhost 地址。'
      });
      return;
    }
    if (mappingErrors.length > 0) {
      setStatus({ tone: 'error', text: mappingErrors[0] ?? 'Anki 字段映射无效。' });
      return;
    }
    setBusy('anki-setup');
    try {
      const result = await request<{ message: string; metadata: AnkiMetadata }>({
        type: 'SETUP_ANKI',
        anki: {
          ankiUrl: settings.ankiUrl.trim(),
          deckName: settings.deckName.trim(),
          modelName: settings.modelName.trim(),
          ankiFieldMap: settings.ankiFieldMap
        }
      });
      setMetadataSnapshot({
        ankiUrl: settings.ankiUrl.trim(),
        metadata: result.metadata
      });
      setCreatingDeck(false);
      setCreatingModel(false);
      setStatus({
        tone: 'success',
        text: `${result.message} Note Type 含 ${result.metadata.fieldNames.length} 个字段。`
      });
    } catch (error) {
      setStatus({ tone: 'error', text: errorMessage(error, 'Anki 配置失败。') });
    } finally {
      setBusy(null);
    }
  };

  const renderMappingRow = (key: AnkiFieldKey) => {
    const definition = ankiFieldDefinitions.find(item => item.key === key);
    if (!definition) return null;
    const selectedField = settings.ankiFieldMap[key];
    const usedFields = new Set(
      Object.entries(settings.ankiFieldMap)
        .filter(([otherKey, field]) => otherKey !== key && field)
        .map(([, field]) => field)
    );
    return (
      <label className="mapping-row" key={key}>
        <span>
          <strong>{definition.label}</strong>
          {definition.required && <em>必填</em>}
          <small>{definition.description}</small>
        </span>
        <select
          value={selectedField}
          onChange={event => updateFieldMapping(key, event.target.value)}
        >
          <option value="">{definition.required ? '选择字段…' : '不保存'}</option>
          {metadata?.fieldNames.map(field => (
            <option
              value={field}
              key={field}
              disabled={usedFields.has(field) && field !== selectedField}
            >
              {field}
            </option>
          ))}
        </select>
      </label>
    );
  };

  const modelExists = metadata?.modelNames.includes(settings.modelName) ?? false;
  const currentFieldsLoaded = metadata?.modelName === settings.modelName && metadata.fieldNames.length > 0;
  const requiredKeys: AnkiFieldKey[] = ['text', 'meaning'];
  const optionalKeys = ankiFieldDefinitions
    .filter(definition => !definition.required)
    .map(definition => definition.key);
  const selectedAiProvider = getAiProvider(settings.aiProviderId);
  const apiKeyConfiguredForProvider = settings.apiKeyConfigured &&
    settings.aiProviderId === savedAiProviderId;

  return (
    <main className="options-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Context2Anki / Settings</p>
          <h1>把阅读现场，落进你的记忆系统。</h1>
          <p>仅保存你主动选中的英文与有限上下文。API Key 只保存在本机扩展存储，不会同步。</p>
        </div>
        <div className="hero-mark" aria-hidden="true">C<span>2</span>A</div>
      </header>

      <details className="setup-guide" open={!settings.apiKeyConfigured}>
        <summary>
          <span>3 分钟开始使用</span>
          <small>单词查词不需要 API Key；短语和句子的 AI 解析需要。AI 只会在你点击后发送选中文本和附近句子。</small>
        </summary>
        <div className="setup-steps">
          <div className="setup-step">
            <strong><span>1</span>准备 Anki</strong>
            <p>启动 Anki Desktop，并安装 <a href="https://ankiweb.net/shared/info/2055492159" target="_blank" rel="noreferrer">AnkiConnect</a>（插件代码：2055492159）。</p>
          </div>
          <div className="setup-step">
            <strong><span>2</span>连接并保存</strong>
            <p>先保存 AI 设置，再读取 Anki，选择牌组和 Note Type，最后点击底部的“保存设置”。</p>
          </div>
          <div className="setup-step">
            <strong><span>3</span>在网页中启用</strong>
            <p>打开英文网页，点击工具栏图标直到徽章显示 <code>ON</code>，再选中单词或短语。</p>
          </div>
        </div>
      </details>

      <section className="settings-card">
        <div className="section-heading">
          <span>01</span>
          <div>
            <h2>AI 模型</h2>
            <p>用于短语和句子的按需解析；一次只启用一个模型服务。</p>
          </div>
        </div>
        <div className="form-grid">
          <label>
            模型服务
            <select
              value={settings.aiProviderId}
              onChange={event => changeAiProvider(event.target.value as AiProviderId)}
            >
              {aiProviders.map(provider => (
                <option value={provider.id} key={provider.id}>{provider.name}</option>
              ))}
            </select>
          </label>
          <label>
            模型 ID
            <input
              value={settings.modelId}
              onChange={event => {
                update('modelId', event.target.value);
                setAiStatus(null);
              }}
              placeholder={selectedAiProvider.defaultModelId}
              autoComplete="off"
            />
            <small>可修改为该服务当前可用的其他模型 ID。</small>
          </label>
          <label>
            {selectedAiProvider.name} API Key
            {apiKeyConfiguredForProvider && <span className="configured">已配置</span>}
            <input
              type="password"
              value={apiKey}
              onChange={event => {
                setApiKey(event.target.value);
                setAiStatus(null);
              }}
              placeholder={apiKeyConfiguredForProvider ? '留空则保留当前 Key' : '请输入该服务的 API Key'}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="ai-actions">
          <button
            type="button"
            className="text-action"
            onClick={() => void testAi()}
            disabled={busy !== null}
          >
            {busy === 'ai-test' ? '正在测试…' : `测试 ${selectedAiProvider.name} 连接 →`}
          </button>
          {apiKeyConfiguredForProvider && (
            <button
              type="button"
              className="text-action danger-action"
              onClick={() => void clearApiKey()}
              disabled={busy !== null}
            >
              {busy === 'ai-clear' ? '正在清除…' : '清除 API Key'}
            </button>
          )}
        </div>
        {aiStatus && (
          <p className={`status ${aiStatus.tone}`} role="status">
            {aiStatus.text}
          </p>
        )}
      </section>

      <section className="settings-card">
        <div className="section-heading">
          <span>02</span>
          <div>
            <h2>词典、翻译与发音</h2>
            <p>单词查询只返回一个词典结果；中文翻译和发音服务可以分别配置。</p>
          </div>
        </div>
        <div className="form-grid">
          <label>
            默认词典
            <select
              value={settings.wordDictionaryId}
              onChange={event => update(
                'wordDictionaryId',
                event.target.value as Settings['wordDictionaryId']
              )}
            >
              <option value="youdao">有道词典</option>
              <option value="bing">必应词典</option>
              <option value="wiktionary">Wiktionary（开放英文释义）</option>
            </select>
            <small>保存后，新选择的单词会使用该词典。Wiktionary 负责英文释义；配置 Azure Translator 后会追加中文翻译。</small>
          </label>
          <label>
            Azure Translator Key
            {settings.azureTranslatorKeyConfigured && <span className="configured">已配置</span>}
            <input
              type="password"
              value={azureTranslatorKey}
              onChange={event => setAzureTranslatorKey(event.target.value)}
              placeholder={settings.azureTranslatorKeyConfigured ? '留空则保留当前 Key' : '可选：用于中文词典翻译'}
              autoComplete="off"
            />
            <small>只在选中单词时发送该单词；Key 只保存在本机扩展存储。</small>
          </label>
          <label>
            Azure Translator 区域
            <input
              value={settings.azureTranslatorRegion}
              onChange={event => update('azureTranslatorRegion', event.target.value)}
              placeholder="eastasia"
              autoComplete="off"
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            发音服务
            <select
              value={settings.pronunciationProvider}
              onChange={event => update('pronunciationProvider', event.target.value as Settings['pronunciationProvider'])}
            >
              <option value="azure">Azure Speech 神经语音</option>
              <option value="youdao">有道发音</option>
            </select>
            <small>Azure Speech 需要自己的 Speech Key；有道发音沿用当前有道音频端点。</small>
          </label>
          <label>
            Azure Speech Key
            {settings.azureSpeechKeyConfigured && <span className="configured">已配置</span>}
            <input
              type="password"
              value={azureSpeechKey}
              onChange={event => setAzureSpeechKey(event.target.value)}
              placeholder={settings.azureSpeechKeyConfigured ? '留空则保留当前 Key' : '可选：用于神经语音'}
              autoComplete="off"
            />
          </label>
          <label>
            Azure Speech 区域
            <input
              value={settings.azureSpeechRegion}
              onChange={event => update('azureSpeechRegion', event.target.value)}
              placeholder="eastasia"
              autoComplete="off"
            />
          </label>
          <label>
            神经语音
            <select
              value={settings.azureSpeechVoice}
              onChange={event => update('azureSpeechVoice', event.target.value)}
            >
              <option value="en-US-JennyNeural">Jenny（女声）</option>
              <option value="en-US-AriaNeural">Aria（女声）</option>
              <option value="en-US-GuyNeural">Guy（男声）</option>
              <option value="en-US-AvaNeural">Ava（女声）</option>
              <option value="en-US-AndrewNeural">Andrew（男声）</option>
            </select>
            <small>也可以在代码中替换为 Azure 当前区域支持的其他 Neural voice。</small>
          </label>
        </div>
        {(settings.azureTranslatorKeyConfigured || settings.azureSpeechKeyConfigured) && (
          <div className="ai-actions">
            {settings.azureTranslatorKeyConfigured && (
              <button
                type="button"
                className="text-action danger-action"
                onClick={() => void clearAzureKey('translator')}
                disabled={busy !== null}
              >
                {busy === 'azure-translator-clear' ? '正在清除…' : '清除 Translator Key'}
              </button>
            )}
            {settings.azureSpeechKeyConfigured && (
              <button
                type="button"
                className="text-action danger-action"
                onClick={() => void clearAzureKey('speech')}
                disabled={busy !== null}
              >
                {busy === 'azure-speech-clear' ? '正在清除…' : '清除 Speech Key'}
              </button>
            )}
          </div>
        )}
        <div className="provider-note">
          Azure Key、区域和语音选择只保存在本机，不会提交到仓库；Azure 服务的费用和配额由你自己的 Azure 资源承担。
        </div>
      </section>

      <section className="settings-card anki-card">
        <div className="section-heading">
          <span>03</span>
          <div>
            <h2>Anki 保存目标</h2>
            <p>先读取本机 Anki，再选择牌组和笔记类型。</p>
          </div>
        </div>

        <div className="connection-row">
          <label>
            AnkiConnect 地址
            <input
              value={settings.ankiUrl}
              onChange={event => updateAnkiUrl(event.target.value)}
              disabled={busy !== null}
            />
          </label>
          <button
            type="button"
            className="secondary compact"
            onClick={() => void readAnki()}
            disabled={busy !== null}
          >
            {busy === 'anki-read' ? '读取中…' : '读取 Anki'}
          </button>
        </div>

        {metadata && (
          <div className="connection-strip">
            <span className="status-dot" />
            AnkiConnect v{metadata.version}
            <i>{metadata.deckNames.length} 个牌组</i>
            <i>{metadata.modelNames.length} 个 Note Type</i>
          </div>
        )}

        <div className="form-grid anki-targets">
          <label>
            目标牌组
            <select
              value={creatingDeck ? createNewValue : settings.deckName}
              onChange={event => selectDeck(event.target.value)}
              disabled={!metadata || busy !== null}
            >
              <option value="" disabled>{metadata ? '请选择目标牌组' : '请先读取 Anki'}</option>
              {!metadata && settings.deckName && (
                <option value={settings.deckName}>{settings.deckName}</option>
              )}
              {metadata?.deckNames.map(deck => <option value={deck} key={deck}>{deck}</option>)}
              {metadata && <option value={createNewValue}>＋ 新建牌组…</option>}
            </select>
            {creatingDeck && (
              <input
                value={settings.deckName}
                onChange={event => update('deckName', event.target.value)}
                placeholder="输入新牌组名称"
                autoFocus
              />
            )}
            <small>从 Anki 牌组中选择；也可以新建牌组。</small>
          </label>
          <label>
            笔记类型（Note Type）
            <select
              value={creatingModel ? createNewValue : settings.modelName}
              onChange={event => selectModel(event.target.value)}
              disabled={!metadata || busy !== null}
            >
              <option value="" disabled>{metadata ? '请选择 Note Type' : '请先读取 Anki'}</option>
              {!metadata && settings.modelName && (
                <option value={settings.modelName}>{settings.modelName}</option>
              )}
              {metadata?.modelNames.map(model => <option value={model} key={model}>{model}</option>)}
              {metadata && <option value={createNewValue}>＋ 新建 Note Type…</option>}
            </select>
            {creatingModel && (
              <input
                value={settings.modelName}
                onChange={event => update('modelName', event.target.value)}
                placeholder="输入新 Note Type 名称"
                autoFocus
              />
            )}
            <small>卡片正反面模板由 Note Type 决定，不需要再单独选择某张卡片模板。</small>
          </label>
        </div>

        <div className="model-state">
          <strong>{modelExists ? '使用已有 Note Type' : '可创建新的 Note Type'}</strong>
          <span>
            {modelExists
              ? '扩展只读取并校验字段，不会修改已有卡片模板。'
              : '将按下方字段映射创建一套 Context2Anki 卡片模板。'}
          </span>
        </div>

        {currentFieldsLoaded ? (
          <div className="mapping-panel">
            <div className="mapping-heading">
              <div>
                <h3>字段映射</h3>
                <p>把 Context2Anki 生成的数据送到当前 Note Type 的对应字段。</p>
              </div>
              <span>{metadata.fieldNames.length} fields</span>
            </div>

            <div className="mapping-list">
              {requiredKeys.map(renderMappingRow)}
            </div>
            <details>
              <summary>可选字段 <span>发音、音频、上下文、来源与去重</span></summary>
              <div className="mapping-list optional">
                {optionalKeys.map(renderMappingRow)}
              </div>
            </details>

            {!settings.ankiFieldMap.uniqueKey && (
              <p className="mapping-note">
                未映射“去重标识”时仍可保存，但扩展无法识别完全相同的重复采集。
              </p>
            )}
            {mappingErrors.length > 0 && (
              <p className="mapping-error" role="alert">{mappingErrors[0]}</p>
            )}
          </div>
        ) : (
          <div className="mapping-empty">
            {metadata
              ? '当前 Note Type 尚无可读取字段。请选择已有 Note Type，或创建新的模板。'
              : '读取 Anki 后，这里会显示 Note Type 的字段映射。'}
          </div>
        )}

        <button
          type="button"
          className="secondary"
          onClick={() => void setupSelectedModel()}
          disabled={busy !== null || mappingErrors.length > 0}
        >
          {busy === 'anki-setup' ? '正在配置…' : '创建 / 校验所选 Note Type'}
        </button>
      </section>

      <section className="settings-card allowlist-card">
        <div className="section-heading">
          <span>04</span>
          <div>
            <h2>白名单网站与快捷键</h2>
            <p>让常用的网站自动开启划词，或用快捷键一键切换。</p>
          </div>
        </div>

        <div className="subsection">
          <h3 className="subsection-title">快捷键</h3>
          <div className="shortcut-row">
            <div>
              <span>默认 <code>Ctrl+Shift+D</code>（Mac 为 <code>⌃+Shift+D</code>），等效点击工具栏图标。可在 Chrome 快捷键设置页修改。</span>
              {shortcutAssigned === false && (
                <em className="shortcut-warning">快捷键尚未绑定，点右侧按钮前往设置并分配 <code>Ctrl+Shift+D</code>。</em>
              )}
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}
            >
              {shortcutAssigned === false ? '前往绑定' : '修改快捷键'}
            </button>
          </div>
        </div>

        <div className="subsection">
          <h3 className="subsection-title">白名单网站</h3>
          {allowlistOriginGranted === false && (
            <div className="provider-note">
              自动启用需要一次性授权扩展访问所有网站。授权后，只有白名单中的网站会自动开启，其他网站不受影响。
            </div>
          )}

          {pendingAllowlistDomain && !settings.allowlistDomains.includes(pendingAllowlistDomain) && (
            <div className="pending-allowlist">
              <div>
                <strong>来自右键菜单的添加请求</strong>
                <span>
                  将 <code>{pendingAllowlistDomain}</code> 加入白名单？首次会弹出授权框，确认即可。
                </span>
              </div>
              <button
                type="button"
                className="secondary"
                onClick={() => void addAllowlistDomain()}
                disabled={busy !== null}
              >
                {busy === 'save' ? '处理中…' : '确认加入'}
              </button>
            </div>
          )}

          <div className="allowlist-add">
            <input
              value={allowlistInput}
              onChange={event => {
                setAllowlistInput(event.target.value);
                setAllowlistStatus(null);
              }}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void addAllowlistDomain();
                }
              }}
              placeholder="输入域名，如 reddit.com"
              autoComplete="off"
            />
            <button
              type="button"
              className="secondary"
              onClick={() => void addAllowlistDomain()}
              disabled={busy !== null || !allowlistInput.trim()}
            >
              {busy === 'save' ? '处理中…' : '加入白名单'}
            </button>
          </div>
          <p className="allowlist-hint">输入主域名即可，所有子域名（如 www.、old.）都会自动匹配；本机地址（localhost、127.0.0.1）按精确主机匹配，适合本地 Web 应用。</p>

          {settings.allowlistDomains.length > 0 && (
            <ul className="allowlist-list">
              {settings.allowlistDomains.map(domain => (
                <li key={domain}>
                  <span>{domain}</span>
                  <button
                    type="button"
                    className="text-action danger-action"
                    onClick={() => void removeAllowlistDomain(domain)}
                    disabled={busy !== null}
                  >
                    移除
                  </button>
                </li>
              ))}
            </ul>
          )}

          {settings.allowlistDomains.length === 0 && allowlistOriginGranted !== false && (
            <p className="mapping-empty">还没有白名单网站。你也可以在任何页面右键「Context2Anki：将本站加入白名单」。</p>
          )}
        </div>

        {allowlistStatus && (
          <p className={`status ${allowlistStatus.tone}`} role="status">
            {allowlistStatus.text}
          </p>
        )}
      </section>

      <div className="save-bar">
        <div>
          <strong>配置只在点击保存后生效</strong>
          <span>后续采集会写入这里选定的牌组、Note Type 和字段。</span>
        </div>
        <button type="button" onClick={() => void save()} disabled={busy !== null}>
          {busy === 'save' ? '保存中…' : '保存设置'}
        </button>
      </div>

      {status && (
        <p className={`status ${status.tone}`} role="status">
          {status.text}
        </p>
      )}
    </main>
  );
}
