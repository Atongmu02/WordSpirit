import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ContentPack,
  ExampleSentence,
  MnemonicEntry,
  StageDefinition,
  WordEntry,
} from '../src/core/types';

interface RawCet4Row {
  id: number;
  word: string;
  phonetic: string;
  translate: string;
  distortion: string;
  phrase: string;
  samples: string;
}

/**
 * Properly tokenizes MySQL INSERT VALUES (...) tuples handling escaped quotes and newlines.
 */
function parseSqlValuesLine(line: string): RawCet4Row | null {
  const marker = 'VALUES (';
  const start = line.indexOf(marker);
  if (start === -1) return null;

  let i = start + marker.length;
  const fields: string[] = [];

  while (i < line.length) {
    while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i++;
    if (i >= line.length || line[i] === ')') break;

    if (line[i] === "'") {
      i++; // skip opening quote
      let val = '';
      while (i < line.length) {
        const ch = line[i];
        if (ch === '\\' && i + 1 < line.length) {
          const next = line[i + 1];
          if (next === 'n') val += '\n';
          else if (next === 'r') val += '\r';
          else if (next === 't') val += '\t';
          else val += next;
          i += 2;
        } else if (ch === "'" && line[i + 1] === "'") {
          val += "'";
          i += 2;
        } else if (ch === "'") {
          i++; // closing quote
          break;
        } else {
          val += ch;
          i++;
        }
      }
      fields.push(val);
    } else {
      let val = '';
      while (i < line.length && line[i] !== ',' && line[i] !== ')') {
        val += line[i++];
      }
      fields.push(val.trim());
    }

    while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i++;
    if (line[i] === ',') i++;
    else if (line[i] === ')') break;
  }

  if (fields.length < 7) return null;
  return {
    id: Number(fields[0]),
    word: fields[1].trim(),
    phonetic: fields[2].trim(),
    translate: fields[3].trim(),
    distortion: fields[4].trim(),
    phrase: fields[5].trim(),
    samples: fields[6].trim(),
  };
}

function parsePhonetics(raw: string): { us: string; uk: string } {
  const ukMatch = raw.match(/英\s*[:：]?\s*\[([^\]]+)\]/);
  const usMatch = raw.match(/美\s*[:：]?\s*\[([^\]]+)\]/);
  const anyMatch = raw.match(/\[([^\]]+)\]/);

  const clean = (s?: string) => {
    if (!s) return '';
    const first = s.split(/[;,；]/)[0].trim();
    return first ? `/${first.replace(/^\/+|\/+$/g, '')}/` : '';
  };

  const uk = clean(ukMatch?.[1]) || clean(anyMatch?.[1]) || '/—/';
  const us = clean(usMatch?.[1]) || uk;
  return { us, uk };
}

function parseTranslation(raw: string): {
  pos: string;
  meaningZh: string;
  meaningShort: string;
} {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/人名/.test(l) && !/^\(?[A-Z][a-z]+\)/.test(l));

  const effective = lines.length > 0 ? lines : [raw.trim() || '（待补充释义）'];

  let pos = 'n.';
  const posMatch = effective[0].match(
    /^((?:n|v|vt|vi|adj|adv|prep|conj|pron|num|int|art|det|aux)\.(?:\s*\/\s*(?:n|v|vt|vi|adj|adv)\.)?)\s*/i
  );
  if (posMatch) {
    pos = posMatch[1].toLowerCase().replace(/^vt\.|^vi\./, 'v.');
  }

  const strippedLines = effective.map((l) =>
    l
      .replace(
        /^((?:n|v|vt|vi|adj|adv|prep|conj|pron|num|int|art|det|aux)\.(?:\s*\/\s*(?:n|v|vt|vi|adj|adv)\.)?)\s*/i,
        ''
      )
      .trim()
  );

  const meaningZh = strippedLines.slice(0, 2).join('；').slice(0, 90) || raw.slice(0, 60);

  // Extract 1-2 crisp short glosses for clean 4-choice buttons
  const firstGlosses = strippedLines[0]
    .replace(/（[^）]*）|\([^)]*\)|\[[^\]]*\]|<[^>]*>/g, '')
    .split(/[；;，,、]/)
    .map((s) => s.trim())
    .filter(Boolean);

  let meaningShort = firstGlosses.slice(0, 2).join('，');
  if (meaningShort.length > 18) {
    meaningShort = firstGlosses[0]?.slice(0, 18) || meaningShort.slice(0, 18);
  }
  if (!meaningShort) {
    meaningShort = meaningZh.slice(0, 16);
  }

  return { pos, meaningZh, meaningShort };
}

