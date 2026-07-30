import type { AnkiFieldKey, AnkiFieldMapping } from './types';

export function isAllowedAnkiUrl(value: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    return false;
  }
  return parsed.protocol === 'http:' &&
    ['127.0.0.1', 'localhost'].includes(parsed.hostname) &&
    !parsed.username &&
    !parsed.password;
}

export interface AnkiFieldDefinition {
  key: AnkiFieldKey;
  label: string;
  description: string;
  required: boolean;
  aliases: string[];
}

export const ankiFieldDefinitions: AnkiFieldDefinition[] = [
  {
    key: 'text',
    label: '原文',
    description: '选中的单词、短语或句子',
    required: true,
    aliases: ['Text', 'Front', 'Expression', 'Word', 'Sentence']
  },
  {
    key: 'meaning',
    label: '释义',
    description: '词典或 AI 生成的中文释义',
    required: true,
    aliases: ['Meaning', 'Back', 'Definition', 'Translation']
  },
  {
    key: 'pronunciation',
    label: '发音',
    description: '单词的美式音标',
    required: false,
    aliases: ['Pronunciation', 'Reading', 'IPA']
  },
  {
    key: 'audio',
    label: '音频',
    description: '保存到 Anki 媒体库的发音',
    required: false,
    aliases: ['Audio', 'Sound']
  },
  {
    key: 'notes',
    label: '学习笔记',
    description: '最多三条学习提示',
    required: false,
    aliases: ['Notes', 'Note', 'Extra', 'ExtraInfo']
  },
  {
    key: 'context',
    label: '上下文',
    description: '选区所在句子',
    required: false,
    aliases: ['Context', 'Sentence', 'Example']
  },
  {
    key: 'sourceTitle',
    label: '来源标题',
    description: '网页标题',
    required: false,
    aliases: ['SourceTitle', 'Title']
  },
  {
    key: 'sourceUrl',
    label: '来源链接',
    description: '网页地址',
    required: false,
    aliases: ['SourceUrl', 'Url', 'URL']
  },
  {
    key: 'capturedAt',
    label: '采集时间',
    description: '保存笔记时的 ISO 时间',
    required: false,
    aliases: ['CapturedAt', 'CreatedAt', 'Date']
  },
  {
    key: 'uniqueKey',
    label: '去重标识',
    description: '用于识别相同原文和上下文',
    required: false,
    aliases: ['UniqueKey', 'Id', 'ID']
  }
];

export function inferAnkiFieldMap(
  fieldNames: string[],
  previous?: Partial<AnkiFieldMapping>
): AnkiFieldMapping {
  const available = new Map(fieldNames.map(field => [field.toLocaleLowerCase(), field]));
  const used = new Set<string>();
  const inferred = {} as AnkiFieldMapping;

  for (const definition of ankiFieldDefinitions) {
    const previousField = previous?.[definition.key];
    if (previousField === '') {
      inferred[definition.key] = '';
      continue;
    }
    if (previousField && fieldNames.includes(previousField) && !used.has(previousField)) {
      inferred[definition.key] = previousField;
      used.add(previousField);
      continue;
    }
    const match = definition.aliases
      .map(alias => available.get(alias.toLocaleLowerCase()))
      .find(field => field && !used.has(field));
    inferred[definition.key] = match ?? '';
    if (match) used.add(match);
  }

  return inferred;
}

export function validateAnkiFieldMap(
  mapping: AnkiFieldMapping,
  fieldNames?: string[]
): string[] {
  const errors: string[] = [];
  const mappedFields = new Map<string, AnkiFieldKey>();

  for (const definition of ankiFieldDefinitions) {
    const field = mapping[definition.key].trim();
    if (definition.required && !field) {
      errors.push(`“${definition.label}”必须映射到一个 Anki 字段。`);
      continue;
    }
    if (!field) continue;
    if (fieldNames && !fieldNames.includes(field)) {
      errors.push(`字段“${field}”不在当前 Note Type 中。`);
    }
    const existing = mappedFields.get(field);
    if (existing) {
      const existingLabel = ankiFieldDefinitions.find(item => item.key === existing)?.label ?? existing;
      errors.push(`“${existingLabel}”和“${definition.label}”不能映射到同一个字段“${field}”。`);
    } else {
      mappedFields.set(field, definition.key);
    }
  }

  return errors;
}
