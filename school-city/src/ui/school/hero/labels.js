import { currentLang } from '../../../i18n/index.js';
export const heroLang = ()=>currentLang() === 'zh' ? 'zh' : 'en';
export const say = (l)=>l[heroLang()];
const WORDS = {
    hero: {
        zh: '学习者',
        en: 'Learner'
    },
    heroTitle: {
        zh: '小学习者',
        en: 'Little Learner'
    },
    level: {
        zh: '等级',
        en: 'Level'
    },
    levelUp: {
        zh: '升级！',
        en: 'LEVEL UP!'
    },
    newGear: {
        zh: '获得新装备',
        en: 'New gear'
    },
    stored: {
        zh: '放进了行囊（已有更好的）',
        en: 'Packed away (you wear a better one)'
    },
    setDone: {
        zh: '套装完成！',
        en: 'Set complete!'
    },
    xp: {
        zh: '经验',
        en: 'XP'
    },
    slots: {
        zh: '装备',
        en: 'Gear'
    },
    empty: {
        zh: '空',
        en: 'Empty'
    },
    emptyHint: {
        zh: '学会一个技能来获得',
        en: 'Learn a skill to earn one'
    },
    stats: {
        zh: '能力雷达',
        en: 'Skill radar'
    },
    mastery: {
        zh: '各领域掌握度',
        en: 'Mastery by strand'
    },
    sets: {
        zh: '套装加成',
        en: 'Set bonuses'
    },
    noSets: {
        zh: '学完一个领域的全部技能，得到套装加成。',
        en: 'Learn every skill of a strand to earn a set bonus.'
    },
    noSkills: {
        zh: '这个领域的技能还在准备中',
        en: 'Skills for this strand are on their way'
    },
    close: {
        zh: '关闭',
        en: 'Close'
    },
    goSchool: {
        zh: '去学校',
        en: 'Go to school'
    },
    follow: {
        zh: '镜头跟随',
        en: 'Follow camera'
    },
    walk: {
        zh: '点地面走路',
        en: 'Tap ground to walk'
    },
    walkOn: {
        zh: '点地面，学习者就走过去',
        en: 'Tap the ground and the learner walks there'
    },
    owned: {
        zh: '件装备',
        en: 'pieces of gear'
    },
    unlocks: {
        zh: '学会可得',
        en: 'Unlocks'
    },
    worn: {
        zh: '已穿戴',
        en: 'Worn'
    },
    gearOf: {
        zh: '获得',
        en: 'Earned'
    },
    total: {
        zh: '总掌握度',
        en: 'Overall mastery'
    },
    learnedOf: {
        zh: '已学',
        en: 'learned'
    },
    arrived: {
        zh: '到学校了，开始学习！',
        en: 'At school. Time to study!'
    },
    cannot: {
        zh: '走不到那里',
        en: 'Cannot walk there'
    },
    found: {
        zh: '发现',
        en: 'Found'
    },
    places: {
        zh: '探索发现',
        en: 'Discoveries'
    },
    placesHint: {
        zh: '在城里走一走，靠近这些地方就能发现它们。点已发现的地方，镜头会飞过去。',
        en: 'Walk around town. Get close to a place to find it. Tap one you have found to fly the camera there.'
    },
    locate: {
        zh: '定位',
        en: 'Show on map'
    },
    hiddenNook: {
        zh: '一个隐藏的角落',
        en: 'A hidden nook'
    },
    hello: {
        zh: '你好！',
        en: 'Hi!'
    },
    bag: {
        zh: '学习者背包',
        en: "Learner's backpack"
    },
    tabCards: {
        zh: '技能卡',
        en: 'Skill cards'
    },
    tabGear: {
        zh: '装备与掌握',
        en: 'Gear & mastery'
    },
    tabPlaces: {
        zh: '探索发现',
        en: 'Discoveries'
    }
};
export const word = (k)=>WORDS[k][heroLang()];