function parseSamples(
  raw: string,
  word: string,
  wordId: string,
  meaningShort: string
): { examples: ExampleSentence[]; sourceSentence: string; sourceDict: string } {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Array<{ en: string; zh: string; dict: string }> = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const en = lines[i];
    const zh = lines[i + 1];
    // English line should contain ASCII letters and no CJK; Chinese line should contain CJK
    const hasEn = /[A-Za-z]{3,}/.test(en) && !/[\u4e00-\u9fff]/.test(en);
    const hasZh = /[\u4e00-\u9fff]/.test(zh);
    if (hasEn && hasZh) {
      let dict = 'CET-4 精选例句';
      const next = lines[i + 2];
      if (next && (/^《.+》$/.test(next) || next === '精选例句' || /\.[a-z]{2,}/i.test(next))) {
        dict = next;
        i += 2;
      } else {
        i += 1;
      }
      parsed.push({ en, zh, dict });
    }
  }

  // Prefer natural, readable sentences (28..135 chars) from Oxford/Collins
  const ranked = [...parsed].sort((a, b) => {
    const score = (x: { en: string; dict: string }) => {
      let s = 0;
      if (/牛津|柯林斯/.test(x.dict)) s += 10;
      if (x.en.length >= 28 && x.en.length <= 125) s += 8;
      else if (x.en.length > 160) s -= 6;
      if (x.en.toLowerCase().includes(word.toLowerCase())) s += 5;
      return s;
    };
    return score(b) - score(a);
  });

  const topTwo = ranked.slice(0, 2);
  if (topTwo.length === 0) {
    const fallbackEn = `Pay attention to how "${word}" is used in CET-4 reading contexts.`;
    return {
      examples: [
        {
          id: `${wordId}_ex0`,
          en: fallbackEn,
          zh: `留意「${word}」（${meaningShort}）在四级阅读语境中的常见用法。`,
        },
      ],
      sourceSentence: fallbackEn,
      sourceDict: 'CET-4 Core Vocabulary',
    };
  }

  return {
    examples: topTwo.map((s, idx) => ({
      id: `${wordId}_ex${idx}`,
      en: s.en,
      zh: s.zh,
    })),
    sourceSentence: topTwo[0].en,
    sourceDict: topTwo[0].dict,
  };
}

function parseMnemonics(
  word: string,
  distortion: string,
  phraseRaw: string,
  meaningZh: string
): MnemonicEntry[] {
  const result: MnemonicEntry[] = [];

  // 1. Clean collocations from cet4_phrase
  const pLines = phraseRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const goodPhrases: string[] = [];
  const lowerWord = word.toLowerCase();
  for (let i = 0; i < pLines.length - 1 && goodPhrases.length < 3; i++) {
    const en = pLines[i];
    const zh = pLines[i + 1];
    if (
      /^[A-Za-z][A-Za-z\s'-]{2,40}$/.test(en) &&
      en.toLowerCase().includes(lowerWord) &&
      /[\u4e00-\u9fff]/.test(zh) &&
      !/标签|专辑|地址|第.+话/.test(zh)
    ) {
      const cleanZh = zh.split(/[;；]/).slice(0, 2).join(' / ');
      goodPhrases.push(`${en}（${cleanZh}）`);
      i += 1;
    }
  }
  if (goodPhrases.length > 0) {
    result.push({
      style: 'imagery',
      label: '高频搭配',
      text: `常见词组：${goodPhrases.join('；')}。把词放在固定短语里记更不容易忘。`,
    });
  }

  // 2. Word inflections / distortions
  const cleanDist = distortion.replace(/^\[|\]$/g, '').trim();
  if (cleanDist) {
    result.push({
      style: 'root',
      label: '词形变化',
      text: `常见变形：${cleanDist}。阅读中遇到这些屈折形式时都能快速认出原词。`,
    });
  }

  if (result.length === 0) {
    result.push({
      style: 'story',
      label: '语境速记',
      text: `先结合词性和核心义「${meaningZh.slice(0, 28)}」默读两遍发音，再看例句语境巩固。`,
    });
  }

  return result;
}

function splitSyllablesHeuristic(word: string): string[] {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length <= 4) return [clean];
  const parts = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/g);
  if (!parts || parts.length <= 1) {
    const mid = Math.ceil(clean.length / 2);
    return [clean.slice(0, mid), clean.slice(mid)];
  }
  // Merge trailing lone consonant chunk onto previous syllable
  const merged: string[] = [];
  for (const p of parts) {
    if (merged.length > 0 && !/[aeiouy]/.test(p)) {
      merged[merged.length - 1] += p;
    } else {
      merged.push(p);
    }
  }
  return merged;
}

