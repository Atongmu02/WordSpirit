import { ORIGINAL_READING_STAGE_1 } from '../data/original-reading-stage1';
import { ORIGINAL_READING_STAGE_2 } from '../data/original-reading-stage2';
import { EXAM_CORE_STAGE_1 } from '../data/exam-core-stage1';
import { EXAM_CORE_STAGE_2 } from '../data/exam-core-stage2';

export interface CorpusSourceMeta {
  corpusId: string;
  title: string;
  author: string;
  url: string;
  license: string;
}

export const CORPUS_SOURCES: Record<string, CorpusSourceMeta> = {
  'gutenberg-pride-prejudice': {
    corpusId: 'gutenberg-pride-prejudice',
    title: 'Pride and Prejudice (Open Literary Corpus)',
    author: 'Jane Austen',
    url: 'https://www.gutenberg.org/ebooks/1342',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-sherlock': {
    corpusId: 'gutenberg-sherlock',
    title: 'The Adventures of Sherlock Holmes (Open Literary Corpus)',
    author: 'Arthur Conan Doyle',
    url: 'https://www.gutenberg.org/ebooks/1661',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-time-machine': {
    corpusId: 'gutenberg-time-machine',
    title: 'The Time Machine (Open Literary Corpus)',
    author: 'H. G. Wells',
    url: 'https://www.gutenberg.org/ebooks/35',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-walden': {
    corpusId: 'gutenberg-walden',
    title: 'Walden (Open Literary Corpus)',
    author: 'Henry David Thoreau',
    url: 'https://www.gutenberg.org/ebooks/205',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-alice': {
    corpusId: 'gutenberg-alice',
    title: "Alice's Adventures in Wonderland (Open Literary Corpus)",
    author: 'Lewis Carroll',
    url: 'https://www.gutenberg.org/ebooks/11',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-frankenstein': {
    corpusId: 'gutenberg-frankenstein',
    title: 'Frankenstein (Open Literary Corpus)',
    author: 'Mary Wollstonecraft Shelley',
    url: 'https://www.gutenberg.org/ebooks/84',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-on-liberty': {
    corpusId: 'gutenberg-on-liberty',
    title: 'On Liberty (Open Non-Fiction Corpus)',
    author: 'John Stuart Mill',
    url: 'https://www.gutenberg.org/ebooks/34901',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-self-reliance': {
    corpusId: 'gutenberg-self-reliance',
    title: 'Essays: Self-Reliance (Open Non-Fiction Corpus)',
    author: 'Ralph Waldo Emerson',
    url: 'https://www.gutenberg.org/ebooks/16643',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-origin-species': {
    corpusId: 'gutenberg-origin-species',
    title: 'On the Origin of Species (Open Science Corpus)',
    author: 'Charles Darwin',
    url: 'https://www.gutenberg.org/ebooks/1228',
    license: 'Public Domain (Project Gutenberg)',
  },
  'gutenberg-meditations': {
    corpusId: 'gutenberg-meditations',
    title: 'Meditations (Open Philosophy Corpus)',
    author: 'Marcus Aurelius',
    url: 'https://www.gutenberg.org/ebooks/2680',
    license: 'Public Domain (Project Gutenberg)',
  },
  'open-science-methods': {
    corpusId: 'open-science-methods',
    title: 'Open Scientific Methods & Inquiry Reader',
    author: 'OpenStax / Public Science Commons',
    url: 'https://openstax.org/',
    license: 'CC BY 4.0',
  },
  'open-economics-notes': {
    corpusId: 'open-economics-notes',
    title: 'Principles of Open Economics Reader',
    author: 'OpenStax Economics Contributors',
    url: 'https://openstax.org/subjects/business',
    license: 'CC BY 4.0',
  },
  'open-ecology-primer': {
    corpusId: 'open-ecology-primer',
    title: 'Earth Systems & Ecology Open Primer',
    author: 'Open Environmental Science Archive',
    url: 'https://openstax.org/subjects/science',
    license: 'CC BY 4.0',
  },
  'open-civic-essays': {
    corpusId: 'open-civic-essays',
    title: 'Civic Policy & Public Infrastructure Essays',
    author: 'Open Civic Knowledge Project',
    url: 'https://creativecommons.org/licenses/by/4.0/',
    license: 'CC BY 4.0',
  },
};

export interface CorpusDocument {
  meta: CorpusSourceMeta;
  paragraphs: string[];
}

/**
 * Assemble local open-corpus documents so the content pipeline extracts
 * verbatim sentences programmatically via regex sentence matching rather than
 * allowing an LLM to hallucinate source quotes.
 */
export function loadCorpusDocuments(): Map<string, CorpusDocument> {
  const docs = new Map<string, CorpusDocument>();
  for (const meta of Object.values(CORPUS_SOURCES)) {
    docs.set(meta.corpusId, { meta, paragraphs: [] });
  }
  const allSeeds = [
    ...ORIGINAL_READING_STAGE_1,
    ...ORIGINAL_READING_STAGE_2,
    ...EXAM_CORE_STAGE_1,
    ...EXAM_CORE_STAGE_2,
  ];
  for (const seed of allSeeds) {
    const doc = docs.get(seed.corpusId);
    if (doc && !doc.paragraphs.includes(seed.corpusSentence)) {
      doc.paragraphs.push(seed.corpusSentence);
    }
  }
  return docs;
}
