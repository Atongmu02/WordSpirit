import type { RawWordSeed } from './types';

export const EXAM_CORE_STAGE_1: RawWordSeed[] = [
  {
    word: 'hypothesis',
    pos: 'n.',
    phoneticUs: '/haɪˈpɑːθəsɪs/',
    phoneticUk: '/haɪˈpɒθəsɪs/',
    meaningZh: '假设；假说',
    meaningShort: '假设，假说',
    syllables: ['hy', 'poth', 'e', 'sis'],
    examples: [
      {
        en: 'The researchers designed a controlled trial to test their hypothesis.',
        zh: '研究人员设计了一项对照实验来检验他们的假说。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'hypo-（在下面）+ thesis（放置、论点）：垫在论点下面、还没证明的前提，就是“假说”。',
      },
    ],
    rootFamily: {
      root: 'thes- / thet-',
      meaning: '放置、确立',
      relatedWords: [
        { word: 'hypothesis', zh: '假说' },
        { word: 'synthesis', zh: '综合，合成' },
        { word: 'thesis', zh: '论点，论文' },
      ],
    },
    corpusId: 'open-science-methods',
    corpusSentence: 'A useful hypothesis must make predictions that careful observation can either support or refute.',
  },
  {
    word: 'empirical',
    pos: 'adj.',
    phoneticUs: '/ɪmˈpɪrɪkl/',
    phoneticUk: '/ɪmˈpɪrɪkl/',
    meaningZh: '实证的；以实验或观察为依据的',
    meaningShort: '实证的，经验的',
    syllables: ['em', 'pir', 'i', 'cal'],
    examples: [
      {
        en: 'The report offers strong empirical evidence for earlier intervention.',
        zh: '这份报告为尽早干预提供了强有力的实证依据。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'em- + pir（试验、经验，与 experiment 同源）+ -ical：不是空想，而是靠观测与实验得出的，即“实证的”。',
      },
    ],
    confusables: ['imperial'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Modern climate models rely on decades of empirical measurements gathered from ocean buoys.',
  },
  {
    word: 'correlate',
    pos: 'v.',
    phoneticUs: '/ˈkɔːrəleɪt/',
    phoneticUk: '/ˈkɒrəleɪt/',
    meaningZh: '使相互关联；呈现相关性',
    meaningShort: '相互关联，相关',
    syllables: ['cor', 're', 'late'],
    examples: [
      {
        en: 'Higher sleep regularity tends to correlate with steadier daytime focus.',
        zh: '更规律的作息往往与更稳定的白天专注力相关。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'cor-（共同）+ relate（关联）：两个变量一起变化、彼此呼应，就是“相关联”。',
      },
    ],
    corpusId: 'open-science-methods',
    corpusSentence: 'Two trends may closely correlate over time without one directly causing the other.',
  },
  {
    word: 'fluctuate',
    pos: 'v.',
    phoneticUs: '/ˈflʌktʃueɪt/',
    phoneticUk: '/ˈflʌktʃueɪt/',
    meaningZh: '波动；起伏不定',
    meaningShort: '波动，起伏',
    syllables: ['fluc', 'tu', 'ate'],
    examples: [
      {
        en: 'Vegetable prices often fluctuate sharply after an unusually wet spring.',
        zh: '异常多雨的春季过后，蔬菜价格常常大幅波动。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'fluct-（波浪、流动，同 fluid / fluent）+ -uate：像海浪一样忽上忽下，就是“波动”。',
      },
    ],
    corpusId: 'open-economics-notes',
    corpusSentence: 'Seasonal demand causes energy consumption to fluctuate widely across the year.',
  },
  {
    word: 'substantial',
    pos: 'adj.',
    phoneticUs: '/səbˈstænʃl/',
    phoneticUk: '/səbˈstænʃl/',
    meaningZh: '大量的；实质性的；可观的',
    meaningShort: '可观的，实质的',
    syllables: ['sub', 'stan', 'tial'],
    examples: [
      {
        en: 'Solar panel costs have seen a substantial drop over the past decade.',
        zh: '过去十年里，太阳能电池板的成本出现了可观的下降。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'substance（实质、干货）的形容词：有真材实料、分量很足的，即“可观的、实质性的”。',
      },
    ],
    confusables: ['sustainable'],
    corpusId: 'open-economics-notes',
    corpusSentence: 'Public transit upgrades require substantial upfront investment before long-term savings appear.',
  },
  {
    word: 'sustainable',
    pos: 'adj.',
    phoneticUs: '/səˈsteɪnəbl/',
    phoneticUk: '/səˈsteɪnəbl/',
    meaningZh: '可持续的；能长期维持的',
    meaningShort: '可持续的',
    syllables: ['sus', 'tain', 'a', 'ble'],
    examples: [
      {
        en: 'Twenty minutes a day is a far more sustainable study habit than cramming.',
        zh: '每天二十分钟比突击死记硬背要可持续得多。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'sus-（在下面）+ tain（托住、保持，同 maintain / contain）+ -able：能一直托住不塌的，就是“可持续的”。',
      },
    ],
    confusables: ['substantial'],
    corpusId: 'open-ecology-primer',
    corpusSentence: 'Coastal fisheries depend on sustainable catch limits to let young populations recover.',
  },
  {
    word: 'allocate',
    pos: 'v.',
    phoneticUs: '/ˈæləkeɪt/',
    phoneticUk: '/ˈæləkeɪt/',
    meaningZh: '分配；划拨（资源、资金、时间）',
    meaningShort: '分配，划拨',
    syllables: ['al', 'lo', 'cate'],
    examples: [
      {
        en: 'The city decided to allocate more funds to neighborhood parks.',
        zh: '市政府决定向社区公园划拨更多经费。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'al-（去向）+ loc（位置，同 locate）+ -ate：把资源放到各自该去的位置上，即“分配、划拨”。',
      },
    ],
    confusables: ['locate', 'advocate'],
    corpusId: 'open-economics-notes',
    corpusSentence: 'Hospitals must allocate emergency equipment carefully during peak winter months.',
  },
  {
    word: 'advocate',
    pos: 'v. / n.',
    phoneticUs: '/ˈædvəkeɪt/',
    phoneticUk: '/ˈædvəkeɪt/',
    meaningZh: '提倡；拥护；倡导者',
    meaningShort: '提倡，倡导者',
    syllables: ['ad', 'vo', 'cate'],
    examples: [
      {
        en: 'Many urban planners advocate wider sidewalks and shaded bike lanes.',
        zh: '许多城市规划师提倡更宽的人行道和有树荫的自行车道。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'ad-（向）+ voc（声音、呼喊，同 voice / vocal）+ -ate：站出来大声呼吁支持，即“提倡、倡导者”。',
      },
    ],
    rootFamily: {
      root: 'voc- / vok-',
      meaning: '声音、呼唤',
      relatedWords: [
        { word: 'advocate', zh: '提倡，倡导者' },
        { word: 'provoke', zh: '激起，挑衅' },
        { word: 'evoke', zh: '唤起（记忆/情绪）' },
      ],
    },
    confusables: ['allocate'],
    corpusId: 'open-civic-essays',
    corpusSentence: 'Educators continue to advocate open access to textbooks for rural schools.',
  },
  {
    word: 'diminish',
    pos: 'v.',
    phoneticUs: '/dɪˈmɪnɪʃ/',
    phoneticUk: '/dɪˈmɪnɪʃ/',
    meaningZh: '减少；减弱；贬低',
    meaningShort: '减少，减弱',
    syllables: ['di', 'min', 'ish'],
    examples: [
      {
        en: 'The pain gradually diminished after he rested for two days.',
        zh: '休息两天后，疼痛逐渐减轻了。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'di-（向下）+ min（小，同 mini / minus）+ -ish：越变越小，就是“减少、减弱”。',
      },
    ],
    confusables: ['demolish', 'distinguish'],
    corpusId: 'open-ecology-primer',
    corpusSentence: 'Soil erosion can diminish crop yields long before farmers notice visible gullies.',
  },
  {
    word: 'enhance',
    pos: 'v.',
    phoneticUs: '/ɪnˈhæns/',
    phoneticUk: '/ɪnˈhɑːns/',
    meaningZh: '提高；增强；提升品质',
    meaningShort: '提升，增强',
    syllables: ['en', 'hance'],
    examples: [
      {
        en: 'Good lighting can immediately enhance the clarity of a workspace.',
        zh: '良好的照明能立刻提升工作空间的清晰舒适感。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: 'en-（使）+ hance（古法语意为“抬高”）：把原本不错的东西再往上抬一档，即“提升、增强”。',
      },
    ],
    corpusId: 'open-science-methods',
    corpusSentence: 'Spacing practice over several days has been shown to enhance long-term recall.',
  },
  {
    word: 'inevitable',
    pos: 'adj.',
    phoneticUs: '/ɪnˈevɪtəbl/',
    phoneticUk: '/ɪnˈevɪtəbl/',
    meaningZh: '不可避免的；必然的',
    meaningShort: '不可避免的',
    syllables: ['in', 'ev', 'i', 'ta', 'ble'],
    examples: [
      {
        en: 'Some friction is inevitable when two departments merge workflows.',
        zh: '两个部门合并工作流时，一些摩擦在所难免。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'in-（不）+ evit（避开）+ -able：无法绕开的，就是“不可避免的”。',
      },
    ],
    corpusId: 'gutenberg-origin-species',
    corpusSentence: 'In the long course of ages, gradual change is an inevitable law of nature.',
  },
  {
    word: 'controversy',
    pos: 'n.',
    phoneticUs: '/ˈkɑːntrəvɜːrsi/',
    phoneticUk: '/ˈkɒntrəvɜːsi/',
    meaningZh: '争议；公开争论',
    meaningShort: '争议，论战',
    syllables: ['con', 'tro', 'ver', 'sy'],
    examples: [
      {
        en: 'The proposed highway sparked a heated controversy among local residents.',
        zh: '拟建高速公路在当地居民中引发了激烈争议。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'contro-（相反）+ vers（转，同 reverse）+ -y：两方意见转向相反方向顶牛，即“争议”。',
      },
    ],
    corpusId: 'open-civic-essays',
    corpusSentence: 'Public controversy often arises when rapid technical change outpaces legal rules.',
  },
  {
    word: 'consensus',
    pos: 'n.',
    phoneticUs: '/kənˈsensəs/',
    phoneticUk: '/kənˈsensəs/',
    meaningZh: '共识；一致意见',
    meaningShort: '共识，一致意见',
    syllables: ['con', 'sen', 'sus'],
    examples: [
      {
        en: 'After an hour of discussion, the panel reached a clear consensus.',
        zh: '讨论一小时后，评审小组达成了明确共识。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'con-（共同）+ sens（感觉、想法，同 sense）：大家想到一块儿去了，就是“共识”；注意拼写是 s 不是 c（别写成 concensus）。',
      },
    ],
    confusables: ['census'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Scientific consensus emerges gradually as independent laboratories replicate key findings.',
  },
  {
    word: 'incentive',
    pos: 'n.',
    phoneticUs: '/ɪnˈsentɪv/',
    phoneticUk: '/ɪnˈsentɪv/',
    meaningZh: '激励；动机；诱因',
    meaningShort: '激励，诱因',
    syllables: ['in', 'cen', 'tive'],
    examples: [
      {
        en: 'Seeing real progress is a stronger incentive than collecting virtual badges.',
        zh: '看到真实进步比收集虚拟徽章更有激励作用。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: 'in- + cent（唱歌，同 chant）：原本指领唱定调子的声音，调动起大家一起行动，就是“激励、动因”。',
      },
    ],
    confusables: ['intensive'],
    corpusId: 'open-economics-notes',
    corpusSentence: 'Tax rebates can offer households a practical incentive to replace aging heaters.',
  },
  {
    word: 'threshold',
    pos: 'n.',
    phoneticUs: '/ˈθreʃhoʊld/',
    phoneticUk: '/ˈθreʃhəʊld/',
    meaningZh: '门槛；临界值；开端',
    meaningShort: '门槛，临界值',
    syllables: ['thresh', 'old'],
    examples: [
      {
        en: 'The noise level crossed the safety threshold inside the factory.',
        zh: '工厂内的噪音水平超过了安全临界值。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: '原本指木门底下的那道“门槛”，在科学和考试里常指跨越之后状态发生质变的“临界值/阈值”。',
      },
    ],
    corpusId: 'open-ecology-primer',
    corpusSentence: 'Once ocean temperatures cross a critical threshold, coral reefs begin to bleach rapidly.',
  },
  {
    word: 'attribute',
    pos: 'v. / n.',
    phoneticUs: '/əˈtrɪbjuːt/',
    phoneticUk: '/əˈtrɪbjuːt/',
    meaningZh: '把……归因于；属性，特质',
    meaningShort: '归因于；属性',
    syllables: ['at', 'trib', 'ute'],
    examples: [
      {
        en: 'She attributed her fluency to reading aloud for ten minutes every morning.',
        zh: '她把自己的流利归功于每天早上朗读十分钟。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'at-（去向）+ tribute（给予，同 contribute）：把功劳或原因“归给”某事，常搭配 attribute A to B。',
      },
    ],
    confusables: ['contribute', 'distribute'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Historians attribute the rapid spread of literacy partly to lower printing costs.',
  },
  {
    word: 'component',
    pos: 'n.',
    phoneticUs: '/kəmˈpoʊnənt/',
    phoneticUk: '/kəmˈpəʊnənt/',
    meaningZh: '组成部分；零部件',
    meaningShort: '组成部分，元件',
    syllables: ['com', 'po', 'nent'],
    examples: [
      {
        en: 'Active recall is an essential component of durable vocabulary learning.',
        zh: '主动回忆是牢固词汇学习的核心组成部分。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'com-（一起）+ pon（放置，同 compose）+ -ent：拼在一起构成整体的“部件、成分”。',
      },
    ],
    confusables: ['opponent'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Each optical component must be aligned within a fraction of a millimeter.',
  },
  {
    word: 'criterion',
    pos: 'n.',
    phoneticUs: '/kraɪˈtɪriən/',
    phoneticUk: '/kraɪˈtɪəriən/',
    meaningZh: '标准；准则（复数 criteria）',
    meaningShort: '标准，准则',
    syllables: ['cri', 'te', 'ri', 'on'],
    examples: [
      {
        en: 'Clarity was our primary criterion when selecting example sentences.',
        zh: '挑选例句时，清晰自然是我们的首要标准。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'crit-（判断、筛选，同 critic 评论家 / critical）+ -erion：用来做判断的那把尺子，即“标准”；记住复数是 criteria。',
      },
    ],
    corpusId: 'open-civic-essays',
    corpusSentence: 'Reliability remains the foremost criterion in evaluating medical diagnostic tools.',
  },
  {
    word: 'deficit',
    pos: 'n.',
    phoneticUs: '/ˈdefɪsɪt/',
    phoneticUk: '/ˈdefɪsɪt/',
    meaningZh: '赤字；亏空；不足额',
    meaningShort: '赤字，不足',
    syllables: ['def', 'i', 'cit'],
    examples: [
      {
        en: 'Chronic sleep deficit quietly reduces reaction speed.',
        zh: '长期睡眠不足会悄悄拖慢反应速度。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'de-（向下、缺少）+ fic（做，同 deficient）：做得不够、账面缺了一块，就是“赤字、亏空”。',
      },
    ],
    confusables: ['defect', 'deposit'],
    corpusId: 'open-economics-notes',
    corpusSentence: 'A prolonged trade deficit can gradually alter how a nation finances imports.',
  },
  {
    word: 'implement',
    pos: 'v. / n.',
    phoneticUs: '/ˈɪmplɪment/',
    phoneticUk: '/ˈɪmplɪment/',
    meaningZh: '实施；贯彻执行；工具',
    meaningShort: '实施，执行',
    syllables: ['im', 'ple', 'ment'],
    examples: [
      {
        en: 'It is easier to draft a policy than to implement it consistently.',
        zh: '起草一项政策比一贯地落地执行它容易得多。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'im-（向里）+ ple（装满，同 complete）+ -ment：把空架子计划填满变成现实，就是“实施、落实”。',
      },
    ],
    confusables: ['complement', 'supplement'],
    corpusId: 'open-civic-essays',
    corpusSentence: 'Local councils need clear staffing budgets to implement new recycling rules.',
  },
  {
    word: 'constraint',
    pos: 'n.',
    phoneticUs: '/kənˈstreɪnt/',
    phoneticUk: '/kənˈstreɪnt/',
    meaningZh: '限制；约束条件；拘束',
    meaningShort: '限制，约束',
    syllables: ['con', 'straint'],
    examples: [
      {
        en: 'Time constraints forced us to focus on the three highest-impact tasks.',
        zh: '时间限制迫使我们聚焦在最有影响的三个任务上。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'con-（一起）+ straint（拉紧，同 strict / strain）：绳子拉紧捆住的范围，就是“约束、限制条件”。',
      },
    ],
    confusables: ['restraint', 'construct'],
    corpusId: 'open-economics-notes',
    corpusSentence: 'Supply chain constraints delayed the delivery of replacement turbines by six weeks.',
  },
  {
    word: 'prevalent',
    pos: 'adj.',
    phoneticUs: '/ˈprevələnt/',
    phoneticUk: '/ˈprevələnt/',
    meaningZh: '普遍存在的；流行的；盛行的',
    meaningShort: '普遍的，盛行的',
    syllables: ['prev', 'a', 'lent'],
    examples: [
      {
        en: 'Remote collaboration has become far more prevalent across software teams.',
        zh: '远程协作在软件团队中变得普遍得多。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: '和 prevail（盛行、占上风）同源：到处都占上风、随处可见的，就是“普遍的”。',
      },
    ],
    confusables: ['relevant'],
    corpusId: 'open-ecology-primer',
    corpusSentence: 'Drought-resistant grasses are especially prevalent across the western plateau.',
  },
  {
    word: 'relevant',
    pos: 'adj.',
    phoneticUs: '/ˈreləvənt/',
    phoneticUk: '/ˈreləvənt/',
    meaningZh: '相关的；切题的；有实际意义的',
    meaningShort: '相关的，切题的',
    syllables: ['rel', 'e', 'vant'],
    examples: [
      {
        en: 'Keep only the examples that are directly relevant to your argument.',
        zh: '只保留与你的论点直接相关的例子。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 're- + lev（托起、减轻，同 relieve / elevate）：能把你的论点“托起来”帮上忙的，就是“相关的、切题的”。',
      },
    ],
    confusables: ['prevalent', 'relative'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Reviewers check whether every cited study is directly relevant to the research question.',
  },
  {
    word: 'derive',
    pos: 'v.',
    phoneticUs: '/dɪˈraɪv/',
    phoneticUk: '/dɪˈraɪv/',
    meaningZh: '源自；推导出；获得',
    meaningShort: '源自，推导',
    syllables: ['de', 'rive'],
    examples: [
      {
        en: 'Many English scientific terms derive from Greek and Latin roots.',
        zh: '许多英语科学术语源自希腊语和拉丁语词根。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: 'de-（向下）+ riv（河流，同 river）：从主河道引出支流，引申为“源自、推导出”。',
      },
    ],
    confusables: ['deprive', 'drive'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Physicists can derive the orbital period directly from the planet’s distance and mass.',
  },
  {
    word: 'compatible',
    pos: 'adj.',
    phoneticUs: '/kəmˈpætəbl/',
    phoneticUk: '/kəmˈpætəbl/',
    meaningZh: '兼容的；合得来的；一致的',
    meaningShort: '兼容的，相容的',
    syllables: ['com', 'pat', 'i', 'ble'],
    examples: [
      {
        en: 'Make sure the new audio pack is compatible with older app versions.',
        zh: '确保新音频包与旧版本应用兼容。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'com-（共同）+ pat（感受、承受，同 sympathy）+ -ible：能一起共处不冲突的，即“兼容的、合得来的”。',
      },
    ],
    confusables: ['comparable'],
    corpusId: 'open-civic-essays',
    corpusSentence: 'Open file formats ensure archival records remain compatible with future software.',
  },
  {
    word: 'verify',
    pos: 'v.',
    phoneticUs: '/ˈverɪfaɪ/',
    phoneticUk: '/ˈverɪfaɪ/',
    meaningZh: '核实；查证；验证',
    meaningShort: '核实，验证',
    syllables: ['ver', 'i', 'fy'],
    examples: [
      {
        en: 'Always verify the checksum before installing an offline data package.',
        zh: '安装离线数据包前，务必核验校验和。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'ver-（真实，同 very / verdict）+ -ify（使……化）：核对它是不是真的，即“核实、验证”。',
      },
    ],
    confusables: ['clarify', 'justify'],
    corpusId: 'open-science-methods',
    corpusSentence: 'Independent teams must verify surprising measurements before textbooks are revised.',
  },
  {
    word: 'distort',
    pos: 'v.',
    phoneticUs: '/dɪˈstɔːrt/',
    phoneticUk: '/dɪˈstɔːt/',
    meaningZh: '扭曲；歪曲；使变形',
    meaningShort: '扭曲，歪曲',
    syllables: ['dis', 'tort'],
    examples: [
      {
        en: 'Selective quoting can easily distort what the speaker actually meant.',
        zh: '断章取义很容易歪曲说话人的原意。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'dis-（分开、偏离）+ tort（扭转，同 torture / retort）：往偏里硬拧，就是“扭曲、歪曲”。',
      },
    ],
    corpusId: 'open-civic-essays',
    corpusSentence: 'Poorly chosen chart scales can distort modest trends into dramatic spikes.',
  },
  {
    word: 'mitigate',
    pos: 'v.',
    phoneticUs: '/ˈmɪtɪɡeɪt/',
    phoneticUk: '/ˈmɪtɪɡeɪt/',
    meaningZh: '缓和；减轻（风险、损害）',
    meaningShort: '减轻，缓解风险',
    syllables: ['mit', 'i', 'gate'],
    examples: [
      {
        en: 'Planting street trees helps mitigate urban heat during July afternoons.',
        zh: '种植行道树有助于缓解七月午后的城市热岛效应。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'mit-（温和、柔软，同 mild 同源感）+ -igate（使）：把尖锐的风险或损害磨柔和、变轻，即“缓和、减轻”。',
      },
    ],
    confusables: ['migrate', 'alleviate'],
    corpusId: 'open-ecology-primer',
    corpusSentence: 'Restored wetlands absorb floodwater and mitigate storm damage downstream.',
  },
  {
    word: 'prospect',
    pos: 'n.',
    phoneticUs: '/ˈprɑːspekt/',
    phoneticUk: '/ˈprɒspekt/',
    meaningZh: '前景；可能性；展望',
    meaningShort: '前景，可能性',
    syllables: ['pros', 'pect'],
    examples: [
      {
        en: 'The prospect of reading an entire novel without a dictionary excited him.',
        zh: '想到能不查词典读完一整本原版小说，他很兴奋。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'pro-（向前）+ spect（看，同 inspect / perspective）：往前看到的景象，就是“前景、展望”。',
      },
    ],
    confusables: ['perspective', 'respect'],
    corpusId: 'open-economics-notes',
    corpusSentence: 'Lower battery costs improve the commercial prospect of regional electric ferries.',
  },
  {
    word: 'vulnerable',
    pos: 'adj.',
    phoneticUs: '/ˈvʌlnərəbl/',
    phoneticUk: '/ˈvʌlnərəbl/',
    meaningZh: '脆弱的；易受伤害或影响的',
    meaningShort: '脆弱的，易受损的',
    syllables: ['vul', 'ner', 'a', 'ble'],
    examples: [
      {
        en: 'Young seedlings are particularly vulnerable to late spring frost.',
        zh: '幼苗特别容易受到倒春寒霜冻的伤害。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'vulner-（伤口）+ -able（易于……的）：容易受伤、缺乏保护的，就是“脆弱的”。',
      },
    ],
    corpusId: 'open-ecology-primer',
    corpusSentence: 'Island birds that evolved without ground predators remain highly vulnerable to invasive species.',
  },
];