function buildCet4Pack(sqlPath: string) {
  const rawSql = fs.readFileSync(sqlPath, 'utf-8');
  const lines = rawSql.split(/\r?\n/);

  const seen = new Set<string>();
  const rawEntries: WordEntry[] = [];

  for (const line of lines) {
    if (!line.startsWith('INSERT INTO')) continue;
    const row = parseSqlValuesLine(line);
    if (!row) continue;

    const cleanWord = row.word.trim();
    // Skip invalid or non-English noise tokens
    if (!/^[A-Za-z][A-Za-z'-]{1,28}$/.test(cleanWord)) continue;
    const key = cleanWord.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const wordId = `ws_${key.replace(/[^a-z0-9]+/g, '_')}`;
    const { us, uk } = parsePhonetics(row.phonetic);
    const { pos, meaningZh, meaningShort } = parseTranslation(row.translate);
    const { examples, sourceSentence, sourceDict } = parseSamples(
      row.samples,
      cleanWord,
      wordId,
      meaningShort
    );
    const mnemonics = parseMnemonics(cleanWord, row.distortion, row.phrase, meaningZh);

    rawEntries.push({
      wordId,
      word: cleanWord,
      pos,
      phoneticUs: us,
      phoneticUk: uk,
      meaningZh,
      meaningShort,
      syllables: splitSyllablesHeuristic(cleanWord),
      examples,
      mnemonics,
      source: {
        sentence: sourceSentence,
        title: `CET-4 核心词库（${sourceDict}）`,
        author: 'mihu915/cet4_dict',
        url: 'https://github.com/mihu915/cet4_dict',
        license: 'Open GitHub Dataset',
      },
    });
  }

  // Order progressively from shorter/everyday words to longer academic words,
  // preserving crisp alphabetical ordering within each length band for smooth study flow.
  rawEntries.sort((a, b) => {
    const lenBandA = Math.min(12, Math.max(4, a.word.length));
    const lenBandB = Math.min(12, Math.max(4, b.word.length));
    if (lenBandA !== lenBandB) return lenBandA - lenBandB;
    return a.word.toLowerCase().localeCompare(b.word.toLowerCase());
  });

  // Group into 30-word stages per WordSpirit PRD
  const STAGE_SIZE = 30;
  const stages: StageDefinition[] = [];
  const totalStages = Math.ceil(rawEntries.length / STAGE_SIZE);

  for (let s = 0; s < totalStages; s++) {
    const slice = rawEntries.slice(s * STAGE_SIZE, (s + 1) * STAGE_SIZE);
    if (slice.length === 0) continue;
    const stageIndex = s + 1;
    const band =
      stageIndex <= 45
        ? 'CET-4 基础高频带'
        : stageIndex <= 100
          ? 'CET-4 核心进阶带'
          : 'CET-4 高阶冲刺带';

    stages.push({
      stageIndex,
      stageId: `cet4-core-s${stageIndex}`,
      title: `第 ${stageIndex} 阶段 · 四级核心词带`,
      difficultyBand: band,
      readingMaterialNote: '语料来源：GitHub 开源四级词库（mihu915/cet4_dict，含牛津/柯林斯双语例句与搭配）',
      description: `包含 ${slice.length} 个大学英语四级核心词汇（${slice[0].word} ～ ${slice[slice.length - 1].word}）。`,
      words: slice,
    });
  }

  const pack: ContentPack = {
    manifest: {
      packId: 'pack-cet4-core',
      scenarioId: 'cet4-core',
      scenarioName: '大学英语四级 · CET-4 完整词库',
      scenarioTagline: `收录 ${rawEntries.length} 个四级核心词，按每阶段 30 词分为 ${stages.length} 个渐进阶段`,
      description:
        '导入自开源四级词库 mihu915/cet4_dict，涵盖英美双音标、精选双语例句、常见搭配与词形变化，完整适配 WordSpirit 双轨 FSRS 与阶段验收体系。',
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      wordCount: rawEntries.length,
      stageCount: stages.length,
      checksum: '',
      audioAvailable: false,
      audioSizeBytes: 0,
    },
    stages,
  };

  pack.manifest.checksum = crypto
    .createHash('sha256')
    .update(JSON.stringify(pack.stages), 'utf-8')
    .digest('hex');

  const outDir = path.resolve(process.cwd(), 'packs', 'cet4-core');
  fs.mkdirSync(outDir, { recursive: true });
  // Compact JSON keeps repo size lean (~4 MB instead of ~10 MB)
  fs.writeFileSync(path.join(outDir, 'pack.json'), JSON.stringify(pack), 'utf-8');
  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify(pack.manifest, null, 2),
    'utf-8'
  );

  const packBytes = fs.statSync(path.join(outDir, 'pack.json')).size;
  console.log(
    `[CET-4 Import] Built packs/cet4-core (${rawEntries.length} words, ${stages.length} stages, ${(
      packBytes /
      1024 /
      1024
    ).toFixed(2)} MB, sha256:${pack.manifest.checksum.slice(0, 12)})`
  );
}

const sqlArg =
  process.argv[2] ||
  'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\8480297e-2b42-4c15-80b6-7ecc67513c2b\\scratch\\cet4_dict\\wine_cet4_word.sql';
buildCet4Pack(sqlArg);
