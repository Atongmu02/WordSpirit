import type { MnemonicStyle } from '../../src/core/types';

export interface RawWordSeed {
  word: string;
  pos: string;
  phoneticUs: string;
  phoneticUk: string;
  meaningZh: string;
  meaningShort: string;
  syllables: string[];
  examples: Array<{ en: string; zh: string }>;
  mnemonics: Array<{ style: MnemonicStyle; label: string; text: string }>;
  confusables?: string[];
  rootFamily?: {
    root: string;
    meaning: string;
    relatedWords: Array<{ word: string; zh: string }>;
  };
  corpusId: string;
  corpusSentence: string; // Stored in corpus registry, extracted programmatically by pipeline
}
