Bobby.fanpai = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  const STATS_KEY = "bobby_fanpai_stats_v1";
  const ROUND_COUNT = 6;
  const TIME_PER_Q_MS = 10000;

  // 全部取材自 Bobby 语料库原梗的「翻牌子选解法」题库
  const QUESTIONS = [
    {
      topic: "微积分 · 极限",
      image: "assets/fanpai/q1.webp",
      prompt: "求极限（0/0 型，别给我算成 0！）",
      formula: "lim(x→0) (eˣ − 1 − x) / x²",
      options: [
        { label: "泰勒展开到 x² 项", tier: "god", line: "介不就对了嘛！eˣ = 1+x+x²/2+o(x²)，两秒出 1/2，这才叫降维打击！" },
        { label: "连洛两次洛必达", tier: "fail", line: "这题还洛两次？！你就被筛选了！泰勒展开直接秒的事儿，非要洛到手软！" },
        { label: "等价无穷小 eˣ−1 ~ x", tier: "fail", line: "分子直接抵消算成 0 了？！精度不够！下周站教室后头听课去！" },
        { label: "代 x=0.001 瞎估", tier: "fail", line: "高考让你带计算器了吗？小废物，笔拿起来正经展开！" }
      ]
    },
    {
      topic: "线性代数 · 特征多项式",
      image: "assets/fanpai/q2.webp",
      prompt: "已知 n 阶矩阵 R(A)=1，tr(A)=2，求特征多项式",
      formula: "|λEₙ − A| = ?",
      options: [
        { label: "秩-零化度定理 + 迹秒杀", tier: "god", line: "啊？……哦。……哦——！行，直接看出 n−1 个 0 和一个 2，这回 Bobby 被筛选了！" },
        { label: "A=UVᵀ + 行列式降阶公式", tier: "pass", line: "不错！降阶公式全文背诵到位了，得出 λⁿ⁻¹(λ−2)，躲过筛选！" },
        { label: "按第一行硬展开 n 阶行列式", tier: "fail", line: "硬展开 n 阶行列式？你展到明天中午 12:40 也展不完，直接被筛选！" },
        { label: "硬设 n² 个未知数联立", tier: "fail", line: "装 GPS 了嘛？自个儿定位清楚嘛？这题设元素算，你已经被筛选两次了！" }
      ]
    },
    {
      topic: "解析几何 · 圆锥曲线",
      image: "assets/fanpai/q3.webp",
      prompt: "椭圆与直线交于 A, B，证斜率之和 k_PA + k_PB 为定值",
      formula: "x²/a² + y²/b² = 1，过定点 P",
      options: [
        { label: "平移坐标系 + 齐次化联立", tier: "god", line: "齐次化一上，韦达定理两行收工！瞧见没，我也从未水课，是吧？" },
        { label: "硬求 M 点坐标再代入", tier: "fail", line: "这题求了 M 点坐标你就被筛选了！台下有谁被筛选两次的？举手我看看！" },
        { label: "求根公式把 A, B 全解出来", tier: "fail", line: "草稿纸写穿三张都化简不完！分不高说明考试策略没到位！" },
        { label: "随便代个特值写“显然”", tier: "fail", line: "解答题你也敢写“显然”？你当批卷老师瞎啊？重做！" }
      ]
    },
    {
      topic: "立体几何 · 空间角",
      image: "assets/fanpai/q4.webp",
      prompt: "正方体中求异面直线夹角与二面角余弦值",
      formula: "ABCD−A₁B₁C₁D₁，点 E 为中点",
      options: [
        { label: "建系上空间向量直接算", tier: "pass", line: "这就对了！这题不用空间向量你就被筛选了，老老实实算坐标稳拿满分！" },
        { label: "作 5 条辅助线硬找平面角", tier: "fail", line: "考场上找辅助线找得满头大汗，时间全耗光了——直接被筛选！" },
        { label: "拿量角器贴卷子上量", tier: "fail", line: "您厉害您厉害，出门脑子都不带！卷子是斜二测画法你量嘛呢？" },
        { label: "目测猜个 √2/2 蒙混过关", tier: "fail", line: "糊弄我呢？这题瞎猜，期末回来两节课虐待你绝对够了！" }
      ]
    },
    {
      topic: "考前必读 · 复数",
      image: "assets/fanpai/q5.webp",
      prompt: "《考前必读》送分题！求 z²⁰²⁶ 的虚部",
      formula: "z = (1 + i) / (1 − i)",
      options: [
        { label: "先化简 z=i，周期算得虚部 0", tier: "pass", line: "好棒呀~太厉害了~我就是要鼓励式教学~复数题就得这么稳！" },
        { label: "答：z²⁰²⁶ = −1，虚部是 −i", tier: "fail", line: "错复数题我剁了你！虚部不带 i！第一题错了的站起来互相举报！" },
        { label: "二项式定理硬展开 2026 次", tier: "fail", line: "6 月 6 号给你讲原题，6 月 7 号你还要硬展开？直接被筛选！" },
        { label: "把 i² 当成 +1 算成 1", tier: "fail", line: "诶~气笑了！要是复数题错了就枪毙，你现在已经没了！" }
      ]
    },
    {
      topic: "微积分 · 定积分",
      image: "assets/fanpai/q6.webp",
      prompt: "对称区间定积分，一眼看出答案！",
      formula: "∫[−1,1] (x⁵ cos x + √(1−x²)) dx",
      options: [
        { label: "奇偶性消前项 + 半圆面积 π/2", tier: "god", line: "啊？……哦——！奇函数归零加半圆面积秒杀 π/2，不错，没被筛选！" },
        { label: "对 x⁵ cos x 分部积分五次", tier: "fail", line: "对称区间不看奇偶性，还分部积分五次？你已经被筛选得透透的了！" },
        { label: "令 x = sin t 全程三角换元", tier: "pass", line: "能算出来，但有点儿笨——考场这么写铃都响了，勉强算你躲过一劫！" },
        { label: "忘了 dx 随便凑个原函数", tier: "fail", line: "积分别漏 dx！过程不写答案硬填，已经没什么能说的了……" }
      ]
    },
    {
      topic: "数列 · 求和",
      image: "assets/fanpai/q7.webp",
      prompt: "求数列前 n 项和（别选错！）",
      formula: "Sₙ = Σ(k=1..n) 1 / [k(k+1)]",
      options: [
        { label: "裂项相消 1/k − 1/(k+1)", tier: "pass", line: "得嘞！两秒消成 1 − 1/(n+1)，算你有点悟性，没白费我口水！" },
        { label: "通分把 n 个分式硬相加", tier: "fail", line: "硬通分？这题这样算你就被筛选了！回去翻《伟伟道来》第 4 册！" },
        { label: "套等比数列求和公式", tier: "fail", line: "眼睛是心灵的窗户，我觉得你窗户该擦擦了！这哪儿等比了？" },
        { label: "数学归纳法先猜再证明", tier: "pass", line: "大炮打蚊子，太绕了！虽然也能证出来，但下回直接裂项相消！" }
      ]
    },
    {
      topic: "微积分 · 无穷小",
      image: "assets/fanpai/q8.webp",
      prompt: "求极限（注意展开阶数！）",
      formula: "lim(x→0) (sin x − x) / x³",
      options: [
        { label: "sin x 泰勒展开到 x³ 项", tier: "god", line: "漂亮！sin x = x − x³/6 + o(x³)，一秒出 −1/6，精准压制！" },
        { label: "等价无穷小 sin x ~ x", tier: "fail", line: "加减法里瞎用一阶等价无穷小？抵消完了！直接被筛选！" },
        { label: "连用三次洛必达法则", tier: "fail", line: "洛一次不够还洛三次？这题这样算你就被筛选了，菜就多练！" },
        { label: "拆成 sin x/x³ − 1/x² 分别算", tier: "fail", line: "∞ − ∞ 你还拆开算极限？教育的本质就是重复，这我都讲三遍了！" }
      ]
    },
    {
      topic: "微积分 · 区间再现",
      image: "assets/fanpai/q9.webp",
      prompt: "定积分经典秒杀题！求下式的值",
      formula: "∫[0, π/2] sin x / (sin x + cos x) dx",
      options: [
        { label: "区间再现 x → π/2 − x 相加秒杀 π/4", tier: "god", line: "啊？……哦——！两式一加直接 2I = π/2，秒出 π/4，这题你把 Bobby 筛选了！" },
        { label: "万能公式 t = tan(x/2) 硬积到天亮", tier: "fail", line: "上万能公式？你积到明天早自习都化不出来，直接被筛选！" },
        { label: "强行分部积分转圈圈", tier: "fail", line: "分部积分越分越乱，装 GPS 了嘛？自个儿定位清楚嘛？" },
        { label: "分子分母把 sin x 约掉", tier: "fail", line: "加法里的项你也敢约分？！上帝把智慧撒满人间，偏给你打了把伞！" }
      ]
    },
    {
      topic: "导数 · 切线放缩",
      image: "assets/fanpai/q10.webp",
      prompt: "导数恒成立求参（别分类讨论八百页！）",
      formula: "∀x∈R, eˣ − ax ≥ 1, 求 a",
      options: [
        { label: "切线放缩 / 必要条件探路 f'(0)=0", tier: "god", line: "绝了！先看 x=0 处相切直接锁死 a=1，再用 eˣ ≥ x+1 秒证，丝滑！" },
        { label: "分 a>1, a=1, 0<a<1, a<0 硬求导", tier: "pass", line: "能做出来，但写完铃都响了！下回先必要条件探路，别傻讨论！" },
        { label: "画个草图直接写“由图显然 a=1”", tier: "fail", line: "大题你也敢写“由图显然”？批卷老师一红叉给你筛选出去了！" },
        { label: "两边直接取对数 ln(eˣ − ax) ≥ 0", tier: "fail", line: "eˣ − ax 保证大于 0 了吗就乱取对数？直接被筛选！" }
      ]
    },
    {
      topic: "数列 · 递推通项",
      image: "assets/fanpai/q11.webp",
      prompt: "递推数列求通项公式（2 秒构造）",
      formula: "a₁ = 1, aₙ₊₁ = 2aₙ + 1",
      options: [
        { label: "构造等比数列 aₙ₊₁ + 1 = 2(aₙ + 1)", tier: "pass", line: "介不就对了嘛！两边加 1 秒变等比，得出 aₙ = 2ⁿ − 1，稳！" },
        { label: "写出前 10 项瞪眼猜规律不证", tier: "fail", line: "解答题只猜不证？你当数学归纳法是摆设啊？扣光步骤分！" },
        { label: "直接套等差数列通项公式", tier: "fail", line: "这哪儿等差了？！6 月 6 号讲原题，6 月 7 号都能套错公式！" },
        { label: "强行两边取对数硬解", tier: "fail", line: "右边有个 +1 你取嘛对数呀？直接被筛选！" }
      ]
    },
    {
      topic: "线性代数 · 伴随矩阵",
      image: "assets/fanpai/q12.webp",
      prompt: "3 阶可逆矩阵行列式（注意别拆错！）",
      formula: "|A| = 2, |(2A)⁻¹ − A*|",
      options: [
        { label: "A* = |A|A⁻¹ 合并成 |−3/2 A⁻¹| 秒算", tier: "god", line: "漂亮！提出 (−3/2)³ 再乘 |A|⁻¹ = 1/2，两秒出 −27/16，没被筛选！" },
        { label: "拆成 |(2A)⁻¹| − |A*| 直接相减", tier: "fail", line: "行列式加法能拆开吗？！|A+B| ≠ |A|+|B|！这题都能错，去后头站着！" },
        { label: "把 (2A)⁻¹ 错写成 2A⁻¹", tier: "fail", line: "常数求逆要取倒数成 1/2！粗心大意直接被筛选！" },
        { label: "随便设个 3×3 矩阵硬算 9 个数", tier: "pass", line: "选填题特值法倒也能蒙对，但要是证明题你这么写直接凉透！" }
      ]
    },
    {
      topic: "三角函数 · 辅助角",
      image: "assets/fanpai/q13.webp",
      prompt: "三角函数求最大值（别掉等号陷阱！）",
      formula: "y = sin x cos x + (√3/2) cos 2x",
      options: [
        { label: "二倍角化同角 + 辅助角合为 sin(2x+π/3)", tier: "pass", line: "标准满分操作！1/2 sin 2x + √3/2 cos 2x = sin(2x+π/3)，最大值 1！" },
        { label: "分别取 sin x cos x 最大和 cos 2x 最大相加", tier: "fail", line: "两个最大值能同时取到吗？！等号取不到直接被筛选！" },
        { label: "全展开成 sin x 的四次函数求导", tier: "fail", line: "这破三角函数你还升到四次求导？菜就多练，翻《伟伟道来》第 3 册！" },
        { label: "代 x=0, π/4, π/2 三个数比大小", tier: "fail", line: "最大值在 2x+π/3 = π/2 即 x=π/12 取到，代三个数直接漏掉！" }
      ]
    },
    {
      topic: "不等式 · “1”的代换",
      image: "assets/fanpai/q14.webp",
      prompt: "基本不等式经典题（x>0, y>0）",
      formula: "x + 2y = 1, 求 1/x + 2/y 最小值",
      options: [
        { label: "乘 (x+2y) 做“1”的代换，均值秒杀 9", tier: "god", line: "稳！展开 1 + 4 + 2y/x + 2x/y ≥ 5 + 4 = 9，两秒收工！" },
        { label: "连续两次均值不等式不验等号", tier: "fail", line: "两次均值等号条件冲突了！一正二定三相等，忘了相等直接被筛选！" },
        { label: "令 x = y = 1/3 代入碰运气", tier: "fail", line: "对称才相等，这系数一个是 1 一个是 2！瞎代直接算出 9 算你蒙的？不行，重做！" },
        { label: "把 y=(1−x)/2 代入通分求导", tier: "pass", line: "能算出来但太费劲，选填题这么算时间早被别人甩开两道题了！" }
      ]
    },
    {
      topic: "平面向量 · 极化恒等式",
      image: "assets/fanpai/q15.webp",
      prompt: "M 为 BC 中点，AM=3，BC=4，求数量积",
      formula: "AB · AC = ?",
      options: [
        { label: "极化恒等式 AM² − BM² = 9 − 4 = 5", tier: "god", line: "啊？……哦——！极化恒等式一秒出 5，这二级结论背得比我都溜！" },
        { label: "建系设 A, B, C 坐标列六个方程", tier: "fail", line: "连坐标都没给还硬建系？这题不用极化恒等式你就被筛选了！" },
        { label: "余弦定理硬解角 A 再代数量积", tier: "fail", line: "边长 AB、AC 都不知道你怎么用余弦定理？绕晕了吧！" },
        { label: "直接算 AM × BC = 3 × 4 = 12", tier: "fail", line: "您这辈子甭吃素了，人本身就够菜的了！中线乘底边哪儿来的公式？" }
      ]
    },
    {
      topic: "高数 · 无穷级数",
      image: "assets/fanpai/q16.webp",
      prompt: "判断正项级数敛散性",
      formula: "Σ(n=1..∞) n! / nⁿ",
      options: [
        { label: "比值审敛法 uₙ₊₁/uₙ → 1/e < 1 收敛", tier: "god", line: "见阶乘和 n 次方就翻比值审敛法的牌子！极限 1/e < 1，漂亮收敛！" },
        { label: "通项趋于 0，所以级数必然收敛", tier: "fail", line: "通项趋于 0 只是必要条件不是充分条件！调和级数 1/n 忘啦？直接被筛选！" },
        { label: "硬算前 50 项部分和看有没有变大", tier: "fail", line: "50! 你手算给我看看？笔拿起来正经用审敛法！" },
        { label: "用莱布尼茨交错级数判别法", tier: "fail", line: "这是正项级数哪儿来的正负交替？！眼睛窗户该擦擦了！" }
      ]
    },
    {
      topic: "概率统计 · 贝叶斯",
      image: "assets/fanpai/q17.webp",
      prompt: "已知摸出红球，求来自甲盒的概率",
      formula: "P(A | R) = ?",
      options: [
        { label: "全概率 + 贝叶斯公式 P(A)P(R|A)/P(R)", tier: "pass", line: "由果溯因必翻贝叶斯！树状图一画分子分母清清楚楚，满分！" },
        { label: "直接把 P(R|A) 当成答案", tier: "fail", line: "条件概率顺序写反了！已知红球求甲盒，不是已知甲盒求红球！" },
        { label: "两盒各占一半，直接答 1/2", tier: "fail", line: "两盒红球比例都不一样，瞎蒙 1/2 直接被筛选！" },
        { label: "把两盒球全倒一起古典概型乱除", tier: "fail", line: "先选盒再摸球，两步不等概！回去重读《伟伟道来》概率统计册！" }
      ]
    },
    {
      topic: "解析几何 · 抛物线",
      image: "assets/fanpai/q18.webp",
      prompt: "抛物线过焦点弦 AB 倾角为 θ，求弦长",
      formula: "y² = 2px (p>0), |AB| = ?",
      options: [
        { label: "焦点弦二级结论 |AB| = 2p / sin²θ", tier: "god", line: "焦点弦公式秒杀！选填题省下五分钟检查复数题，聪明！" },
        { label: "联立方程求根公式硬算 A, B 两点距离", tier: "pass", line: "能算对，但选填题这么干你后头大题写不完，下回直接背二级结论！" },
        { label: "套圆的弦长公式 2√(r² − d²)", tier: "fail", line: "抛物线哪儿来的半径 r？！您了出门脑子都不带啊？" },
        { label: "答：过焦点的弦长恒等于通径 2p", tier: "fail", line: "只有垂直 x 轴时才是通径 2p，斜着拉长了！直接被筛选！" }
      ]
    },
    {
      topic: "高数 · 微分方程",
      image: "assets/fanpai/q19.webp",
      prompt: "求解一阶线性微分方程（x > 0）",
      formula: "y' + (1/x)y = (sin x)/x",
      options: [
        { label: "两边同乘 x 凑出 (xy)' = sin x 秒积", tier: "god", line: "啊？……哦——！乘个 x 直接看出 (xy)' = sin x，两秒出 (−cos x + C)/x，神解！" },
        { label: "硬套一阶线性通解大公式积分", tier: "pass", line: "公式背得倒挺熟，就是绕了一圈，下次先瞅瞅能不能直接凑导数！" },
        { label: "当成可分离变量把 y 挪到左边直接积", tier: "fail", line: "左边 y' + y/x 怎么分离变量？！公式都没认清就被筛选了！" },
        { label: "两边再求一次导变成二阶方程", tier: "fail", line: "一阶都不会解还升成二阶？嫌自己草稿纸太多是吧！" }
      ]
    },
    {
      topic: "线性代数 · 实对称矩阵",
      image: "assets/fanpai/q20.webp",
      prompt: "实对称矩阵不同特征值对应的特征向量关系",
      formula: "Aᵀ = A, λ₁ ≠ λ₂ ⇒ α₁ᵀ α₂ = ?",
      options: [
        { label: "必正交（α₁ᵀα₂ = 0），必可正交对角化", tier: "pass", line: "满分！实对称矩阵的核心黄金性质，考前必须刻脑门儿上！" },
        { label: "只保证线性无关，不一定正交", tier: "fail", line: "普通矩阵才只保证线性无关，这是实对称矩阵！正交性忘啦？" },
        { label: "两个特征向量必须互为相反向量", tier: "fail", line: "互为相反向量那就线性相关了！基础概念直接被筛选！" },
        { label: "内积等于两个特征值之积 λ₁λ₂", tier: "fail", line: "这公式你自己发明的？赶紧翻书，教育的本质就是重复！" }
      ]
    }
  ];

  const state = {
    open: false,
    running: false,
    locked: false,
    deck: [],
    idx: 0,
    passed: 0,
    screened: 0,
    godHits: 0,
    qStartAt: 0,
    rafId: null,
    nextTimer: null,
    source: "menu",       // "menu" | "escape"
    onClose: null
  };

  function getStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return {
        games: Number(raw.games) || 0,
        perfects: Number(raw.perfects) || 0,
        godHits: Number(raw.godHits) || 0
      };
    } catch (_) {
      return { games: 0, perfects: 0, godHits: 0 };
    }
  }

  function saveStats(next) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function els() {
    return {
      board: document.getElementById("fanpai-board"),
      tag: document.getElementById("fanpai-board-tag"),
      timer: document.getElementById("fanpai-board-timer"),
      img: document.getElementById("fanpai-board-img"),
      prompt: document.getElementById("fanpai-board-prompt"),
      formula: document.getElementById("fanpai-board-formula"),
      barFill: document.getElementById("fanpai-board-bar-fill"),
      stamp: document.getElementById("fanpai-stamp"),
      hud: document.getElementById("fanpai-hud-bar"),
      roundPill: document.getElementById("fanpai-round-pill"),
      score: document.getElementById("fanpai-score"),
      cards: document.getElementById("fanpai-cards"),
      foot: document.getElementById("fanpai-foot"),
      restartBtn: document.getElementById("fanpai-restart-btn"),
      closeBtn: document.getElementById("fanpai-close-btn")
    };
  }

  function clearTimers() {
    clearTimeout(state.nextTimer);
    state.nextTimer = null;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function renderFoot() {
    const { foot } = els();
    if (!foot) return;
    const s = getStats();
    foot.textContent = `按键盘 1-4 可秒翻牌子 · 累计完赛 ${s.games} 局 · 零筛选通关 ${s.perfects} 次 · 反杀 Bobby ${s.godHits} 次`;
  }

  function showStamp(text, variant) {
    const { stamp } = els();
    if (!stamp) return;
    stamp.className = `fanpai-stamp fanpai-stamp--${variant} is-show`;
    stamp.textContent = text;
  }

  function hideStamp() {
    const { stamp } = els();
    if (!stamp) return;
    stamp.className = "fanpai-stamp";
    stamp.textContent = "";
  }

  function renderQuestion() {
    clearTimers();
    hideStamp();
    state.locked = false;
    const q = state.deck[state.idx];
    if (!q) {
      finishGame();
      return;
    }

    const { tag, timer, img, prompt, formula, barFill, roundPill, score, cards } = els();
    if (tag) tag.textContent = `第 ${state.idx + 1}/${state.deck.length} 题 · ${q.topic}`;
    if (timer) {
      timer.textContent = "10.0s";
      timer.classList.remove("is-urgent");
    }
    if (img && q.image) {
      img.src = q.image;
      img.alt = `${q.prompt} ${q.formula}`;
      img.classList.remove("hidden");
      if (prompt) prompt.classList.add("hidden");
      if (formula) formula.classList.add("hidden");
    } else {
      if (img) img.classList.add("hidden");
      if (prompt) {
        prompt.textContent = q.prompt;
        prompt.classList.remove("hidden");
      }
      if (formula) {
        formula.textContent = q.formula;
        formula.classList.remove("hidden");
      }
    }
    if (barFill) barFill.style.width = "100%";
    if (roundPill) roundPill.textContent = `🎴 第 ${state.idx + 1} / ${state.deck.length} 题`;
    if (score) score.innerHTML = `躲过 <strong>${state.passed}</strong> · 被筛选 <strong>${state.screened}</strong>`;

    const opts = shuffle(q.options);
    if (cards) {
      cards.innerHTML = "";
      opts.forEach((opt, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fanpai-card";
        btn.innerHTML = `
          <span class="fanpai-card-key">[${i + 1}]</span>
          <span class="fanpai-card-label">${opt.label}</span>
        `;
        btn.addEventListener("click", () => pickOption(opt, btn, opts));
        cards.appendChild(btn);
      });
    }

    state.qStartAt = performance.now();
    const tick = (now) => {
      if (!state.running || state.locked) return;
      const remain = Math.max(0, TIME_PER_Q_MS - (now - state.qStartAt));
      if (timer) {
        timer.textContent = `${(remain / 1000).toFixed(1)}s`;
        timer.classList.toggle("is-urgent", remain < 3000);
      }
      if (barFill) {
        barFill.style.width = `${(remain / TIME_PER_Q_MS * 100).toFixed(1)}%`;
      }
      if (remain <= 0) {
        handleTimeout();
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function handleTimeout() {
    if (state.locked) return;
    state.locked = true;
    clearTimers();
    state.screened += 1;
    const { score, cards } = els();
    if (score) score.innerHTML = `躲过 <strong>${state.passed}</strong> · 被筛选 <strong>${state.screened}</strong>`;
    if (cards) {
      cards.querySelectorAll(".fanpai-card").forEach((b) => {
        b.disabled = true;
        b.classList.add("is-dimmed");
      });
    }
    Sound.combo();
    showStamp("⏰ 超时！被筛选了", "fail");
    Bobby.interaction.showSpeechBubble("10 秒钟牌子还没翻出来？考场上铃都响了！这题直接被筛选！", { isWarning: true });
    Bobby.interaction.triggerBobbyAnim("bobby-shake");
    state.nextTimer = setTimeout(() => {
      state.idx += 1;
      renderQuestion();
    }, 1800);
  }

  function pickOption(opt, clickedBtn) {
    if (!state.running || state.locked) return;
    state.locked = true;
    clearTimers();

    const { cards, score } = els();
    if (cards) {
      cards.querySelectorAll(".fanpai-card").forEach((b) => {
        b.disabled = true;
        if (b !== clickedBtn) b.classList.add("is-dimmed");
      });
    }

    if (opt.tier === "god") {
      state.passed += 1;
      state.godHits += 1;
      clickedBtn.classList.add("is-picked-god");
      Sound.feed();
      showStamp("⚡ 秒杀！反杀 Bobby", "god");
      Bobby.interaction.showSpeechBubble(opt.line, { isHappy: true });
      Bobby.interaction.triggerBobbyAnim("bobby-nod");
      Bobby.interaction.spawnBobbyFx("⚡ 反杀!", { xPct: 50, yPct: 12, variant: "gold" });
    } else if (opt.tier === "pass") {
      state.passed += 1;
      clickedBtn.classList.add("is-picked-pass");
      Sound.poke();
      showStamp("✓ 躲过筛选", "pass");
      Bobby.interaction.showSpeechBubble(opt.line, { isHappy: true });
      Bobby.interaction.triggerBobbyAnim("bobby-nod");
    } else {
      state.screened += 1;
      clickedBtn.classList.add("is-picked-fail");
      Sound.combo();
      showStamp("❌ 你被筛选了", "fail");
      Bobby.interaction.showSpeechBubble(opt.line, { isWarning: true });
      Bobby.interaction.triggerBobbyAnim("bobby-shake");
      Bobby.interaction.spawnBobbyFx("❌ 被筛选", { xPct: 50, yPct: 12, variant: "warn" });
    }

    if (score) score.innerHTML = `躲过 <strong>${state.passed}</strong> · 被筛选 <strong>${state.screened}</strong>`;
    state.nextTimer = setTimeout(() => {
      state.idx += 1;
      renderQuestion();
    }, 1900);
  }

  function finishGame() {
    clearTimers();
    state.running = false;
    state.locked = true;

    const stats = getStats();
    stats.games += 1;
    if (state.screened === 0) stats.perfects += 1;
    stats.godHits += state.godHits;
    saveStats(stats);
    renderFoot();

    const { tag, timer, img, prompt, formula, barFill, cards } = els();
    if (tag) tag.textContent = "本轮翻牌子结算";
    if (timer) timer.textContent = "完成";
    if (barFill) barFill.style.width = "100%";
    if (img) img.classList.add("hidden");

    const perfect = state.screened === 0;
    if (prompt) {
      prompt.classList.remove("hidden");
      prompt.textContent = perfect
        ? `🎉 6 题全部躲过筛选！（反杀秒杀 ${state.godHits} 题）`
        : `本轮躲过 ${state.passed} 题 · 被筛选 ${state.screened} 次`;
    }
    if (formula) {
      formula.classList.remove("hidden");
      formula.textContent = perfect ? "称号：深中泥岗 · 翻牌子宗师" : "回去多翻两遍《伟伟道来》！";
    }
    showStamp(perfect ? "🏆 零筛选通关" : `筛选 ${state.screened} 次`, perfect ? "god" : "fail");

    if (cards) {
      const exitKey = state.source === "escape" ? "接受判罚" : "回教室";
      const exitLabel = state.source === "escape" ? "🚨 收起牌子，逃亡失败" : "✕ 收起牌子，恢复数学板书";
      cards.innerHTML = `
        <button type="button" class="fanpai-card is-picked-pass" style="grid-column: span 2;" id="fanpai-again-card">
          <span class="fanpai-card-key">再来一轮</span>
          <span class="fanpai-card-label">🎴 重新抽 6 道题翻牌子</span>
        </button>
        <button type="button" class="fanpai-card" style="grid-column: span 2;" id="fanpai-exit-card">
          <span class="fanpai-card-key">${exitKey}</span>
          <span class="fanpai-card-label">${exitLabel}</span>
        </button>
      `;
      const again = document.getElementById("fanpai-again-card");
      const exit = document.getElementById("fanpai-exit-card");
      if (again) again.addEventListener("click", startGame);
      if (exit) exit.addEventListener("click", closeFanpai);
    }

    const delta = perfect ? { mood: 2, inspiration: 1 } : { patience: -1 };
    const { appliedDelta } = Storage.updateState(delta);
    Bobby.state.renderStatusBars(appliedDelta);

    const summaryLine = perfect
      ? `行啊！6 道题一道没被筛选，还反杀了我 ${state.godHits} 回——这回算你把 Bobby 筛选了！`
      : `6 道题被筛选了 ${state.screened} 次！菜就多练，点「再来一轮」把解法记牢咯！`;
    Bobby.interaction.showSpeechBubble(summaryLine, { isHappy: perfect, isWarning: !perfect });
    if (perfect) {
      Bobby.collection.record("fanpai_perfect", `翻牌子 6 题零筛选通关（反杀 ${state.godHits} 次）`);
    }
  }

  function startGame() {
    clearTimers();
    state.running = true;
    state.locked = false;
    state.deck = shuffle(QUESTIONS).slice(0, ROUND_COUNT);
    state.idx = 0;
    state.passed = 0;
    state.screened = 0;
    state.godHits = 0;
    Sound.toggle();
    renderFoot();
    renderQuestion();
  }

  function openFanpai(options = {}) {
    const opts = options || {};
    const { board, hud } = els();
    if (!board || !hud) return;
    if (state.open) {
      closeFanpai();
      return;
    }
    if (!opts.fromEscape) Bobby.closeClassroomGame();
    if (Bobby.singing && typeof Bobby.singing.isSingingNow === "function" && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    if (Bobby.blackboard && typeof Bobby.blackboard.stopBoardMedia === "function") {
      Bobby.blackboard.stopBoardMedia();
    }
    if (dom.birthdayBoardOverlay) {
      dom.birthdayBoardOverlay.classList.remove("is-active");
    }
    if (dom.classroomScene) {
      dom.classroomScene.classList.remove("is-birthday-board");
      dom.classroomScene.classList.add("is-fanpai-mode");
    }
    if (dom.homeView) dom.homeView.classList.add("is-fanpai-mode");

    state.open = true;
    state.source = opts.fromEscape ? "escape" : "menu";
    state.onClose = typeof opts.onClose === "function" ? opts.onClose : null;
    board.classList.add("is-active");
    hud.classList.remove("hidden");
    Bobby.interaction.showSpeechBubble(
      typeof opts.message === "string" ? opts.message : "来，往黑板这儿瞅！这回牌子该翻到嘛儿了？选错方法直接被筛选！"
    );
    startGame();
  }

  function closeFanpai() {
    const onClose = state.onClose;
    state.onClose = null;
    state.source = "menu";
    clearTimers();
    const { board, hud } = els();
    state.open = false;
    state.running = false;
    state.locked = false;
    if (dom.homeView) dom.homeView.classList.remove("is-fanpai-mode");
    if (dom.classroomScene) dom.classroomScene.classList.remove("is-fanpai-mode");
    if (board) board.classList.remove("is-active");
    if (hud) hud.classList.add("hidden");
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
    if (typeof onClose === "function") onClose();
  }

  function bindEvents() {
    const { restartBtn, closeBtn, cards } = els();
    if (restartBtn) restartBtn.addEventListener("click", startGame);
    if (closeBtn) closeBtn.addEventListener("click", closeFanpai);

    window.addEventListener("keydown", (e) => {
      if (!state.open) return;
      if (e.key === "Escape") {
        closeFanpai();
        return;
      }
      if (state.running && !state.locked && ["1", "2", "3", "4"].includes(e.key) && cards) {
        const btn = cards.querySelectorAll(".fanpai-card")[Number(e.key) - 1];
        if (btn && !btn.disabled) btn.click();
      }
    });
  }

  return { openFanpai, closeFanpai, bindEvents };
})();
