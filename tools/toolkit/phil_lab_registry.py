#!/usr/bin/env python3
"""Philosopher's Lab models 47–136 → the Thinking Lab card's registry (tools/toolkit/phil-models.js).

    python3 tools/toolkit/phil_lab_registry.py      # rewrite the one generated line in phil-models.js

Titles, thinkers, sources and level names come from the Lab's own catalogue (philosophy/models/lab.min.js), so they
stay in step with the pages. Added by hand here, per model: an English title, the compass places it fits, and the
everyday words a question would use (so "市场为什么会失灵？" finds Akerlof, not only the classic models)."""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LAB = os.path.join(R, 'philosophy', 'models', 'lab.min.js'); REG = os.path.join(R, 'tools', 'toolkit', 'phil-models.js')

E, P, M, L, PO, LI = 'philosophy.epistemology', 'philosophy.ethics', 'philosophy.metaphysics', 'philosophy.logic', 'philosophy.political', 'philosophy.life'
EC, CU, WB, PA = 'society.economy', 'society.culture', 'society.wellbeing', 'society.participation'
SY, LV, DE, DS = 'systems.systems', 'systems.leverage', 'systems.decision', 'systems.design'
ME, CI, MS = 'nature.method', 'nature.method.causal-inference', 'nature.measurement'
PD, PM, PL, PE, PEn = 'psychology.development', 'psychology.motivation', 'psychology.learning', 'psychology.emotion', 'psychology.environment'
KC = 'knowledge.classification'

