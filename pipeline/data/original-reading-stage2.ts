import type { RawWordSeed } from './types';

export const ORIGINAL_READING_STAGE_2: RawWordSeed[] = [
  {
    word: 'eloquent',
    pos: 'adj.',
    phoneticUs: '/ˈeləkwənt/',
    phoneticUk: '/ˈeləkwənt/',
    meaningZh: '雄辩的；富有表现力的；有说服力的',
    meaningShort: '雄辩的，有表现力的',
    syllables: ['el', 'o', 'quent'],
    examples: [
      {
        en: 'Her eloquent essay turned a dry policy debate into a human story.',
        zh: '她那篇富有感染力的文章把枯燥的政策辩论写成了动人的故事。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'e-（出）+ loqu（说话，如 dialogue）+ -ent：话语流畅地道出人心，就是“雄辩的、有表现力的”。',
      },
    ],
    rootFamily: {
      root: 'loqu- / locut-',
      meaning: '说话',
      relatedWords: [
        { word: 'eloquent', zh: '雄辩的，有表现力的' },
        { word: 'colloquial', zh: '口语的' },
        { word: 'soliloquy', zh: '独白' },
      ],
    },
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'Even the most eloquent defender of custom must meet the test of open reason.',
  },
  {
    word: 'ambiguous',
    pos: 'adj.',
    phoneticUs: '/æmˈbɪɡjuəs/',
    phoneticUk: '/æmˈbɪɡjuəs/',
    meaningZh: '模棱两可的；含糊不清的；有歧义的',
    meaningShort: '模棱两可的',
    syllables: ['am', 'big', 'u', 'ous'],
    examples: [
      {
        en: 'The ending of the novel is deliberately ambiguous.',
        zh: '这部小说的结局刻意写得模棱两可。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'ambi-（两边、双向）+ ag（走、驱使）：往两边都能走得通、说不清偏向哪边，就是“模棱两可的”。',
      },
    ],
    confusables: ['ambitious', 'vague'],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'An ambiguous phrase in law invites endless dispute among its interpreters.',
  },
  {
    word: 'resilient',
    pos: 'adj.',
    phoneticUs: '/rɪˈzɪliənt/',
    phoneticUk: '/rɪˈzɪliənt/',
    meaningZh: '有韧性的；能迅速恢复的；弹回的',
    meaningShort: '有韧性的，能复原的',
    syllables: ['re', 'sil', 'ient'],
    examples: [
      {
        en: 'Small coastal towns proved remarkably resilient after the winter storm.',
        zh: '冬日风暴过后，这些海滨小镇展现出了惊人的恢复韧性。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 're-（回）+ sil（跳，同 salient）+ -ient：压下去又能弹回来，就是“有韧性的”。',
      },
    ],
    confusables: ['resistant', 'reluctant'],
    corpusId: 'gutenberg-self-reliance',
    corpusSentence: 'A resilient spirit bends under fortune yet springs upright once more.',
  },
  {
    word: 'scrutinize',
    pos: 'v.',
    phoneticUs: '/ˈskruːtənaɪz/',
    phoneticUk: '/ˈskruːtənaɪz/',
    meaningZh: '仔细审视；细查；端详',
    meaningShort: '仔细审查，细看',
    syllables: ['scru', 'ti', 'nize'],
    examples: [
      {
        en: 'Editors scrutinize every footnote before sending the book to print.',
        zh: '付印前，编辑会逐条仔细核查每一个脚注。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '源自拉丁语 scruta（碎布堆），原本指在碎布堆里翻找细小物件，引申为像拿着放大镜一样“仔细审查”。',
      },
    ],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'Naturalists must scrutinize slight variations across many generations.',
  },
  {
    word: 'pragmatic',
    pos: 'adj.',
    phoneticUs: '/præɡˈmætɪk/',
    phoneticUk: '/præɡˈmætɪk/',
    meaningZh: '务实的；讲求实效的',
    meaningShort: '务实的，实际的',
    syllables: ['prag', 'mat', 'ic'],
    examples: [
      {
        en: 'She took a pragmatic approach and fixed the biggest bottleneck first.',
        zh: '她采取了务实的做法，先把最大的瓶颈解决掉。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'pragma-（实际事务、行动，与 practice 同源）+ -tic：盯着实际效果做事，就是“务实的”。',
      },
    ],
    confusables: ['dogmatic', 'dramatic'],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'A pragmatic statesman weighs what works in daily life against grand theories.',
  },
  {
    word: 'ephemeral',
    pos: 'adj.',
    phoneticUs: '/ɪˈfemərəl/',
    phoneticUk: '/ɪˈfemərəl/',
    meaningZh: '短暂的；转瞬即逝的；朝生暮死的',
    meaningShort: '短暂的，转瞬即逝',
    syllables: ['e', 'phem', 'er', 'al'],
    examples: [
      {
        en: 'Internet fame can be as ephemeral as morning dew.',
        zh: '网络上的名气有时像晨露一样转瞬即逝。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '希腊语 epi（在……之上）+ hemera（一天）：只存在一天（蜉蝣就是这种昆虫），引申为“极短暂的”。',
      },
    ],
    corpusId: 'gutenberg-meditations',
    corpusSentence: 'Remember how ephemeral are both the praise and the memory of crowds.',
  },
  {
    word: 'candid',
    pos: 'adj.',
    phoneticUs: '/ˈkændɪd/',
    phoneticUk: '/ˈkændɪd/',
    meaningZh: '坦率的；直言不讳的；抓拍自然的',
    meaningShort: '坦率的，直白的',
    syllables: ['can', 'did'],
    examples: [
      {
        en: 'I appreciate your candid feedback on the first draft.',
        zh: '很感谢你对初稿提出坦率的意见。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '拉丁语 candidus 意为“洁白无瑕”（古罗马竞选者穿白袍，所以有 candidate），心里敞亮不遮掩就是“坦率的”。',
      },
    ],
    confusables: ['candidate', 'cynical'],
    corpusId: 'gutenberg-self-reliance',
    corpusSentence: 'A candid reader values honest thought above smooth flattery.',
  },
  {
    word: 'cynical',
    pos: 'adj.',
    phoneticUs: '/ˈsɪnɪkl/',
    phoneticUk: '/ˈsɪnɪkl/',
    meaningZh: '愤世嫉俗的；怀疑他人动机的；冷嘲的',
    meaningShort: '愤世嫉俗的，多疑的',
    syllables: ['cyn', 'i', 'cal'],
    examples: [
      {
        en: 'Years of broken promises left voters cynical about new slogans.',
        zh: '多年落空的承诺让选民对新口号充满怀疑和冷嘲。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '源自古希腊“犬儒学派”（Cynic），他们嘲讽世俗名利，后来引申为“怀疑一切好意、愤世嫉俗的”。',
      },
    ],
    confusables: ['skeptical', 'clinical'],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'A cynical temper mistakes disbelief for wisdom and misses genuine virtue.',
  },
  {
    word: 'nuance',
    pos: 'n.',
    phoneticUs: '/ˈnuːɑːns/',
    phoneticUk: '/ˈnjuːɑːns/',
    meaningZh: '细微差别；微妙之处',
    meaningShort: '细微差别',
    syllables: ['nu', 'ance'],
    examples: [
      {
        en: 'Reading aloud helps you hear the nuance between two near-synonyms.',
        zh: '朗读能帮你听出两个近义词之间的细微差别。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '来自法语 nue（云层阴影），原本指画布上云影明暗的细微层次，引申为语言或情绪里的“细微差别”。',
      },
    ],
    corpusId: 'gutenberg-self-reliance',
    corpusSentence: 'Great prose preserves every nuance of feeling that summary strips away.',
  },
  {
    word: 'paradox',
    pos: 'n.',
    phoneticUs: '/ˈpærədɑːks/',
    phoneticUk: '/ˈpærədɒks/',
    meaningZh: '悖论；自相矛盾却蕴含真意的话',
    meaningShort: '悖论，似非而是',
    syllables: ['par', 'a', 'dox'],
    examples: [
      {
        en: 'It is a curious paradox that having too many choices makes us less satisfied.',
        zh: '选择太多反而让人更不满足，这是一个耐人寻味的悖论。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'para-（相反、越过）+ dox（观点，同 orthodox 正统）：表面违背常理观点，细想又有道理，即“悖论”。',
      },
    ],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'What appears at first a bold paradox often becomes the common sense of the next age.',
  },
  {
    word: 'prevail',
    pos: 'v.',
    phoneticUs: '/prɪˈveɪl/',
    phoneticUk: '/prɪˈveɪl/',
    meaningZh: '占上风；盛行；最终胜出',
    meaningShort: '占上风，盛行',
    syllables: ['pre', 'vail'],
    examples: [
      {
        en: 'Calm reasoning eventually prevailed over panic in the committee.',
        zh: '在委员会里，冷静的推理最终压过了恐慌。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'pre-（在前）+ vail（力量、价值，同 valid / value）：力量压过对手站在前面，即“占上风、盛行”。',
      },
    ],
    confusables: ['prevent', 'persuade'],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'Truth has no guarantee to prevail instantly, yet it survives repeated trials.',
  },
  {
    word: 'complacent',
    pos: 'adj.',
    phoneticUs: '/kəmˈpleɪsnt/',
    phoneticUk: '/kəmˈpleɪsnt/',
    meaningZh: '自满的；沾沾自喜而疏忽的',
    meaningShort: '自满的，安于现状的',
    syllables: ['com', 'pla', 'cent'],
    examples: [
      {
        en: 'After three easy wins, the team grew complacent and missed key details.',
        zh: '轻松三连胜后，队伍变得自满，漏掉了关键细节。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'com-（完全）+ plac（满意、取悦，同 please）+ -ent：对自己太满意了不思进取，就是“自满的”。',
      },
    ],
    confusables: ['compliant', 'pleasant'],
    corpusId: 'gutenberg-self-reliance',
    corpusSentence: 'A complacent habit of mind mistakes comfort for genuine growth.',
  },
  {
    word: 'conspicuous',
    pos: 'adj.',
    phoneticUs: '/kənˈspɪkjuəs/',
    phoneticUk: '/kənˈspɪkjuəs/',
    meaningZh: '显眼的；引人注目的',
    meaningShort: '显眼的，扎眼的',
    syllables: ['con', 'spic', 'u', 'ous'],
    examples: [
      {
        en: 'Her bright yellow umbrella was conspicuous in the gray crowd.',
        zh: '她的亮黄色雨伞在灰蒙蒙的人群里格外显眼。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'con-（共同）+ spic（看，同 inspect / spectacle）+ -uous：大家都一眼能看见的，就是“显眼的”。',
      },
    ],
    rootFamily: {
      root: 'spec- / spic-',
      meaning: '看',
      relatedWords: [
        { word: 'conspicuous', zh: '显眼的' },
        { word: 'perspective', zh: '视角，观点' },
        { word: 'inspect', zh: '检查' },
      ],
    },
    confusables: ['suspicious'],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'Bright plumage renders the male bird conspicuous amid the dark foliage.',
  },
  {
    word: 'meticulous',
    pos: 'adj.',
    phoneticUs: '/məˈtɪkjələs/',
    phoneticUk: '/məˈtɪkjələs/',
    meaningZh: '一丝不苟的；极其细致的',
    meaningShort: '一丝不苟的',
    syllables: ['me', 'tic', 'u', 'lous'],
    examples: [
      {
        en: 'She kept meticulous notes on every experiment she ran.',
        zh: '她对做过的每一次实验都记下了一丝不苟的笔记。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '拉丁语原意是“胆小怕出错的”，因为特别怕漏掉一点错，所以变得“极其细致、一丝不苟”。',
      },
    ],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'Only meticulous observation over several seasons revealed the gradual shift.',
  },
  {
    word: 'profound',
    pos: 'adj.',
    phoneticUs: '/prəˈfaʊnd/',
    phoneticUk: '/prəˈfaʊnd/',
    meaningZh: '深刻的；深远的；渊博的',
    meaningShort: '深刻的，深远的',
    syllables: ['pro', 'found'],
    examples: [
      {
        en: 'Living abroad had a profound effect on how he viewed home.',
        zh: '在国外生活的经历深刻改变了他对家的看法。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'pro-（向前、向下）+ found（底部，同 foundation）：直探到底部的，就是“深刻的、深远的”。',
      },
    ],
    confusables: ['profuse', 'confound'],
    corpusId: 'gutenberg-meditations',
    corpusSentence: 'A profound calm arrives when you stop demanding what lies outside your power.',
  },
  {
    word: 'reconcile',
    pos: 'v.',
    phoneticUs: '/ˈrekənsaɪl/',
    phoneticUk: '/ˈrekənsaɪl/',
    meaningZh: '调和；和解；使一致',
    meaningShort: '调和，和解',
    syllables: ['rec', 'on', 'cile'],
    examples: [
      {
        en: 'It was hard to reconcile his generous words with his harsh actions.',
        zh: '他慷慨的言辞和苛刻的举动很难调和一致。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 're-（重新）+ con-（一起）+ cile（召回，同 council 议会）：把闹僵的两方重新召回到一起坐下谈，即“和解、调和”。',
      },
    ],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'Society must constantly seek to reconcile personal freedom with public order.',
  },
  {
    word: 'inherent',
    pos: 'adj.',
    phoneticUs: '/ɪnˈhɪrənt/',
    phoneticUk: '/ɪnˈherənt/',
    meaningZh: '固有的；内在的；与生俱来的',
    meaningShort: '固有的，内在的',
    syllables: ['in', 'her', 'ent'],
    examples: [
      {
        en: 'Every creative project carries an inherent risk of failure.',
        zh: '每个创意项目都伴随着固有的失败风险。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'in-（在内部）+ her（粘着，同 hesitate / adhere）+ -ent：牢牢粘在事物里面的，就是“固有的、内在的”。',
      },
    ],
    confusables: ['inherit', 'coherent'],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'There is no inherent tendency that forces every lineage toward perfection.',
  },
  {
    word: 'coherent',
    pos: 'adj.',
    phoneticUs: '/koʊˈhɪrənt/',
    phoneticUk: '/kəʊˈhɪərənt/',
    meaningZh: '连贯的；条理清晰的；一致的',
    meaningShort: '连贯的，有条理的',
    syllables: ['co', 'her', 'ent'],
    examples: [
      {
        en: 'After a short walk, she organized her scattered ideas into a coherent outline.',
        zh: '散了会儿步后，她把零散的想法整理成了一份条理清晰的大纲。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'co-（共同）+ her（粘连）+ -ent：前后紧扣粘连在一起不散架，就是“连贯的、有条理的”。',
      },
    ],
    confusables: ['inherent', 'adherent'],
    corpusId: 'gutenberg-self-reliance',
    corpusSentence: 'A coherent character reveals itself across years rather than single gestures.',
  },
  {
    word: 'transient',
    pos: 'adj.',
    phoneticUs: '/ˈtrænʃnt/',
    phoneticUk: '/ˈtrænziənt/',
    meaningZh: '暂时的；短暂路过的；瞬息的',
    meaningShort: '暂时的，过客般的',
    syllables: ['tran', 'sient'],
    examples: [
      {
        en: 'The relief was transient, and the question returned the next morning.',
        zh: '这种宽慰只是暂时的，第二天早上那个问题又回来了。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'trans-（穿过）+ i（走，同 exit）+ -ent：只是路过穿行一下不停留的，即“暂时的”。',
      },
    ],
    confusables: ['transparent', 'transition'],
    corpusId: 'gutenberg-meditations',
    corpusSentence: 'All material splendor is transient, like smoke rising into the cold air.',
  },
  {
    word: 'discern',
    pos: 'v.',
    phoneticUs: '/dɪˈsɜːrn/',
    phoneticUk: '/dɪˈsɜːn/',
    meaningZh: '辨别出；察觉；看清',
    meaningShort: '辨别，察觉',
    syllables: ['dis', 'cern'],
    examples: [
      {
        en: 'In the dim hallway, I could barely discern a figure near the stairs.',
        zh: '在昏暗的走廊里，我勉强辨认出楼梯口有个人影。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'dis-（分开）+ cern（筛分、分辨，同 concern / certain）：把混在一起的东西筛分开来看清，就是“辨别、察觉”。',
      },
    ],
    confusables: ['concern', 'discreet'],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'An experienced breeder can discern minute differences invisible to an untrained eye.',
  },
  {
    word: 'austere',
    pos: 'adj.',
    phoneticUs: '/ɔːˈstɪr/',
    phoneticUk: '/ɔːˈstɪə(r)/',
    meaningZh: '简朴的；严峻的；素净无装饰的',
    meaningShort: '简朴的，严峻的',
    syllables: ['aus', 'tere'],
    examples: [
      {
        en: 'The monastery had an austere beauty: bare stone walls and one wooden bench.',
        zh: '这座修道院有一种简朴之美：素净的石墙和一张木长凳。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: '去掉一切花哨装饰的极简石屋和严冬风貌，就是 austere（简朴的、严峻的）。',
      },
    ],
    corpusId: 'gutenberg-meditations',
    corpusSentence: 'He chose an austere manner of living, free from ornament and excess.',
  },
  {
    word: 'compelling',
    pos: 'adj.',
    phoneticUs: '/kəmˈpelɪŋ/',
    phoneticUk: '/kəmˈpelɪŋ/',
    meaningZh: '引人入胜的；极具说服力的',
    meaningShort: '极具说服力的',
    syllables: ['com', 'pel', 'ling'],
    examples: [
      {
        en: 'She presented a compelling case for keeping the community library open.',
        zh: '她为保留社区图书馆提出了极具说服力的理由。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'com-（共同）+ pel（推，同 propel / expel）：推着你不得不信、不得不看下去，就是“极具说服力的、扣人心弦的”。',
      },
    ],
    rootFamily: {
      root: 'pel- / puls-',
      meaning: '推、驱动',
      relatedWords: [
        { word: 'compelling', zh: '有说服力的，引人入胜的' },
        { word: 'propel', zh: '推进' },
        { word: 'impulse', zh: '冲动' },
      ],
    },
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'No argument is more compelling than the quiet proof of lived experience.',
  },
  {
    word: 'detrimental',
    pos: 'adj.',
    phoneticUs: '/ˌdetrɪˈmentl/',
    phoneticUk: '/ˌdetrɪˈmentl/',
    meaningZh: '有害的；不利的',
    meaningShort: '有害的，不利的',
    syllables: ['det', 'ri', 'men', 'tal'],
    examples: [
      {
        en: 'Chronic lack of sleep is detrimental to both memory and mood.',
        zh: '长期缺觉对记忆力和情绪都有害。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'de-（向下）+ tri（磨损，同 friction 摩擦）+ -mental：一点点把好东西磨耗掉的，就是“有害的”。',
      },
    ],
    confusables: ['fundamental', 'sentimental'],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'Blind conformity proves detrimental to the vigor of public thought.',
  },
  {
    word: 'discreet',
    pos: 'adj.',
    phoneticUs: '/dɪˈskriːt/',
    phoneticUk: '/dɪˈskriːt/',
    meaningZh: '谨慎低调的；守口如瓶的',
    meaningShort: '谨慎低调的',
    syllables: ['dis', 'creet'],
    examples: [
      {
        en: 'He made a discreet inquiry so nobody would feel embarrassed.',
        zh: '他悄悄打听了一下，免得让任何人难堪。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '易混对比',
        text: 'discrEEt 两个 e 挨在一起小声说悄悄话→“低调谨慎”；discrEtE 两个 e 被 t 隔开→“离散的、分立的”。',
      },
    ],
    confusables: ['discrete', 'discern'],
    corpusId: 'gutenberg-pride-prejudice',
    corpusSentence: 'A discreet silence often spares more trouble than a hurried excuse.',
  },
  {
    word: 'skeptical',
    pos: 'adj.',
    phoneticUs: '/ˈskeptɪkl/',
    phoneticUk: '/ˈskeptɪkl/',
    meaningZh: '持怀疑态度的；半信半疑的',
    meaningShort: '持怀疑态度的',
    syllables: ['skep', 'ti', 'cal'],
    examples: [
      {
        en: 'Most reviewers were skeptical of the claim until they saw the data.',
        zh: '在看到数据之前，大多数审稿人对这个说法都半信半疑。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: '希腊语 skept- 意为“仔细看、审视”（同 scope 望远镜）：不轻信、先看清楚再说，比 cynical 更偏理性怀疑。',
      },
    ],
    confusables: ['cynical', 'spectacle'],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'A skeptical mind asks for evidence rather than accepting authority alone.',
  },
  {
    word: 'contemplate',
    pos: 'v.',
    phoneticUs: '/ˈkɑːntəmpleɪt/',
    phoneticUk: '/ˈkɒntəmpleɪt/',
    meaningZh: '沉思；深思熟虑；静静凝望',
    meaningShort: '沉思，仔细考虑',
    syllables: ['con', 'tem', 'plate'],
    examples: [
      {
        en: 'She sat on the balcony contemplating whether to change careers.',
        zh: '她坐在阳台上静静思考要不要转行。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: 'con- + templ（神殿/观测天象的圣域）：古罗马占卜师在神殿里静静仰望天空思考，引申为“沉思、深思”。',
      },
    ],
    corpusId: 'gutenberg-meditations',
    corpusSentence: 'Pause often to contemplate the swiftness with which all things pass.',
  },
  {
    word: 'integrity',
    pos: 'n.',
    phoneticUs: '/ɪnˈteɡrəti/',
    phoneticUk: '/ɪnˈteɡrəti/',
    meaningZh: '正直；诚实守信；完整性',
    meaningShort: '正直，完整性',
    syllables: ['in', 'teg', 'ri', 'ty'],
    examples: [
      {
        en: 'Colleagues trusted her because she never compromised her integrity.',
        zh: '同事们都信任她，因为她从不在原则和诚信上妥协。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'in-（不）+ teg（触碰、缺损，同 integer 整数）：完完整整、没有缺口污点，指物体是“完整”，指人就是“正直诚信”。',
      },
    ],
    corpusId: 'gutenberg-self-reliance',
    corpusSentence: 'Nothing is at last sacred but the integrity of your own mind.',
  },
  {
    word: 'inevitable',
    pos: 'adj.',
    phoneticUs: '/ɪnˈevɪtəbl/',
    phoneticUk: '/ɪnˈevɪtəbl/',
    meaningZh: '不可避免的；必然发生的',
    meaningShort: '不可避免的',
    syllables: ['in', 'ev', 'i', 'ta', 'ble'],
    examples: [
      {
        en: 'With both roads flooded, a delay became inevitable.',
        zh: '两条路都被水淹了，延误已不可避免。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'in-（不）+ evit（避开）+ -able（能）：怎么躲都避不开的，就是“不可避免的”。',
      },
    ],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'In the long course of ages, gradual change is an inevitable law of nature.',
  },
  {
    word: 'alleviate',
    pos: 'v.',
    phoneticUs: '/əˈliːvieɪt/',
    phoneticUk: '/əˈliːvieɪt/',
    meaningZh: '减轻；缓和（痛苦、压力）',
    meaningShort: '减轻，缓和',
    syllables: ['al', 'le', 'vi', 'ate'],
    examples: [
      {
        en: 'A twenty-minute walk helped alleviate the tension in his shoulders.',
        zh: '散步二十分钟帮他缓解了肩膀的紧绷。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'al-（加强）+ levi（轻，同 elevate 举高 / lever 杠杆）+ -ate：把沉重的负担变轻，即“减轻、缓和”。',
      },
    ],
    confusables: ['elevate', 'aggravate'],
    corpusId: 'gutenberg-meditations',
    corpusSentence: 'Clear understanding does much to alleviate the weight of needless anxiety.',
  },
  {
    word: 'plausible',
    pos: 'adj.',
    phoneticUs: '/ˈplɔːzəbl/',
    phoneticUk: '/ˈplɔːzəbl/',
    meaningZh: '看似合理的；说得通的',
    meaningShort: '看似合理的，可信的',
    syllables: ['plau', 'si', 'ble'],
    examples: [
      {
        en: 'That is the most plausible explanation we have heard so far.',
        zh: '这是我们目前听过最说得通的解释。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'plaus-（鼓掌，同 applaud）+ -ible：听起来值得鼓掌叫好、像那么回事的，即“看似合理的”。',
      },
    ],
    confusables: ['possible', 'praiseworthy'],
    corpusId: 'gutenberg-on-liberty',
    corpusSentence: 'Even a plausible error deserves to be examined rather than silenced.',
  },
];
