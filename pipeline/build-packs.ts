import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { ContentPack, StageDefinition, WordEntry } from '../src/core/types';
import type { RawWordSeed } from './data/types';
import { ORIGINAL_READING_STAGE_1 } from './data/original-reading-stage1';
import { ORIGINAL_READING_STAGE_2 } from './data/original-reading-stage2';
import { EXAM_CORE_STAGE_1 } from './data/exam-core-stage1';
import { EXAM_CORE_STAGE_2 } from './data/exam-core-stage2';
import { loadCorpusDocuments, type CorpusDocument } from './corpus/registry';

interface ScenarioBlueprint {
  packId: string;
  scenarioId: string;
  scenarioName: string;
  scenarioTagline: string;
  description: string;
  version: string;
  stages: Array<{
    stageIndex: number;
    stageId: string;
    title: string;
    difficultyBand: string;
    readingMaterialNote: string;
    description: string;
    seeds: RawWordSeed[];
  }>;
}

const SCENARIO_BLUEPRINTS: ScenarioBlueprint[] = [
  {
    packId: 'pack-original-reading',
    scenarioId: 'original-reading',
    scenarioName: '原版阅读 · 文学与非虚构',
    scenarioTagline: '从叙事散文到深度思辨，读懂英文原版书的真实表达',
    description:
      '词条从公版文学经典与非虚构开放语料中提炼，按叙事与思辨难度带分级。每个词附带可折叠的真实出处原句。',
    version: '1.0.0',
    stages: [
      {
        stageIndex: 1,
        stageId: 'original-reading-s1',
        title: '第一阶段 · 叙事与情绪入门带',
        difficultyBand: 'B1–B2 叙事原版',
        readingMaterialNote: '语料来源：公版经典小说与散文（简·奥斯汀、柯南·道尔、梭罗等）',
        description: '聚焦原版叙事里高频出现的动作、神态、氛围与内心描写词，建立顺畅阅读感。',
        seeds: ORIGINAL_READING_STAGE_1,
      },
      {
        stageIndex: 2,
        stageId: 'original-reading-s2',
        title: '第二阶段 · 思辨与非虚构深度带',
        difficultyBand: 'B2–C1 思辨非虚构',
        readingMaterialNote: '语料来源：开放非虚构经典（穆勒《论自由》、达尔文、爱默生、奥勒留）',
        description: '进阶至长篇随笔、社科评论与深度非虚构的核心抽象形容词与精准动词。',
        seeds: ORIGINAL_READING_STAGE_2,
      },
    ],
  },
  {
    packId: 'pack-exam-core',
    scenarioId: 'exam-core',
    scenarioName: '学术备考 · 雅思/托福/六级',
    scenarioTagline: '覆盖学术阅读与逻辑论证高频核心词',
    description:
      '词条选自开放科学教材与公共政策/经济语料，注重实证论证、因果逻辑与精确表述。',
    version: '1.0.0',
    stages: [
      {
        stageIndex: 1,
        stageId: 'exam-core-s1',
        title: '第一阶段 · 学术核心词带',
        difficultyBand: 'B2 学术阅读',
        readingMaterialNote: '语料来源：OpenStax 科学、生态与经济学开放教材语料（CC BY 4.0）',
        description: '掌握科学方法、社会议题与数据描述中最常出现的基础学术词。',
        seeds: EXAM_CORE_STAGE_1,
      },
      {
        stageIndex: 2,
        stageId: 'exam-core-s2',
        title: '第二阶段 · 逻辑辨析与精密动词带',
        difficultyBand: 'C1 学术进阶',
        readingMaterialNote: '语料来源：学术论证、环境系统与公共治理开放文库（CC BY 4.0）',
        description: '打通驳斥、印证、外推、缓解、平衡等高阶学术逻辑词，拉升阅读与写作精度。',
        seeds: EXAM_CORE_STAGE_2,
      },
    ],
  },
];