# id: (English title, compass places, question words)
T = {
 'aristotle_mean': ('Aristotle · The Golden Mean', [P, LI], ['中道', '适度', '恰到好处', '过度', '勇敢', '德性', '美德', 'virtue', 'mean', 'moderation', 'balance']),
 'epicurus': ('Epicurus · Kinds of Pleasure', [P, LI, WB], ['快乐', '欲望', '幸福', '满足', '宁静', '想要', 'pleasure', 'desire', 'happiness', 'tranquility']),
 'stoic_control': ('The Stoics · What Is Up to Us', [P, LI, PE], ['控制', '焦虑', '担心', '情绪', '接受', '无能为力', 'control', 'anxiety', 'worry', 'stoic', 'accept']),
 'hobbes': ('Hobbes · The Social Contract', [PO], ['契约', '国家', '政府', '秩序', '暴力', '安全', '权力', '无政府', 'contract', 'state', 'government', 'order', 'leviathan']),
 'locke_rights': ('Locke · Natural Rights and Property', [PO, P], ['权利', '财产', '所有权', '劳动', '天赋人权', '私有', 'rights', 'property', 'ownership', 'labour']),
 'rousseau': ('Rousseau · The General Will', [PO], ['公意', '民主', '集体', '多数', '人民', '投票', 'general will', 'democracy', 'majority', 'people']),
 'nozick_entitlement': ('Nozick · Entitlement and Distribution', [PO, P, EC], ['分配', '公平', '税', '财富', '应得', '再分配', 'distribution', 'fair', 'tax', 'wealth', 'deserve']),
 'sen_capability': ('Sen · The Capability Approach', [P, PO, WB], ['贫困', '发展', '能力', '机会', '福祉', '不平等', 'poverty', 'capability', 'opportunity', 'well-being', 'inequality']),
 'gilligan_care': ('Gilligan · The Ethics of Care', [P, PEn], ['关怀', '照顾', '关系', '同理心', '责任', '女性', 'care', 'relationship', 'empathy', 'responsibility']),
 'macintyre': ('MacIntyre · Practices and Virtues', [P, CU], ['实践', '传统', '德性', '技艺', '内在价值', '意义', 'practice', 'tradition', 'virtue', 'craft']),
 'parmenides': ('Parmenides · Being', [M, L], ['存在', '有', '无', '变化', '虚无', '真理', 'being', 'nothing', 'exist', 'change']),
 'heraclitus': ('Heraclitus · Everything Flows', [M], ['变化', '流动', '对立', '永恒', '河流', '万物', 'change', 'flux', 'river', 'opposites']),
 'democritus': ('Democritus · Atoms and the Void', [M, 'nature'], ['原子', '物质', '构成', '粒子', '虚空', '组成', 'atom', 'matter', 'particle', 'void']),
 'aquinas': ('Aquinas · Essence and Existence', [M], ['本质', '存在', '上帝', '神', '是什么', 'essence', 'existence', 'god']),
 'berkeley': ('Berkeley · To Be Is to Be Perceived', [M, E], ['感知', '物质', '真实', '没人看见', '存在', '唯心', 'perceive', 'matter', 'real', 'idealism']),
 'merleau_ponty': ('Merleau-Ponty · The Lived Body', [E, M], ['身体', '知觉', '触摸', '感觉', '具身', 'body', 'perception', 'touch', 'embodied']),
 'levinas': ('Levinas · The Face of the Other', [P], ['他人', '他者', '责任', '面孔', '尊重', '陌生人', 'other', 'face', 'responsibility', 'stranger']),
 'camus': ('Camus · The Absurd', [LI, P], ['荒诞', '意义', '无意义', '人生', '反抗', '西西弗', 'absurd', 'meaning', 'meaningless', 'life', 'sisyphus']),
 'whitehead': ('Whitehead · Process', [M, SY], ['过程', '事件', '生成', '关系', '变化', 'process', 'event', 'becoming', 'relation']),
 'deleuze': ('Deleuze · Difference and Becoming', [M], ['差异', '生成', '块茎', '网络', '多元', 'difference', 'becoming', 'rhizome', 'network']),
 'austin_speech': ('Austin · How to Do Things with Words', [L, CU], ['说话', '承诺', '言语', '话语', '行为', '道歉', 'speech act', 'promise', 'words', 'utterance']),
 'searle_taxonomy': ('Searle · Kinds of Speech Acts', [L], ['言语', '请求', '命令', '断言', '表达', 'speech act', 'request', 'command', 'assert']),
 'grice': ('Grice · Implicature and Cooperation', [L, CU], ['言外之意', '暗示', '对话', '沟通', '误解', '潜台词', 'implicature', 'conversation', 'communication', 'hint']),
 'gadamer': ('Gadamer · The Fusion of Horizons', [E, CU], ['理解', '解释', '偏见', '阅读', '经典', '视域', 'understand', 'interpret', 'prejudice', 'reading']),
 'ricoeur': ('Ricoeur · Narrative Identity', [LI, M], ['故事', '叙事', '身份', '自我', '我是谁', '人生经历', 'story', 'narrative', 'identity', 'self']),
 'saussure': ('Saussure · The Linguistic Sign', [L, KC], ['符号', '语言', '词', '意义', '能指', '任意', 'sign', 'language', 'word', 'signifier']),
 'peirce_semiotics': ('Peirce · Icon, Index, Symbol', [L, E], ['符号', '图标', '标志', '象征', '指示', 'sign', 'icon', 'index', 'symbol']),
 'derrida': ('Derrida · Différance', [L, M], ['解构', '意义', '文本', '差异', '二元对立', 'deconstruction', 'meaning', 'text', 'difference']),
 'bourdieu': ('Bourdieu · Habitus and Field', [CU, PO], ['阶层', '品味', '文化资本', '习惯', '出身', '教育', '不平等', 'class', 'taste', 'capital', 'habitus']),
 'goffman': ('Goffman · The Presentation of Self', [CU, PE], ['形象', '面子', '表演', '印象', '社交', '人设', '前台', 'impression', 'face', 'performance', 'self-presentation']),
 'lakatos': ('Lakatos · Research Programmes', [ME, E], ['科学', '理论', '研究', '进步', '退化', '纲领', 'science', 'theory', 'research', 'progress']),
 'feyerabend': ('Feyerabend · Against Method', [ME, E], ['科学方法', '规则', '多元', '怎么都行', '方法', 'method', 'science', 'anything goes', 'pluralism']),
 'bayesian': ('Bayesian Reasoning', [E, ME, DE], ['概率', '证据', '相信', '更新', '可能性', '先验', '判断', 'probability', 'evidence', 'belief', 'update', 'bayes']),
 'hempel_raven': ('Hempel · The Raven Paradox', [ME, L], ['证据', '确证', '乌鸦', '支持', '检验', 'evidence', 'confirmation', 'raven', 'test']),
 'newcomb': ("Newcomb's Problem", [DE, L, 'philosophy.metaphysics.free-will'], ['决策', '选择', '预测', '两难', '理性', 'decision', 'choice', 'predict', 'dilemma', 'rational']),
 'prisoner_dilemma': ("The Prisoner's Dilemma", [DE, P, EC], ['合作', '背叛', '信任', '博弈', '竞争', '两难', 'cooperate', 'defect', 'trust', 'game theory', 'dilemma']),
 'zeno': ("Zeno's Paradoxes of Motion", [L, M], ['运动', '无限', '悖论', '芝诺', '追不上', '飞矢', 'motion', 'infinity', 'paradox', 'achilles']),
 'hilbert_hotel': ("Hilbert's Infinite Hotel", [L, M], ['无限', '无穷', '集合', '悖论', '数学', 'infinity', 'infinite', 'set', 'paradox']),
 'monty_hall': ('The Monty Hall Problem', [L, DE], ['概率', '换不换', '三扇门', '运气', '直觉', 'probability', 'switch', 'doors', 'chance']),
 'simpson_paradox': ("Simpson's Paradox", [CI, MS, E], ['统计', '数据', '平均', '误导', '相关', '混杂', 'statistics', 'data', 'average', 'misleading', 'correlation', 'confounder']),
 'smith_invisible_hand': ('Adam Smith · The Invisible Hand', [EC], ['市场', '自利', '价格', '供求', '自由市场', '分工', 'market', 'self-interest', 'price', 'supply', 'demand', '市场经济']),
 'ricardo_comparative': ('Ricardo · Comparative Advantage', [EC], ['贸易', '分工', '专业化', '机会成本', '进口', '出口', 'trade', 'specialization', 'opportunity cost', 'export']),
 'nash_equilibrium': ('Nash Equilibrium', [DE, EC], ['博弈', '策略', '均衡', '竞争', '最优', 'game theory', 'strategy', 'equilibrium', 'competition']),
 'keynes_multiplier': ('Keynes · The Multiplier', [EC], ['经济危机', '消费', '投资', '失业', '刺激', '衰退', 'recession', 'spending', 'investment', 'unemployment', 'stimulus']),
 'schumpeter_destruction': ('Schumpeter · Creative Destruction', [EC, DS], ['创新', '创业', '淘汰', '企业家', '颠覆', '新技术', 'innovation', 'entrepreneur', 'disruption', 'technology']),
 'hayek_prices': ('Hayek · Prices as Knowledge', [EC, E], ['价格', '市场', '计划经济', '知识', '自发秩序', 'price', 'market', 'planning', 'knowledge', 'spontaneous order']),
 'friedman_monetarism': ('Friedman · Monetarism', [EC], ['通货膨胀', '通胀', '货币', '印钱', '物价', '央行', 'inflation', 'money', 'prices', 'central bank']),
 'akerlof_lemons': ('Akerlof · The Market for Lemons', [EC, DE], ['信息不对称', '二手车', '质量', '市场失灵', '骗', '逆向选择', 'asymmetric information', 'used car', 'quality', 'market failure', '失灵', '劣质', '次品']),
 'coase_transaction': ('Coase · Transaction Costs', [EC, PO], ['产权', '外部性', '污染', '交易成本', '谈判', '企业', 'property rights', 'externality', 'pollution', 'transaction cost']),
 'ostrom_commons': ('Ostrom · Governing the Commons', [EC, PO, PA], ['公共资源', '公地', '共享', '治理', '社区', '过度使用', 'commons', 'shared', 'governance', 'community']),
 'kahneman_prospect': ('Kahneman & Tversky · Prospect Theory', [DE, PE, EC], ['损失', '风险', '偏差', '决策', '心理', '亏', '得失', 'loss aversion', 'risk', 'bias', 'decision']),
 'thaler_nudge': ('Thaler · Nudge', [DE, EC, PM], ['助推', '默认', '习惯', '引导', '行为改变', '选择', 'nudge', 'default', 'habit', 'behaviour change', 'choice']),
 'simon_bounded': ('Simon · Bounded Rationality', [DE, PL], ['理性', '决策', '满意', '信息太多', '够好', '选择困难', 'rationality', 'decision', 'satisficing', 'good enough']),
 'tobin_portfolio': ('Tobin · Portfolio Choice', [EC, DE], ['投资', '风险', '分散', '理财', '鸡蛋', '回报', 'investment', 'risk', 'diversify', 'portfolio', 'return']),
 'solow_growth': ('Solow · Economic Growth', [EC], ['经济增长', '发展', '技术进步', '资本', '富裕', '生产率', 'growth', 'development', 'technology', 'capital', 'productivity']),
 'weber_ideal_type': ('Weber · Ideal Types', [CU, KC, PO], ['分类', '权威', '官僚', '社会学', '类型', '理想型', 'ideal type', 'authority', 'bureaucracy', 'classification']),
 'durkheim_solidarity': ('Durkheim · Social Solidarity', [CU, PA], ['团结', '分工', '社会', '凝聚', '共同体', 'solidarity', 'division of labour', 'society', 'cohesion']),
 'simmel_dyad_triad': ('Simmel · Dyads and Triads', [CU, PE], ['关系', '三个人', '两个人', '群体', '第三者', 'dyad', 'triad', 'group', 'relationship']),
 'mead_self': ('Mead · The Social Self', [PD, CU], ['自我', '角色', '社会化', '他人眼光', '成长', 'self', 'role', 'socialization', 'others']),
 'cooley_looking_glass': ('Cooley · The Looking-Glass Self', [PD, PE], ['自我', '别人怎么看', '评价', '自尊', '形象', '在意', 'self-image', 'others', 'self-esteem', 'judgment', '从众', '随大流', '跟风', '面子']),
 'parsons_agil': ('Parsons · The AGIL System', [CU, SY], ['社会系统', '功能', '结构', '制度', '整合', 'social system', 'function', 'structure', 'institution']),
 'merton_manifest_latent': ('Merton · Manifest and Latent Functions', [CU, SY], ['意外后果', '副作用', '功能', '制度', '没想到', 'unintended consequences', 'side effect', 'function', 'institution']),
 'granovetter_weak_ties': ('Granovetter · The Strength of Weak Ties', [PA, CU], ['人脉', '关系', '找工作', '弱关系', '网络', '机会', 'network', 'weak ties', 'job', 'connections']),
 'milgram_small_world': ('Milgram · The Small World', [PA, SY], ['六度', '人脉', '网络', '认识', '世界很小', 'six degrees', 'network', 'small world', 'connections']),
 'schelling_segregation': ('Schelling · Segregation', [CU, SY, PO], ['隔离', '分化', '偏好', '邻居', '涌现', '圈子', 'segregation', 'preference', 'neighbours', 'emergence']),
 'olson_collective_action': ('Olson · The Logic of Collective Action', [PO, EC, PA], ['搭便车', '集体行动', '团队', '公共物品', '没人干', 'free rider', 'collective action', 'team', 'public good']),
 'putnam_social_capital': ('Putnam · Social Capital', [PA, CU, WB], ['社会资本', '信任', '社区', '参与', '孤独', '互助', 'social capital', 'trust', 'community', 'participation']),
 'piaget_cognitive': ('Piaget · Cognitive Development', [PD, PL], ['儿童', '发展', '认知', '学习', '守恒', '阶段', 'child', 'development', 'cognition', 'learning', 'stages']),
 'vygotsky_zpd': ('Vygotsky · The Zone of Proximal Development', [PL, PD], ['学习', '教学', '脚手架', '帮助', '最近发展区', '老师', 'learning', 'teaching', 'scaffolding', 'zpd']),
 'skinner_operant': ('Skinner · Operant Conditioning', [PL, PM], ['奖励', '惩罚', '强化', '习惯', '上瘾', '行为', 'reward', 'punishment', 'reinforcement', 'habit', 'addiction']),
 'pavlov_classical': ('Pavlov · Classical Conditioning', [PL], ['条件反射', '联想', '习惯', '恐惧', '铃声', 'conditioning', 'association', 'reflex', 'habit']),
 'bandura_social_learning': ('Bandura · Social Learning', [PL, PD, PM], ['模仿', '榜样', '观察', '自我效能', '学习', 'imitation', 'role model', 'observation', 'self-efficacy', '从众', '跟风', '模仿别人']),
 'bowlby_attachment': ('Bowlby · Attachment', [PD, PE, PEn], ['依恋', '安全感', '亲子', '父母', '关系', '分离', 'attachment', 'security', 'parent', 'relationship']),
 'festinger_dissonance': ('Festinger · Cognitive Dissonance', [PE, E], ['矛盾', '自我安慰', '找借口', '态度', '合理化', '不一致', 'dissonance', 'rationalize', 'attitude', 'excuse', '借口', '找理由']),
 'maslow_needs': ('Maslow · The Hierarchy of Needs', [PM, WB], ['需要', '动机', '自我实现', '安全', '归属', '尊重', 'needs', 'motivation', 'self-actualization', 'belonging']),
 'ebbinghaus_forgetting': ('Ebbinghaus · The Forgetting Curve', [PL, 'life.productivity'], ['遗忘', '记忆', '复习', '背单词', '记不住', '间隔重复', 'forgetting', 'memory', 'review', 'spaced repetition', '忘', '背', '记不住单词']),
 'baddeley_working_memory': ('Baddeley · Working Memory', [PL], ['工作记忆', '注意力', '专注', '记忆', '多任务', 'working memory', 'attention', 'focus', 'multitasking']),
 'montesquieu_separation': ('Montesquieu · The Separation of Powers', [PO], ['三权分立', '权力', '制衡', '宪法', '司法', '腐败', 'separation of powers', 'checks and balances', 'constitution']),
 'arrow_impossibility': ("Arrow's Impossibility Theorem", [PO, DE], ['投票', '选举', '民主', '集体决策', '公平', '排序', 'voting', 'election', 'democracy', 'social choice']),
 'downs_median_voter': ('Downs · The Median Voter', [PO], ['选举', '政党', '中间派', '选民', '竞选', 'election', 'party', 'median voter', 'campaign']),
 'nye_soft_power': ('Nye · Soft Power', [PO, CU], ['软实力', '影响力', '文化', '外交', '吸引力', '国家', 'soft power', 'influence', 'culture', 'diplomacy']),
 'mcluhan_medium': ('McLuhan · The Medium Is the Message', [CU], ['媒体', '媒介', '手机', '社交媒体', '传播', '信息', 'media', 'medium', 'social media', 'communication']),
 'rogers_diffusion': ('Rogers · The Diffusion of Innovations', [CU, DS], ['推广', '流行', '新产品', '采用', '传播', '早期用户', 'diffusion', 'adoption', 'trend', 'early adopters']),
 'senge_learning_org': ('Senge · The Learning Organization', [SY, LV, 'life.productivity'], ['团队', '组织', '系统思考', '学习', '治标不治本', 'team', 'organization', 'systems thinking', 'learning']),
 'christensen_disruption': ('Christensen · Disruptive Innovation', [DS, EC], ['颠覆', '创新', '大公司', '竞争', '被淘汰', '创业', 'disruption', 'innovation', 'competition', 'startup']),
 'bertalanffy_gst': ('Bertalanffy · General Systems Theory', [SY], ['系统', '整体', '部分', '开放系统', '平衡', 'system', 'whole', 'parts', 'open system']),
 'wiener_cybernetics': ('Wiener · Cybernetics', [SY, LV], ['反馈', '控制', '调节', '目标', '自动', '纠偏', 'feedback', 'control', 'regulation', 'cybernetics']),
 'forrester_system_dynamics': ('Forrester · System Dynamics', [SY, LV, DE], ['存量', '流量', '反馈回路', '延迟', '牛鞭效应', '供应链', 'stock', 'flow', 'feedback loop', 'delay', 'bullwhip']),
 'holland_cas': ('Holland · Complex Adaptive Systems', [SY], ['涌现', '复杂', '群体', '自组织', '鸟群', '规则', 'emergence', 'complex', 'self-organization', 'flocking']),
 'lorenz_chaos': ('Lorenz · Chaos', [SY, 'nature'], ['混沌', '蝴蝶效应', '预测', '不确定', '天气', '敏感', 'chaos', 'butterfly effect', 'predict', 'uncertainty', 'weather']),
}

