import type { RawWordSeed } from './types';

export const ORIGINAL_READING_STAGE_1: RawWordSeed[] = [
  {
    word: 'reluctant',
    pos: 'adj.',
    phoneticUs: '/rɪˈlʌktənt/',
    phoneticUk: '/rɪˈlʌktənt/',
    meaningZh: '不情愿的；勉强的；迟疑的',
    meaningShort: '不情愿的',
    syllables: ['re', 'luc', 'tant'],
    examples: [
      {
        en: 'She was reluctant to leave the quiet library before finishing the chapter.',
        zh: '没读完这一章，她不太情愿离开安静的图书馆。',
      },
      {
        en: 'He gave a reluctant nod and handed over the keys.',
        zh: '他勉强点了点头，把钥匙交了出来。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 're-（向后）+ luct（拉扯、挣扎）+ -ant：心里往后拉扯着不肯往前，就是“不情愿的”。',
      },
      {
        style: 'imagery',
        label: '画面记忆',
        text: '想象一只猫被抱去洗澡时四脚撑在门框上往后抵，那种“勉强”就是 reluctant。',
      },
    ],
    confusables: ['hesitant', 'redundant'],
    rootFamily: {
      root: 'luct-',
      meaning: '挣扎、角力',
      relatedWords: [
        { word: 'reluctant', zh: '不情愿的（向后拉扯）' },
        { word: 'reluctance', zh: '勉强，不情愿（名词）' },
      ],
    },
    corpusId: 'gutenberg-pride-prejudice',
    corpusSentence: 'He was reluctant to quit the room while the conversation still held his curiosity.',
  },
  {
    word: 'hesitate',
    pos: 'v.',
    phoneticUs: '/ˈhezɪteɪt/',
    phoneticUk: '/ˈhezɪteɪt/',
    meaningZh: '犹豫；踌躇；停顿片刻',
    meaningShort: '犹豫，停顿',
    syllables: ['hes', 'i', 'tate'],
    examples: [
      {
        en: 'Do not hesitate to ask if a sentence feels unclear.',
        zh: '如果哪句话觉得不清楚，别犹豫，直接问。',
      },
      {
        en: 'She hesitated at the doorway, listening for footsteps inside.',
        zh: '她在门口停顿了一下，听着屋里的脚步声。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'hes-（粘住，同 adhere 的 her-）+ -itate（反复动作）：脚像被粘住一样反复停顿，即“犹豫”。',
      },
      {
        style: 'imagery',
        label: '画面记忆',
        text: '站在分岔路口抬起脚又放下，卡住两秒不动，就是 hesitate。',
      },
    ],
    confusables: ['reluctant', 'hasten'],
    rootFamily: {
      root: 'hes- / her-',
      meaning: '粘附、停滞',
      relatedWords: [
        { word: 'hesitate', zh: '犹豫，迟疑' },
        { word: 'adhere', zh: '粘附，坚持' },
        { word: 'coherent', zh: '连贯的（粘在一起的）' },
      ],
    },
    corpusId: 'gutenberg-sherlock',
    corpusSentence: 'Watson did not hesitate a moment before stepping across the dim threshold.',
  },
  {
    word: 'glance',
    pos: 'v. / n.',
    phoneticUs: '/ɡlæns/',
    phoneticUk: '/ɡlɑːns/',
    meaningZh: '匆匆一瞥；扫视；瞥见',
    meaningShort: '一瞥，扫视',
    syllables: ['glance'],
    examples: [
      {
        en: 'He glanced at his watch and realized the train was due in three minutes.',
        zh: '他瞥了眼手表，发现火车三分钟后就要进站了。',
      },
      {
        en: 'One quick glance across the room told her everything.',
        zh: '往屋里飞快扫了一眼，她就全明白了。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: 'gl- 开头常带“光、闪”的感觉（glow, gleam, glimpse），目光像光一样一闪而过就是 glance。',
      },
    ],
    confusables: ['glimpse', 'glare', 'gaze'],
    corpusId: 'gutenberg-sherlock',
    corpusSentence: 'Holmes cast a sharp glance over the muddy boots beside the hearth.',
  },
  {
    word: 'glimpse',
    pos: 'n. / v.',
    phoneticUs: '/ɡlɪmps/',
    phoneticUk: '/ɡlɪmps/',
    meaningZh: '瞥见；短暂的一眼；初窥',
    meaningShort: '瞥见，一闪而见',
    syllables: ['glimpse'],
    examples: [
      {
        en: 'We caught a brief glimpse of the coastline through the fog.',
        zh: '透过雾气，我们短暂瞥见了海岸线。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '对比画面',
        text: 'glance 是主动“瞥一眼”的动作，glimpse 侧重“无意中一闪而见的结果”（catch a glimpse of）。',
      },
    ],
    confusables: ['glance', 'gleam'],
    corpusId: 'gutenberg-time-machine',
    corpusSentence: 'Through the parting mist I caught my first glimpse of the white sphinx.',
  },
  {
    word: 'lingering',
    pos: 'adj.',
    phoneticUs: '/ˈlɪŋɡərɪŋ/',
    phoneticUk: '/ˈlɪŋɡərɪŋ/',
    meaningZh: '挥之不去的；徘徊不散的；留恋的',
    meaningShort: '挥之不去的',
    syllables: ['lin', 'ger', 'ing'],
    examples: [
      {
        en: 'A lingering smell of roasted coffee hung in the morning air.',
        zh: '烘焙咖啡的余香在清晨的空气里久久不散。',
      },
      {
        en: 'She had a lingering doubt about his promise.',
        zh: '她对他的承诺仍存有一丝挥之不去的疑虑。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词形联想',
        text: 'linger 和 long（长久）同源：拖得很长还不走，就是“徘徊、逗留”，lingering 即“久久不散的”。',
      },
    ],
    confusables: ['languid', 'loiter'],
    corpusId: 'gutenberg-walden',
    corpusSentence: 'A lingering warmth remained upon the pine needles long after sunset.',
  },
  {
    word: 'peculiar',
    pos: 'adj.',
    phoneticUs: '/pɪˈkjuːliər/',
    phoneticUk: '/pɪˈkjuːliə(r)/',
    meaningZh: '奇特的；古怪的；特有的',
    meaningShort: '奇特的，特有的',
    syllables: ['pe', 'cu', 'liar'],
    examples: [
      {
        en: 'There was a peculiar silence in the street right before the storm.',
        zh: '暴风雨来临前，街上出现了一种奇特的寂静。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '原意指“个人私有财产”，引申为“唯独它才有的”，别人没有就显得“古怪、奇特”。',
      },
    ],
    confusables: ['particular', 'popular'],
    corpusId: 'gutenberg-alice',
    corpusSentence: 'Alice noticed a peculiar brass key resting upon the three-legged glass table.',
  },
  {
    word: 'dim',
    pos: 'adj. / v.',
    phoneticUs: '/dɪm/',
    phoneticUk: '/dɪm/',
    meaningZh: '昏暗的；模糊的；使变暗',
    meaningShort: '昏暗的，模糊的',
    syllables: ['dim'],
    examples: [
      {
        en: 'She read the old letter under the dim glow of a desk lamp.',
        zh: '她在昏暗的台灯光下读着那封旧信。',
      },
      {
        en: 'Only a dim memory of that summer remained.',
        zh: '关于那个夏天的记忆只剩模糊的轮廓。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: '短小低沉的发音 dim，就像把房间调光旋钮拧低，光线一下子暗下来。',
      },
    ],
    confusables: ['grim', 'slim'],
    corpusId: 'gutenberg-frankenstein',
    corpusSentence: 'By the dim and yellow light of the moon the glacier shone before my eyes.',
  },
  {
    word: 'murmur',
    pos: 'v. / n.',
    phoneticUs: '/ˈmɜːrmər/',
    phoneticUk: '/ˈmɜːmə(r)/',
    meaningZh: '低语；咕哝；潺潺声',
    meaningShort: '低语，轻声说',
    syllables: ['mur', 'mur'],
    examples: [
      {
        en: 'The crowd began to murmur as the curtain slowly rose.',
        zh: '幕布缓缓升起时，人群开始低声议论起来。',
      },
    ],
    mnemonics: [
      {
        style: 'sound',
        label: '拟声记忆',
        text: 'mur-mur 叠音，读出来就像人在嘴里“呜呜哝哝”小声嘀咕，也形容溪水潺潺。',
      },
    ],
    confusables: ['mutter', 'whisper'],
    corpusId: 'gutenberg-walden',
    corpusSentence: 'Only the low murmur of the wind through the oaks broke the stillness.',
  },
  {
    word: 'startle',
    pos: 'v.',
    phoneticUs: '/ˈstɑːrtl/',
    phoneticUk: '/ˈstɑːtl/',
    meaningZh: '使惊吓；使大吃一惊',
    meaningShort: '使吓一跳',
    syllables: ['star', 'tle'],
    examples: [
      {
        en: 'A sudden knock on the window startled everyone in the room.',
        zh: '窗户上突然传来一声敲击，把屋里所有人都吓了一跳。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '词形画面',
        text: 'start 原本有“猛然一跳”的意思，startle 就是让人猛地惊跳一下，比 scare 更偏“突然吓一跳”。',
      },
    ],
    confusables: ['stagger', 'stare'],
    corpusId: 'gutenberg-sherlock',
    corpusSentence: 'The abrupt ringing of the bell did not startle him in the least.',
  },
  {
    word: 'vivid',
    pos: 'adj.',
    phoneticUs: '/ˈvɪvɪd/',
    phoneticUk: '/ˈvɪvɪd/',
    meaningZh: '生动的；鲜明的；逼真的',
    meaningShort: '生动的，鲜明的',
    syllables: ['viv', 'id'],
    examples: [
      {
        en: 'The author paints a vivid picture of coastal life in winter.',
        zh: '作者生动描绘了冬日海岸生活的画面。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'viv-（生命、活，如 survive / revive）+ -id：活灵活现的，就是“生动的、鲜明的”。',
      },
    ],
    rootFamily: {
      root: 'viv- / vit-',
      meaning: '生命、活力',
      relatedWords: [
        { word: 'vivid', zh: '生动的，鲜明的' },
        { word: 'revive', zh: '复苏，恢复生机' },
        { word: 'survive', zh: '幸存' },
      ],
    },
    corpusId: 'gutenberg-time-machine',
    corpusSentence: 'The memory of that golden afternoon remained remarkably vivid in my mind.',
  },
  {
    word: 'faint',
    pos: 'adj. / v.',
    phoneticUs: '/feɪnt/',
    phoneticUk: '/feɪnt/',
    meaningZh: '微弱的；模糊的；晕倒',
    meaningShort: '微弱的，淡的',
    syllables: ['faint'],
    examples: [
      {
        en: 'We heard a faint bell ringing somewhere down the valley.',
        zh: '我们听见山谷深处传来一阵微弱的钟声。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: '颜色淡得快看不见、声音轻得快听不见、人虚弱得快站不住，都是 faint。',
      },
    ],
    confusables: ['feint', 'fade'],
    corpusId: 'gutenberg-frankenstein',
    corpusSentence: 'A faint glimmer of dawn began to trace the outline of the mountains.',
  },
  {
    word: 'astonish',
    pos: 'v.',
    phoneticUs: '/əˈstɑːnɪʃ/',
    phoneticUk: '/əˈstɒnɪʃ/',
    meaningZh: '使大为惊讶；使震惊',
    meaningShort: '使大为震惊',
    syllables: ['as', 'ton', 'ish'],
    examples: [
      {
        en: 'Her calm reaction astonished everyone who expected an argument.',
        zh: '大家本以为会吵起来，她平静的反应让所有人吃了一惊。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: '中间藏着一个 stone（石头）的拼法感觉：惊讶得像变成石头一样呆住（注：词源来自拉丁语“雷击”，借 stone 记画面很好记）。',
      },
    ],
    confusables: ['amaze', 'astound'],
    corpusId: 'gutenberg-pride-prejudice',
    corpusSentence: 'The news could not fail to astonish the entire household at Longbourn.',
  },
  {
    word: 'solemn',
    pos: 'adj.',
    phoneticUs: '/ˈsɑːləm/',
    phoneticUk: '/ˈsɒləm/',
    meaningZh: '庄严的；严肃的；郑重的',
    meaningShort: '庄严的，郑重的',
    syllables: ['sol', 'emn'],
    examples: [
      {
        en: 'He made a solemn promise never to reveal the secret.',
        zh: '他郑重承诺绝不泄露这个秘密。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '原指“每年固定举行的宗教仪式”，所以带有郑重、严肃、不苟言笑的气氛；注意结尾 n 不发音。',
      },
    ],
    confusables: ['somber', 'solitary'],
    corpusId: 'gutenberg-frankenstein',
    corpusSentence: 'The hall stood in a solemn quiet as the elders gathered around the table.',
  },
  {
    word: 'wander',
    pos: 'v.',
    phoneticUs: '/ˈwɑːndər/',
    phoneticUk: '/ˈwɒndə(r)/',
    meaningZh: '漫步；游荡；走神',
    meaningShort: '漫步，走神',
    syllables: ['wan', 'der'],
    examples: [
      {
        en: 'We spent the afternoon wandering through the narrow stone alleys.',
        zh: '我们整个下午都在狭窄的石板小巷里随意漫步。',
      },
      {
        en: 'My mind started to wander halfway through the lecture.',
        zh: '讲座听了一半，我的思绪就开始走神了。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '易混对比',
        text: 'wAnder 是“走”（联想 walk 里的 a），wOnder 是“想/惊奇”（脑袋里画个问号 O）。',
      },
    ],
    confusables: ['wonder'],
    corpusId: 'gutenberg-walden',
    corpusSentence: 'I love to wander along the wooded shore without any fixed errand.',
  },
  {
    word: 'conceal',
    pos: 'v.',
    phoneticUs: '/kənˈsiːl/',
    phoneticUk: '/kənˈsiːl/',
    meaningZh: '隐藏；隐瞒；遮掩',
    meaningShort: '隐藏，隐瞒',
    syllables: ['con', 'ceal'],
    examples: [
      {
        en: 'He tried to conceal his disappointment behind a polite smile.',
        zh: '他试图用礼貌的微笑掩饰自己的失望。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'con-（完全）+ ceal（藏，与 cellar 地窖同源）：严严实实藏进地窖里，就是“隐瞒、隐藏”，反义词是 reveal。',
      },
    ],
    confusables: ['reveal', 'cancel'],
    corpusId: 'gutenberg-pride-prejudice',
    corpusSentence: 'She struggled to conceal her amusement at the pompous speech.',
  },
  {
    word: 'reveal',
    pos: 'v.',
    phoneticUs: '/rɪˈviːl/',
    phoneticUk: '/rɪˈviːl/',
    meaningZh: '揭示；显露；透露',
    meaningShort: '揭示，显露',
    syllables: ['re', 'veal'],
    examples: [
      {
        en: 'The lifted fog revealed a row of red roofs along the harbor.',
        zh: '雾气散去，露出海港边一排红色的屋顶。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 're-（向后掀开）+ veal（同 veil 面纱）：把面纱掀开，就是“揭示、显露”。',
      },
    ],
    confusables: ['conceal', 'revive'],
    corpusId: 'gutenberg-sherlock',
    corpusSentence: 'A single torn telegram was enough to reveal the entire plan.',
  },
  {
    word: 'endure',
    pos: 'v.',
    phoneticUs: '/ɪnˈdʊr/',
    phoneticUk: '/ɪnˈdjʊə(r)/',
    meaningZh: '忍受；持久；经得起',
    meaningShort: '忍受，持久',
    syllables: ['en', 'dure'],
    examples: [
      {
        en: 'Good friendships endure long periods of silence and distance.',
        zh: '真正的友谊经得起长久的沉默和距离。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'en-（使）+ dure（坚硬、持久，同 durable / during）：硬扛着撑下去，即“忍受、持久”。',
      },
    ],
    rootFamily: {
      root: 'dur-',
      meaning: '坚硬、持续',
      relatedWords: [
        { word: 'endure', zh: '忍受，持久' },
        { word: 'durable', zh: '耐用的' },
        { word: 'duration', zh: '持续时间' },
      ],
    },
    corpusId: 'gutenberg-frankenstein',
    corpusSentence: 'Few travellers could endure the bitter wind upon those northern ridges.',
  },
  {
    word: 'subtle',
    pos: 'adj.',
    phoneticUs: '/ˈsʌtl/',
    phoneticUk: '/ˈsʌtl/',
    meaningZh: '微妙的；不易察觉的；精巧的',
    meaningShort: '微妙的，隐约的',
    syllables: ['sub', 'tle'],
    examples: [
      {
        en: 'There was a subtle shift in her tone when the topic changed.',
        zh: '话题一转，她的语气出现了微妙的变化。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '拉丁语原意是“织在经线下的极细丝线”，细到几乎看不见；记住字母 b 像那根细线一样悄无声息——不发音。',
      },
    ],
    confusables: ['stable', 'sublime'],
    corpusId: 'gutenberg-pride-prejudice',
    corpusSentence: 'Only a careful observer noticed the subtle irony beneath his polite bow.',
  },
  {
    word: 'abrupt',
    pos: 'adj.',
    phoneticUs: '/əˈbrʌpt/',
    phoneticUk: '/əˈbrʌpt/',
    meaningZh: '突然的；唐突的；陡峭的',
    meaningShort: '突然的，唐突的',
    syllables: ['ab', 'rupt'],
    examples: [
      {
        en: 'The meeting came to an abrupt end when the power went out.',
        zh: '突然停电，会议戛然而止。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'ab-（离开）+ rupt（断裂，如 interrupt / erupt）：一下子拦腰折断，就是“突然的、戛然而止的”。',
      },
    ],
    rootFamily: {
      root: 'rupt-',
      meaning: '断裂、爆裂',
      relatedWords: [
        { word: 'abrupt', zh: '突然的，唐突的' },
        { word: 'interrupt', zh: '打断' },
        { word: 'erupt', zh: '喷发' },
        { word: 'corrupt', zh: '腐败的' },
      ],
    },
    corpusId: 'gutenberg-time-machine',
    corpusSentence: 'The machine halted with an abrupt jolt that threw me onto the soft grass.',
  },
  {
    word: 'gaze',
    pos: 'v. / n.',
    phoneticUs: '/ɡeɪz/',
    phoneticUk: '/ɡeɪz/',
    meaningZh: '凝视；注视',
    meaningShort: '凝视，久看',
    syllables: ['gaze'],
    examples: [
      {
        en: 'She sat by the train window, gazing out at the rain-soaked fields.',
        zh: '她坐在火车窗边，凝视着被雨水浸湿的田野。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面对比',
        text: 'glance 是一闪而过，glare 是怒目而视，gaze 则是安静、出神地久久凝视。',
      },
    ],
    confusables: ['glance', 'glare'],
    corpusId: 'gutenberg-walden',
    corpusSentence: 'I would often gaze across the calm pond until the evening stars appeared.',
  },
  {
    word: 'melancholy',
    pos: 'n. / adj.',
    phoneticUs: '/ˈmelənkɑːli/',
    phoneticUk: '/ˈmelənkəli/',
    meaningZh: '忧郁；淡淡的哀愁；忧郁的',
    meaningShort: '忧郁的，哀愁',
    syllables: ['mel', 'an', 'chol', 'y'],
    examples: [
      {
        en: 'Autumn rain always brought a gentle melancholy to the old house.',
        zh: '秋雨总给这座老房子带来一丝淡淡的忧郁。',
      },
    ],
    mnemonics: [
      {
        style: 'story',
        label: '词史小故事',
        text: '古希腊医学认为人体有四种体液，melan（黑）+ choly（胆汁），黑胆汁过多就会让人陷入“忧郁”。',
      },
    ],
    corpusId: 'gutenberg-frankenstein',
    corpusSentence: 'A deep melancholy settled upon him whenever he recalled his native valley.',
  },
  {
    word: 'solitary',
    pos: 'adj.',
    phoneticUs: '/ˈsɑːləteri/',
    phoneticUk: '/ˈsɒlətri/',
    meaningZh: '独自的；偏僻的；孤单的',
    meaningShort: '独自的，偏僻的',
    syllables: ['sol', 'i', 'tar', 'y'],
    examples: [
      {
        en: 'A solitary lighthouse stood at the end of the rocky cape.',
        zh: '一座孤零零的灯塔矗立在多岩的海角尽头。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'sol-（单独，同 solo 独奏）+ -itary：独自一人的，孤独却常带宁静感。',
      },
    ],
    rootFamily: {
      root: 'sol-',
      meaning: '单一、独自',
      relatedWords: [
        { word: 'solitary', zh: '独自的，偏僻的' },
        { word: 'solitude', zh: '独处，清静' },
        { word: 'solo', zh: '独奏，单独的' },
      ],
    },
    confusables: ['solemn', 'solid'],
    corpusId: 'gutenberg-walden',
    corpusSentence: 'A solitary loon cried out across the water before diving out of sight.',
  },
  {
    word: 'curious',
    pos: 'adj.',
    phoneticUs: '/ˈkjʊriəs/',
    phoneticUk: '/ˈkjʊəriəs/',
    meaningZh: '好奇的；稀奇的；求知欲强的',
    meaningShort: '好奇的，稀奇的',
    syllables: ['cu', 'ri', 'ous'],
    examples: [
      {
        en: 'Children are naturally curious about how everyday machines work.',
        zh: '孩子们天生对日常机器怎么运转充满好奇。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'cur-（关心、留心，同 care / accurate）+ -ious：凡事都很上心想弄明白，就是“好奇的”。',
      },
    ],
    corpusId: 'gutenberg-alice',
    corpusSentence: 'Curiouser and curiouser, cried Alice, feeling altogether too curious to turn back.',
  },
  {
    word: 'cautious',
    pos: 'adj.',
    phoneticUs: '/ˈkɔːʃəs/',
    phoneticUk: '/ˈkɔːʃəs/',
    meaningZh: '谨慎的；小心的',
    meaningShort: '谨慎的，小心的',
    syllables: ['cau', 'tious'],
    examples: [
      {
        en: 'The cat took a cautious step onto the freshly washed floor.',
        zh: '猫小心翼翼地往刚拖过的地板上迈了一步。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词族联想',
        text: 'caution（小心、警告牌上常见的词）的形容词形式：cautious。',
      },
    ],
    confusables: ['conscious', 'curious'],
    corpusId: 'gutenberg-sherlock',
    corpusSentence: 'He remained cautious in his judgement until every witness had spoken.',
  },
  {
    word: 'resemble',
    pos: 'v.',
    phoneticUs: '/rɪˈzembl/',
    phoneticUk: '/rɪˈzembl/',
    meaningZh: '与……相似；像',
    meaningShort: '相似，像',
    syllables: ['re', 'sem', 'ble'],
    examples: [
      {
        en: 'The cloud formation closely resembled a sailing ship.',
        zh: '那片云的形状非常像一艘帆船。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 're-（再）+ sembl（相同，同 similar / assemble）：看起来跟另一个一模一样，即“相似”；注意后面直接接宾语，不加 with/to。',
      },
    ],
    confusables: ['assemble'],
    corpusId: 'gutenberg-time-machine',
    corpusSentence: 'The distant ruins seemed to resemble the broken arches of a sunken palace.',
  },
  {
    word: 'persuade',
    pos: 'v.',
    phoneticUs: '/pərˈsweɪd/',
    phoneticUk: '/pəˈsweɪd/',
    meaningZh: '说服；劝说',
    meaningShort: '说服，劝服',
    syllables: ['per', 'suade'],
    examples: [
      {
        en: 'It took two hours to persuade him to try the new route.',
        zh: '花了两个小时才说服他试试那条新路线。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'per-（彻底）+ suade（甜言劝导，同 sweet 同源）：把人彻底劝甜、劝动，就是“说服”。',
      },
    ],
    confusables: ['pursue', 'prevail'],
    corpusId: 'gutenberg-pride-prejudice',
    corpusSentence: 'Nothing could persuade Elizabeth to alter her opinion without fairer proof.',
  },
  {
    word: 'delicate',
    pos: 'adj.',
    phoneticUs: '/ˈdelɪkət/',
    phoneticUk: '/ˈdelɪkət/',
    meaningZh: '精致的；脆弱的；微妙棘手的',
    meaningShort: '精致的，脆弱的',
    syllables: ['del', 'i', 'cate'],
    examples: [
      {
        en: 'Handle the delicate porcelain teacup with both hands.',
        zh: '这只精致易碎的瓷茶杯要双手捧着拿。',
      },
      {
        en: 'Negotiating the budget was a delicate matter.',
        zh: '商讨预算是一件需要谨慎拿捏的微妙事。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: '像薄胎白瓷或蝴蝶翅膀一样：既精致好看，又脆弱得需要轻拿轻放。',
      },
    ],
    confusables: ['dedicate', 'delicious'],
    corpusId: 'gutenberg-alice',
    corpusSentence: 'A delicate scent of rose petals drifted across the sunlit garden.',
  },
  {
    word: 'dread',
    pos: 'v. / n.',
    phoneticUs: '/dred/',
    phoneticUk: '/dred/',
    meaningZh: '极度畏惧；提心吊胆；恐惧',
    meaningShort: '畏惧，发怵',
    syllables: ['dread'],
    examples: [
      {
        en: 'He dreaded Monday morning meetings more than anything else.',
        zh: '比起别的事，他最发怵周一早上的例会。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: 'dreadful（可怕的、糟透了的）去掉 -ful 就是动词/名词 dread：想到还没发生的事就心里发怵。',
      },
    ],
    confusables: ['thread', 'tread'],
    corpusId: 'gutenberg-frankenstein',
    corpusSentence: 'I waited in silent dread for the heavy footsteps to reach the landing.',
  },
  {
    word: 'vanish',
    pos: 'v.',
    phoneticUs: '/ˈvænɪʃ/',
    phoneticUk: '/ˈvænɪʃ/',
    meaningZh: '突然消失；消逝',
    meaningShort: '消失，不见踪影',
    syllables: ['van', 'ish'],
    examples: [
      {
        en: 'The rabbit vanished into the tall grass before I could take a photo.',
        zh: '我还没来得及拍照，兔子就钻进高草丛消失不见了。',
      },
    ],
    mnemonics: [
      {
        style: 'root',
        label: '词根拆解',
        text: 'van-（空，同 vacant / vain）+ -ish（动词后缀）：一下子变空，就是“突然消失”，比 disappear 更有画面感。',
      },
    ],
    confusables: ['banish', 'varnish'],
    corpusId: 'gutenberg-alice',
    corpusSentence: 'The Cheshire Cat vanished quite slowly, beginning with the end of the tail.',
  },
  {
    word: 'tranquil',
    pos: 'adj.',
    phoneticUs: '/ˈtræŋkwɪl/',
    phoneticUk: '/ˈtræŋkwɪl/',
    meaningZh: '宁静的；平静的；安详的',
    meaningShort: '宁静的，平静的',
    syllables: ['tran', 'quil'],
    examples: [
      {
        en: 'Early morning is the most tranquil hour by the lake.',
        zh: '清晨是湖边最宁静的时刻。',
      },
    ],
    mnemonics: [
      {
        style: 'imagery',
        label: '画面记忆',
        text: 'tran-（彻底）+ quil（安静，同 quiet 同源）：水面一丝波纹都没有的宁静，就是 tranquil。',
      },
    ],
    corpusId: 'gutenberg-walden',
    corpusSentence: 'The evening remained tranquil, reflecting the dark pines like a mirror.',
  },
];