function stableWordId(word: string): string {
  return `ws_${word.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTargetWord(sentence: string, word: string): boolean {
  const lower = word.toLowerCase();
  const stem = lower.endsWith('e') && lower.length >= 4 ? lower.slice(0, -1) : lower;
  const pattern = new RegExp(`\\b(${escapeRegex(lower)}|${escapeRegex(stem)}[a-z]{0,4})\\b`, 'i');
  return pattern.test(sentence);
}

function extractProgrammaticSource(
  seed: RawWordSeed,
  corpusDocs: Map<string, CorpusDocument>
): WordEntry['source'] {
  const doc = corpusDocs.get(seed.corpusId);
  if (!doc) {
    throw new Error(`[Pipeline] Unknown corpusId "${seed.corpusId}" for word "${seed.word}"`);
  }
  const matched = doc.paragraphs.find((p) => containsTargetWord(p, seed.word));
  if (!matched) {
    throw new Error(
      `[Pipeline] Programmatic corpus extraction failed: word "${seed.word}" not found in corpus "${seed.corpusId}"`
    );
  }
  return {
    sentence: matched,
    title: doc.meta.title,
    author: doc.meta.author,
    url: doc.meta.url,
    license: doc.meta.license,
  };
}

function runQualityChecks(pack: ContentPack): string[] {
  const warnings: string[] = [];
  const stageWordIds = new Set<string>();

  for (const stage of pack.stages) {
    if (stage.words.length !== 30) {
      throw new Error(
        `[QC] Stage "${stage.stageId}" must contain exactly 30 words, got ${stage.words.length}`
      );
    }
    for (const entry of stage.words) {
      if (stageWordIds.has(entry.wordId)) {
        throw new Error(`[QC] Duplicate wordId "${entry.wordId}" in pack "${pack.manifest.packId}"`);
      }
      stageWordIds.add(entry.wordId);

      if (!entry.phoneticUs.startsWith('/') || !entry.phoneticUk.startsWith('/')) {
        throw new Error(`[QC] Invalid IPA phonetic for "${entry.word}"`);
      }
      if (entry.examples.length < 1) {
        throw new Error(`[QC] Word "${entry.word}" must have at least 1 example sentence`);
      }
      for (const ex of entry.examples) {
        if (!containsTargetWord(ex.en, entry.word)) {
          throw new Error(
            `[QC] Example for "${entry.word}" does not contain the target word: "${ex.en}"`
          );
        }
      }
      if (entry.mnemonics.length < 1) {
        throw new Error(`[QC] Word "${entry.word}" must have at least 1 mnemonic`);
      }
      for (const m of entry.mnemonics) {
        if (m.style === 'sound' && /词源证明|源自拉丁/.test(m.text)) {
          throw new Error(`[QC] Sound mnemonic for "${entry.word}" falsely claims etymology`);
        }
      }
      if (!entry.source.sentence || !entry.source.url || !entry.source.title) {
        throw new Error(`[QC] Incomplete source provenance for "${entry.word}"`);
      }
    }
  }

  return warnings;
}

function synthesizeAudioWindows(pack: ContentPack, audioDir: string): { count: number; bytes: number } {
  fs.mkdirSync(audioDir, { recursive: true });
  const items: Array<{ text: string; outPath: string }> = [];

  for (const stage of pack.stages) {
    for (const entry of stage.words) {
      const wordFile = `${entry.wordId}.wav`;
      const wordPath = path.join(audioDir, wordFile);
      entry.audioUs = `audio/${wordFile}`;
      entry.audioUk = `audio/${wordFile}`;
      if (!fs.existsSync(wordPath)) {
        items.push({ text: entry.word, outPath: wordPath });
      }
      const ex0 = entry.examples[0];
      if (ex0) {
        const exFile = `${entry.wordId}_ex0.wav`;
        const exPath = path.join(audioDir, exFile);
        ex0.audioFile = `audio/${exFile}`;
        if (!fs.existsSync(exPath)) {
          items.push({ text: ex0.en, outPath: exPath });
        }
      }
    }
  }

  if (items.length > 0 && process.platform === 'win32') {
    const manifestJson = path.join(audioDir, '_tts_batch.json');
    fs.writeFileSync(manifestJson, JSON.stringify(items), 'utf-8');
    const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' }
if ($voices) {
  $synth.SelectVoice($voices[0].VoiceInfo.Name)
}
$synth.Rate = -1
$items = Get-Content -Raw -Encoding UTF8 '${manifestJson.replace(/'/g, "''")}' | ConvertFrom-Json
foreach ($item in $items) {
  $synth.SetOutputToWaveFile($item.outPath)
  $synth.Speak($item.text)
}
$synth.Dispose()
`;
    execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
      stdio: 'inherit',
    });
    fs.rmSync(manifestJson, { force: true });
  }

  let totalBytes = 0;
  let fileCount = 0;
  if (fs.existsSync(audioDir)) {
    for (const f of fs.readdirSync(audioDir)) {
      if (f.endsWith('.wav')) {
        totalBytes += fs.statSync(path.join(audioDir, f)).size;
        fileCount += 1;
      }
    }
  }
  return { count: fileCount, bytes: totalBytes };
}