def dec(x): return re.sub(r'\\u([0-9A-Fa-f]{4})|\\x([0-9A-Fa-f]{2})', lambda m: chr(int(m.group(1) or m.group(2), 16)), x)

def catalogue():
    s = open(LAB, encoding='utf-8').read()
    hits = [(m.start(), int(m.group(1)), m.group(2)) for m in re.finditer(r'\bid:(\d+),slug:"([^"]+)"', s)]
    out = []
    for k, (st, i, slug) in enumerate(hits):
        if i < 47: continue
        b = dec(s[st:(hits[k + 1][0] if k + 1 < len(hits) else len(s))])
        g = lambda f: (re.search(f + r':"([^"]*)"', b) or [None, ''])[1]
        levels = [x.strip() for x in g('levelsSummary').split('·') if x.strip()]
        out.append({'n': i, 'id': slug[len('minest_'):], 'file': slug + '.html', 'who': g('philosopher'), 'zh': g('title'), 'src': g('source'), 'levels': levels})
    return out

def main():
    cat = catalogue(); missing = [c['id'] for c in cat if c['id'] not in T]
    assert not missing, 'no hand-written entry for: %s' % missing
    assert len(cat) == 90 and [c['n'] for c in cat] == list(range(47, 137)), 'expected models 47–136'
    rows = []
    for c in cat:
        en, fits, kw = T[c['id']]
        assert os.path.exists(os.path.join(R, 'philosophy', 'models', c['file'])), c['file']
        rows.append({'id': c['id'], 'file': c['file'], 'who': c['who'], 'zh': c['zh'], 'en': en, 'src': c['src'], 'levels': c['levels'], 'fits': fits, 'kw': kw, 'lab': c['n']})
    line = '  M = M.concat(' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ');   // generated by tools/toolkit/phil_lab_registry.py — edit the table there\n'
    s = open(REG, encoding='utf-8').read()
    s2, n = re.subn(r'  M = M\.concat\(\[.*?\]\);[^\n]*\n', lambda _: line, s, flags=re.S)
    assert n == 1, 'the generated line was not found once in phil-models.js'
    open(REG, 'w', encoding='utf-8').write(s2)
    print('phil-models.js: %d Philosopher\'s Lab models (47–136) written' % len(rows))

if __name__ == '__main__':
    main()