function buildAllPacks() {
  const skipAudio = process.argv.includes('--skip-audio');
  const rootDir = process.cwd();
  const packsRoot = path.join(rootDir, 'packs');
  fs.mkdirSync(packsRoot, { recursive: true });

  const corpusDocs = loadCorpusDocuments();
  console.log(`[Pipeline] Loaded ${corpusDocs.size} open-corpus source documents.`);

  for (const bp of SCENARIO_BLUEPRINTS) {
    const stages: StageDefinition[] = bp.stages.map((stageBp) => {
      const words: WordEntry[] = stageBp.seeds.map((seed) => {
        const wordId = stableWordId(seed.word);
        return {
          wordId,
          word: seed.word,
          pos: seed.pos,
          phoneticUs: seed.phoneticUs,
          phoneticUk: seed.phoneticUk,
          meaningZh: seed.meaningZh,
          meaningShort: seed.meaningShort,
          syllables: seed.syllables,
          examples: seed.examples.map((ex, idx) => ({
            id: `${wordId}_ex${idx}`,
            en: ex.en,
            zh: ex.zh,
          })),
          mnemonics: seed.mnemonics,
          source: extractProgrammaticSource(seed, corpusDocs),
          confusables: seed.confusables,
          rootFamily: seed.rootFamily,
        };
      });

      return {
        stageIndex: stageBp.stageIndex,
        stageId: stageBp.stageId,
        title: stageBp.title,
        difficultyBand: stageBp.difficultyBand,
        readingMaterialNote: stageBp.readingMaterialNote,
        description: stageBp.description,
        words,
      };
    });

    const packDir = path.join(packsRoot, bp.scenarioId);
    fs.mkdirSync(packDir, { recursive: true });
    const audioDir = path.join(packDir, 'audio');

    const draftPack: ContentPack = {
      manifest: {
        packId: bp.packId,
        scenarioId: bp.scenarioId,
        scenarioName: bp.scenarioName,
        scenarioTagline: bp.scenarioTagline,
        description: bp.description,
        version: bp.version,
        createdAt: new Date().toISOString(),
        wordCount: stages.reduce((sum, s) => sum + s.words.length, 0),
        stageCount: stages.length,
        checksum: '',
        audioAvailable: false,
        audioSizeBytes: 0,
      },
      stages,
    };

    runQualityChecks(draftPack);

    if (!skipAudio) {
      const audioStats = synthesizeAudioWindows(draftPack, audioDir);
      draftPack.manifest.audioAvailable = audioStats.count > 0;
      draftPack.manifest.audioSizeBytes = audioStats.bytes;
      console.log(
        `[Pipeline] Synthesized ${audioStats.count} offline audio files for "${bp.scenarioId}" (${(
          audioStats.bytes /
          1024 /
          1024
        ).toFixed(2)} MB)`
      );
    }

    const stagesPayload = JSON.stringify(draftPack.stages);
    const checksum = crypto.createHash('sha256').update(stagesPayload, 'utf-8').digest('hex');
    draftPack.manifest.checksum = checksum;

    fs.writeFileSync(path.join(packDir, 'pack.json'), JSON.stringify(draftPack, null, 2), 'utf-8');
    fs.writeFileSync(
      path.join(packDir, 'manifest.json'),
      JSON.stringify(draftPack.manifest, null, 2),
      'utf-8'
    );

    console.log(
      `[Pipeline] Built pack "${bp.scenarioName}" v${bp.version} (${draftPack.manifest.wordCount} words, ${draftPack.manifest.stageCount} stages, sha256:${checksum.slice(0, 12)})`
    );
  }
}

buildAllPacks();
