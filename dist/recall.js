(() => {
  'use strict';
  const lessons = {
    locus: '根轨迹方程与常规作图',
    parameter: '零度根轨迹与广义根轨迹',
    performance: '用根轨迹分析系统性能',
    mason: '信号流图与梅森公式',
    'first-order': '时域指标与一阶系统',
    'second-order': '二阶系统',
    routh: '劳斯判据',
    steady: '稳态误差',
    feedforward: '给定与扰动补偿'
  };
  // 每项含题目、两层提示和分步解析。[[原数值|变式数值]] 同步替换题干和解答。
  const questions = [];
  function add(lesson, id, topic, text) {
    const variants = [0, 1].map(index => {
      const expanded = text.replace(/\[\[(.*?)\|(.*?)\]\]/g, (_, a, b) => index ? b : a);
      const [prompt, first, second, ...steps] = expanded.trim().split('\n').map(s => s.trim());
      return { prompt, hints: [first, second], steps };
    });
    const catalog = typeof window !== 'undefined' ? window.controlCourse?.find(item => item.file === lesson) : null;
    questions.push({
      lesson,
      id: lesson + '-' + id,
      chapter: catalog?.ch || null,
      knowledgePoint: topic,
      topic,
      source: '讲义自编',
      difficulty: '未标注',
      answer: variants.map(variant => variant.steps.at(-1) || ''),
      variants
    });
  }

  add('mason', 'negative', '负反馈的符号', String.raw`
  已知 $G=[[4|6]]/(s+1)$，$H=1/2$，构成单环负反馈。用梅森公式求 $C/R$。
  哪条支路带有比较点的负号？
  把反馈支路记为 $-H$，再写 $1-L$。
  唯一前向通路 $P=G$。闭环一圈的增益 $L=-GH=-[[2|3]]/(s+1)$。
  $\Delta=1-L=1+[[2|3]]/(s+1)$。该圈与通路接触，余因子为 1。
  $C/R=P/\Delta$。上下同乘 $s+1$，得到 $[[4|6]]/(s+[[3|4]])$。检查负反馈是否让分母常数增大。`);
  add('mason', 'loops', '不接触回路', String.raw`
  图中只有两个互不接触的回路，增益分别是 $-2$ 和 $-[[3|4]]$。求全图特征式，并说明乘积项为何保留。
  两个回路是否共用节点？
  特征式先减去回路增益之和，再加不接触回路的两两乘积。
  回路不共享节点，所以两个增益的乘积要保留。
  两圈之和 $-2-[[3|4]]=-[[5|6]]$，乘积 $(-2)(-[[3|4]])=[[6|8]]$。
  $\Delta=1-(-[[5|6]])+[[6|8]]=[[12|15]]$。回路增益里的负号也要带入。`);
  add('mason', 'cofactor', '通路余因子', String.raw`
  仅有两条前向通路 $P_1=2$、$P_2=3$。唯一回路 $L=-[[1|2]]$ 只接触第一条。求总传递函数。
  分别划掉与每条通路接触的回路。
  第二条通路没有接触该圈，因此它的余因子保留整圈。
  全图 $\Delta=1-(-[[1|2]])=[[2|3]]$。
  第一条删圈后 $\Delta_1=1$，第二条保留回路，$\Delta_2=[[2|3]]$。
  分子为 $2\times1+3\times[[2|3]]=[[8|11]]$。除以全图特征式得 $[[8/2=4|11/3]]$。`);

  add('first-order', 'input', '复合输入的变换', String.raw`
  从静止接通 $r(t)=[[2|3]]\cdot1(t)+t\,1(t)$。写出 $R(s)$ 并通分。
  接通后，目标从哪个高度起步？之后的斜率是多少？
  先分别变换阶跃和单位斜坡，最后合并。
  第一项是高度为 [[2|3]] 的阶跃，变换为 $[[2|3]]/s$。
  第二项是斜率为 1 的斜坡，变换为 $1/s^2$。
  把第一项上下同乘 $s$。两项相加得 $R(s)=([[2|3]]s+1)/s^2$。`);
  add('first-order', 'settle', '调节时间', String.raw`
  单位负反馈的开环为 $[[2|4]]/s$。求单位阶跃响应的 2% 调节时间，保留三位小数。
  先把开环传递函数化成闭环标准式。
  响应单调上升。达到终值的 98% 时就能一直留在带内。
  $\Phi=G/(1+G)$。同乘 $s$ 得 $\Phi=[[2|4]]/(s+[[2|4]])$，所以 $T=1/[[2|4]]$ 秒。
  $h(t)=1-e^{-[[2|4]]t}$。令 $h(t_s)=0.98$，得 $e^{-[[2|4]]t_s}=0.02$。
  两边取对数，$t_s=\ln(50)/[[2|4]]\approx[[1.956|0.978]]$ 秒。用 $4T$ 只能给出近似值。`);
  add('first-order', 'ramp', '斜坡跟踪', String.raw`
  位置系统 $\Phi=1/(0.5s+1)$ 从零开始，指令以每秒 [[4|6]] 厘米匀速前进。求最终落后的距离。
  落后的时间和距离分别是什么单位？
  单位斜坡响应为 $t-T+Te^{-t/T}$。输入速度改变后，输出也按比例改变。
  分母常数项为 1，读得 $T=0.5$ 秒。输入 $r=[[4|6]]t$。
  输出为 $[[4|6]](t-0.5+0.5e^{-2t})$，相减得 $e=[[2|3]](1-e^{-2t})$。
  指数项趋于零，最终落后 [[2|3]] 厘米。检查 $vT=[[4|6]]\times0.5=[[2|3]]$ 厘米。`);

  add('second-order', 'zeta', '识别阻尼比', String.raw`
  对闭环系统 $\Phi=25/(s^2+[[4|6]]s+25)$，求阻尼比并判断阻尼状态。
  常数项给出自然频率的平方。
  把一次项系数与 $2\zeta\omega_n$ 比较。
  分母首项系数为 1。$\omega_n^2=25$，取正根 $\omega_n=5$ 弧度每秒。
  $2\zeta\cdot5=[[4|6]]$，故 $\zeta=[[4|6]]/10=[[0.4|0.6]]$。
  阻尼比无量纲且在 0 和 1 之间，所以是欠阻尼。`);
  add('second-order', 'peak', '峰值时间', String.raw`
  标准二阶系统 $\zeta=[[0.6|0.8]]$、$\omega_n=5$ 弧度每秒。求单位阶跃响应的首个峰值时间。
  首峰出现时经历了半个阻尼振荡周期。
  先求 $\omega_d=\omega_n\sqrt{1-\zeta^2}$。
  $0<\zeta<1$，可用欠阻尼峰值时间公式。
  $\omega_d=5\sqrt{1-[[0.36|0.64]]}=5\times[[0.8|0.6]]=[[4|3]]$ 弧度每秒。
  $t_p=\pi/\omega_d=\pi/[[4|3]]\approx[[0.785|1.047]]$ 秒。分母要用阻尼振荡频率。`);
  add('second-order', 'poles', '由极点反求参数', String.raw`
  二阶系统的闭环极点为 $-[[2|1]]$ 和 $-[[8|9]]$。从特征多项式反求阻尼比。
  负实根对应的一次因式中应写加号。
  展开两个因式，先从常数项取平方根。
  两个因式相乘得 $(s+[[2|1]])(s+[[8|9]])$，展开为 $s^2+10s+[[16|9]]$。
  $\omega_n^2=[[16|9]]$，取 $\omega_n=[[4|3]]$ 弧度每秒。再比较 $2\zeta\omega_n=10$。
  $\zeta=10/(2\times[[4|3]])=[[1.25|5/3]]$。大于 1，与两个不同的负实极点相符。`);

  add('routh', 'count', '首列与右半平面根', String.raw`
  特征多项式 $s^3+2s^2+3s+[[8|4]]$。列劳斯首列并判断右半平面根的个数。
  前两行分别取奇次项和偶次项的系数。
  求出 $s^1$ 行首项，按首列从上到下数变号。
  $s^3$ 行为 $(1,3)$，$s^2$ 行为 $(2,[[8|4]])$。
  $s^1$ 行首项为 $(2\times3-1\times[[8|4]])/2=[[{-1}|1]]$。常数行为 [[8|4]]。
  首列为 $1,2,[[-1|1]],[[8|4]]$，有[[两次|零次]]符号变化，所以右半平面有 [[2|0]] 个根。`);
  add('routh', 'gain', '稳定增益范围', String.raw`
  闭环特征式 $s^3+[[3|4]]s^2+2s+K=0$。求使系统渐近稳定的 $K$ 的范围。
  首项系数为正时，稳定要求劳斯表首列全正。
  常数行也要列不等式，不能只列一次项那一行。
  前两行分别是 $(1,2)$ 和 $([[3|4]],K)$。
  第三行首项 $([[3|4]]\times2-K)/[[3|4]]$，最后一行是 $K$。
  同时要求 $[[6|8]]-K>0$ 和 $K>0$。取交集得 $0<K<[[6|8]]$，边界不取。`);
  add('routh', 'aux', '整行全零', String.raw`
  特征式 $s^3+[[2|3]]s^2+4s+[[8|12]]=0$。说明劳斯表怎样处理全零行，并求虚轴根。
  先验算第三行首项，观察同行还有没有其他非零项。
  用全零行上方一行的系数构造辅助多项式。
  前两行为 $(1,4)$、$([[2|3]],[[8|12]])$。第三行首项 $([[2|3]]\times4-[[8|12]])/[[2|3]]=0$，整行全零。
  上一行给出 $A(s)=[[2|3]]s^2+[[8|12]]$，求导得 $A'(s)=[[4|6]]s$，用 $([[4|6]],0)$ 替换零行。
  $A=0$ 给出 $s^2=-4$，所以有 $s=\pm2j$。存在虚轴根，系统不渐近稳定。`);

  add('steady', 'position', '阶跃稳态误差', String.raw`
  稳定的单位负反馈系统 $G=5/(s+1)$，给定高度为 [[3|6]] 的阶跃。求稳态跟踪误差。
  先看开环有没有原点极点。
  位置误差系数是 $G(0)$。阶跃幅值还要乘进去。
  开环无积分环节，属于 0 型。$K_p=5/(0+1)=5$。
  $R=[[3|6]]/s$，$E=R/(1+G)$。终值为 $\lim_{s\to0}sE$。
  $e_{\rm ss}=[[3|6]]/(1+5)=[[0.5|1]]$，单位与输入相同。`);
  add('steady', 'velocity', '速度误差系数', String.raw`
  单位负反馈 $G=6/[s(s+2)]$，给定 $r(t)=[[3|6]]t$。求稳态误差。
  检查闭环稳定性，再识别开环型别。
  斜坡要用 $K_v=\lim_{s\to0}sG(s)$。
  闭环分母 $s^2+2s+6$ 的根为 $-1\pm j\sqrt5$，稳定。开环含一个积分环节，属于 I 型。
  $K_v=\lim_{s\to0}6/(s+2)=3$。输入斜率 $v=[[3|6]]$。
  $e_{\rm ss}=v/K_v=[[3|6]]/3=[[1|2]]$。误差与给定量同单位。`);
  add('steady', 'load', '扰动引起的误差', String.raw`
  已知 $C=([[2|4]]E+N)/(s+1)$，$E=R-C$。令给定为零，扰动为单位阶跃，求稳态误差。
  给定为零时，输出和误差的符号有什么关系？
  把 $C=-E$ 代入原式，整理出 $E/N$。
  由 $R=0$ 知 $E=-C$。两边同乘 $s+1$ 得 $-(s+1)E=[[2|4]]E+N$。
  移项后 $(s+[[3|5]])E=-N$。代入 $N=1/s$，得 $E=-1/[s(s+[[3|5]])]$。
  $sE$ 的极点在负实轴，终值为 $-1/[[3|5]]$。负号表示输出高于给定。`);

  add('feedforward', 'reference', '给定完全补偿', String.raw`
  已知 $C=P[B(R-C)+FR]$，$P=[[2|4]]/(s+1)$，反馈闭环稳定。求理论上使输出完全跟踪给定的 $F$。
  先把等式两边含输出的项放在一起。
  要求任意给定下 $C/R=1$，因此分子应等于分母。
  展开 $C=PBR-PBC+PFR$。移项得 $(1+PB)C=P(B+F)R$。
  比较系数 $PB+PF=1+PB$，消去 $PB$ 得 $PF=1$。
  $F=1/P=(s+1)/[[2|4]]$。这是理想逆，含微分项，实际实现要考虑高频噪声。`);
  add('feedforward', 'disturbance', '扰动补偿的方向', String.raw`
  $C=P[B(R-C)-DN]+N$，$P=[[3|5]]/(s+2)$。反馈闭环稳定，求使任意扰动对输出无影响的理想补偿 $D$。
  给定置零，找出扰动到输出的两条通路。
  原扰动直接加在输出上，补偿信号经对象后再叠加。
  令 $R=0$，得 $C=-PBC-PDN+N$。
  整理得 $(1+PB)C=(1-PD)N$。要求扰动传递函数为零，令 $1-PD=0$。
  $D=1/P=(s+2)/[[3|5]]$。负号已写在汇合点，补偿器本身不再多取负号。`);
  add('feedforward', 'low', '阶跃无差与全补偿', String.raw`
  $C=P[B(R-C)+FR]$，$B=1$，$P=[[2|3]]/(s+1)$。只准用常数 $F$，求使单位阶跃稳态误差为零的取值。
  阶跃无差只需检查零频处的增益。
  令误差传递函数的分子在 $s=0$ 处为零。
  由 $(1+P)C=P(1+F)R$ 得 $E/R=(1-PF)/(1+P)$。
  闭环极点为 $-[[3|4]]$。对 $R=1/s$ 用终值定理，得 $e_{\rm ss}=(1-[[2|3]]F)/(1+[[2|3]])$。
  令分子为零，$F=1/[[2|3]]$。此时仅保证阶跃最终无差，瞬态仍会有偏差。`);

  add('locus', 'scale', '换回开环增益', String.raw`
  $G=K/[s([[0.2|0.5]]s+1)]$，若 $K_g=10$，求 $K$。
  先提取时间常数。
  把一次因子写为系数乘以首一式。
  $[[0.2|0.5]]s+1=[[0.2|0.5]](s+[[5|2]])$，故 $K_g=[[5|2]]K$。
  $K=10/[[5|2]]=[[2|5]]$。`);
  add('locus', 'segment', '实轴段', String.raw`
  $L=K_g/[s(s+1)(s+[[3|5]])]$，负反馈。实轴上哪几段要画？
  从最右边开始数。
  向左越过一个单极点，奇偶性就改变一次。
  从右往左四段的右侧个数为 0、1、2、3。
  选奇数段 $(-1,0)$ 和 $(-\infty,-[[3|5]])$。`);
  add('locus', 'double', '分离点', String.raw`
  $D=s^2+[[4|6]]s+K_g$，求实轴分离点和对应增益。
  重根同时让多项式及其导数为零。
  先解 $2d+[[4|6]]=0$。
  $d=-[[2|3]]$ 落在两个开环极点之间。
  $K_g=-d(d+[[4|6]])=[[4|9]]$。`);
  add('parameter', 'sign', '正负号', String.raw`
  负反馈 $G=K_g(1-s)/[s(s+[[2|4]])]$。实轴上画哪几段？
  把一次因子化成首一式。
  移出负号，观察右侧实零极点个数。
  $1-K_g(s-1)/[s(s+[[2|4]])]=0$，应数偶数。
  $(-[[2|4]],0)$ 右侧两个，$(1,\infty)$ 右侧零个，两段都画。`);
  add('parameter', 'change', '等效开环', String.raw`
  $D=s^2+as+[[9|16]]$，以 $a$ 为参数，起点和有限终点是什么？
  固定项与含 a 的项分开。
  除以 $s^2+[[9|16]]$。
  $1+as/(s^2+[[9|16]])=0$。
  起点为 $\pm [[3|4]]j$，有限终点为 0，另一支去无穷远。`);
  add('parameter', 'stable', '不稳定起步', String.raw`
  $D=s^2+(K_g-[[3|5]])s+K_g$，稳定时增益范围是多少？
  二阶首一多项式看其余两项的符号。
  两个不等式取交集。
  $K_g-[[3|5]]>0$ 且 $K_g>0$，所以 $K_g>[[3|5]]$。
  等号时一次项为零，留下一对纯虚根。`);
  add('performance', 'angle', '读阻尼角', String.raw`
  极点 $-[[3|6]]+[[4|8]]j$ 的阻尼比与阻尼角是多少？
  从负实轴量角。
  用横向距离除以模长。
  $\omega_n=\sqrt{[[9|36]]+[[16|64]]}=[[5|10]]$。
  $\zeta=[[3|6]]/[[5|10]]=0.6$，$\beta=\arccos0.6=53.13^\circ$。`);
  add('performance', 'critical', '稳定上限', String.raw`
  $D=s^3+[[3|4]]s^2+2s+K_g$，求稳定区间及非零虚轴交点。
  先列劳斯首列。
  再令 $s=j\omega$。
  首列为 $1,[[3|4]],([[6|8]]-K_g)/[[3|4]],K_g$。所以 $0<K_g<[[6|8]]$。
  虚部为 $\omega(2-\omega^2)=0$，得非零交点 $\pm j\sqrt2$。`);
  add('performance', 'endpoint', '端点的等号', String.raw`
  单位负反馈 $G=K_g/[s(s+[[2|4]])]$。无超调和衰减振荡的增益范围各是多少？
  对应没有零点的标准二阶系统。
  先算判别式，把重根归入无超调。
  两根为 $-[[1|2]]\pm\sqrt{[[1|4]]-K_g}$，正增益下均稳定。
  无超调 $0<K_g\le [[1|4]]$，衰减振荡 $K_g>[[1|4]]$。`);

  const records = new Map();
  const storageKey = q => 'control-recall-v1-' + q.id;
  const core = window.ControlStudy;
  const originals = core.lessonQuestions();
  const allQuestions = questions.concat(originals);
  function read(q) {
    if (records.has(q.id)) return records.get(q.id);
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(q)) ?? '[]');
      if (Array.isArray(saved)) return saved.filter(a => a && [0, 1].includes(a.v));
    } catch { /* Preserve an unreadable record instead of overwriting it. */ }
    records.set(q.id, []);
    return [];
  }
  function save(q, entry) {
    const history = read(q);
    history.push(entry);
    if (records.has(q.id) || !core.write('recall-v1-' + q.id, history)) records.set(q.id, history);
  }
  const last = q => read(q).at(-1);
  const state = q => core.reviewState(read(q));
  const pending = q => state(q).pending;
  const labels = {solo: '独立答对', help: '提示后答对', wrong: '需再练习', review: '已回顾原题'};
  const lessonLabel = q => (q.chapter ? '第 ' + q.chapter + ' 章 · ' : '') + (lessons[q.lesson] || q.lesson);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  function rich(text) {
    return text.split('$').map((part, i) => {
      if (i % 2 === 0 || !window.katex) return esc(part);
      return window.katex.renderToString(part, {throwOnError:false, strict:'ignore', trust:false});
    }).join('');
  }
  const button = (id, title, primary = false) =>
    '<button type="button" data-act="' + id + '"' + (primary ? ' class="rc-accent"' : '') + '>' + title + '</button>';
  const row = (...items) => '<div class="rc-row">' + items.join('') + '</div>';
  const heading = text => '<h3 tabindex="-1">' + esc(text) + '</h3>';
  const warning = () => records.size ? '<p role="alert" class="rc-muted">部分记录无法读写，相关修改仅在当前页面保留。</p>' : '';
  function draw(host, html, onClick, focus = true) {
    host.innerHTML = html + warning();
    host.onclick = e => {
      const action = e.target.closest('[data-act]');
      if (action && host.contains(action)) onClick(action.dataset.act);
    };
    if (focus) {
      host.querySelector('h3')?.focus({preventScroll:true});
      host.scrollTop = 0;
    }
  }
  const lastMissed = q => read(q).filter(a => a.result !== 'solo').at(-1);
  const exposures = new Map();
  const nextVersion = q => (exposures.get(q.id) ?? last(q)?.v) === 0 ? 1 : 0;

  const originalHref = q => q.lesson + '.html?retry=1#' + encodeURIComponent(q.anchor);
  const originalEvent = (q, result, reason = '') => save(q, {v:0, result, reason, at:Date.now()});
  function retryAt(title) {
    // Only fold explicit answers, never hide a diagram or infer a solution boundary.
    for (let el = title.nextElementSibling; el && !el.matches('h2,h3'); el = el.nextElementSibling) {
      if (el.matches('details.solution')) el.open = false;
    }
    requestAnimationFrame(() => title.scrollIntoView());
  }
  function originalForm(host, q, finish, batch = '') {
    const review = state(q);
    const reason = review.lastMissed?.reason || '';
    const link = '<a class="rc-original-link" target="_blank" rel="noopener" href="' + originalHref(q) + '">新标签页重练原题 ↗</a>';
    draw(host, heading(q.topic) +
      '<p class="rc-muted">' + batch + esc(lessonLabel(q)) + ' · ' + review.label + '</p>' +
      '<p>' + link + '</p>' +
      '<label>错因或卡点（可选）<textarea rows="2" maxlength="160" placeholder="例如，忘了先求闭环传递函数">' + esc(reason) + '</textarea></label>' +
      (batch ? '' : row(button('note','保存错因'),button('remove','移出错题本'))) +
      '<p class="rc-muted">做完原题、核对讲义解析后，再记录本次结果。</p>' +
      row(button('wrong','需再练习'),button('solo','独立答对',true)) +
      (batch ? row(button('skip','暂时跳过'), button('quit','结束')) : row(button('quit','查看错题本'))),
      act => {
        if (act === 'remove') act = 'removed';
        if (['removed','note','wrong','solo'].includes(act)) {
          const text = host.querySelector('textarea').value.trim();
          originalEvent(q, act, act === 'wrong' || act === 'note' ? text : '');
        }
        finish(act);
      });
  }

  function practice(host, queue, quit, original = false) {
    const results = [];
    let index = 0;
    function show() {
      if (index === queue.length) {
        const groups = Object.entries(labels).map(([id, name]) => {
          const list = results.filter(item => item.result === id).map(item => item.q.topic);
          return list.length ? '<p><b>' + name + '</b>　' + list.map(esc).join('、') + '</p>' : '';
        }).join('');
        const untested = queue.filter(q => results.every(item => item.q !== q));
        draw(host, heading('本轮自评') + groups +
          (untested.length ? '<p>未检查　' + untested.map(q => esc(q.topic)).join('、') + '</p>' : '') +
          '<p class="rc-muted">只记录本轮表现。用过提示或没答对的题可以在错题本里换题重练。</p>' +
          row(button('return', original || host.id === 'recall-book-content' ? '返回错题本' : '重新选范围', true)), quit);
        return;
      }
      const q = queue[index];
      if (q.anchor) {
        return originalForm(host, q, act => {
          if (act === 'quit') return quit();
          if (act !== 'skip') results.push({q, result:act});
          index++;
          show();
        }, (index + 1) + ' / ' + queue.length + '　');
      }
      const v = original ? lastMissed(q)?.v ?? 0 : nextVersion(q);
      const card = q.variants[v];
      const repeat = original;
      let draft = '', hints = 0, revealed = false;
      function render() {
        const html = '<div class="rc-between"><span class="rc-muted">' + (index + 1) + ' / ' + queue.length +
          '　讲义自编' + (v ? '变式' : '题') + '</span>' + button('quit','结束') + '</div>' +
          heading(q.topic) + '<p class="rc-prompt">' + rich(card.prompt) + '</p>';
        if (!revealed) {
          const clues = card.hints.slice(0, hints).map(h => '<p class="rc-tip">' + rich(h) + '</p>').join('');
          draw(host, html + clues +
            '<textarea rows="3" maxlength="1200" aria-label="我的答案" placeholder="写下思路或在纸上计算…">' + esc(draft) + '</textarea>' +
            row(hints < 2 ? button('hint', hints ? '再提示' : '看提示') : '', button('answer', '查看解析', true)) +
            (hints ? '<p class="rc-muted">已使用提示，这次答对会单独记录。</p>' : '') +
            row(button('skip','暂时跳过')), act => {
              if (act === 'quit') return quit();
              if (act === 'skip') { index++; return show(); }
              draft = host.querySelector('textarea').value;
              if (act === 'hint' || act === 'answer') exposures.set(q.id, v);
              if (act === 'hint') hints++;
              if (act === 'answer') revealed = true;
              render();
              if (!revealed) host.querySelector('textarea').focus({preventScroll:true});
            });
          return;
        }
        const helped = !!hints || repeat;
        const correct = repeat ? '原题已会' : helped ? '提示后答对' : '独立答对';
        draw(host, html +
          (draft.trim() ? '<p class="rc-draft"><b>我的答案</b><br>' + esc(draft) + '</p>' : '') +
          '<b>分步解析</b><ol>' + card.steps.map(s => '<li>' + rich(s) + '</li>').join('') + '</ol>' +
          '<p class="rc-muted">对照思路、步骤和结果自行判断。直接看解析可记为需再练习。</p>' +
          (repeat ? '<p class="rc-tip">原题回顾不计独立答对，换一道变式后再检验。</p>' : '') +
          '<label>错因或卡点<select aria-label="错因或卡点"><option value="">选择卡点（可选）</option><option>思路不清</option><option>条件判断错误</option><option>公式记错</option><option>符号或计算错误</option><option>过程不完整</option><option>看了解析才会</option><option>其他</option></select></label>' +
          '<input type="text" aria-label="补充错因" placeholder="补充错因（可选）" maxlength="160">' +
          row(button('wrong','需再练习'),button('right',correct,true)),
          act => {
            if (act === 'quit') return quit();
            if (repeat && act === 'right') {
              save(q, {v, result:'review', reason:'', hints, repeat:true, at:Date.now()});
              results.push({q, result:'review'});
              index++;
              return show();
            }
            const result = act === 'wrong' ? 'wrong' : helped ? 'help' : 'solo';
            const reason = result === 'solo' ? '' : [
              hints ? '使用了' + hints + '次提示' : '',
              host.querySelector('select').value,
              host.querySelector('input').value.trim()
            ].filter(Boolean).join(' · ');
            save(q, {v, result, reason, hints, repeat, at:Date.now()});
            results.push({q, result});
            index++;
            show();
          });
      }
      render();
    }
    show();
  }

  function init() {
    const sidebar = document.querySelector('#recall[data-lesson]');
    const own = questions.filter(q => q.lesson === sidebar?.dataset.lesson);
    const dialog = document.createElement('dialog');
    dialog.id = 'recall-book';
    dialog.setAttribute('aria-labelledby','recall-book-title');
    dialog.innerHTML = '<header><h2 id="recall-book-title">错题本</h2>' + button('close','关闭') +
      '</header><div class="rc-panel" id="recall-book-content"></div>';
    document.body.appendChild(dialog);
    dialog.querySelector('[data-act="close"]').onclick = () => dialog.close();
    const content = dialog.querySelector('#recall-book-content');
    // The lesson's return-to-text handler would otherwise intercept same-page exercise links.
    dialog.addEventListener('click', event => {
      const link = event.target.closest('a.rc-original-link');
      if (!link) return;
      event.stopPropagation();
      if (link.target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      dialog.close();
      if (link.pathname === location.pathname && link.search === location.search) {
        const target = document.getElementById(link.hash.slice(1));
        if (target) retryAt(target.matches('section') ? target.querySelector('h2') : target);
      }
    });

    function book() {
      const missed = allQuestions.filter(q => state(q).inBook);
      const due = missed.filter(pending).sort((a, b) => state(b).score - state(a).score);
      const recovered = missed.filter(q => !pending(q));
      function item(q) {
        const history = read(q);
        const currentState = state(q);
        const note = currentState.lastMissed;
        if (q.anchor) {
          return '<div class="rc-book-item"><p class="rc-muted">' + esc(lessonLabel(q)) + ' · ' + q.source +
            ' · ' + currentState.label + '</p><b>' + esc(q.topic) + '</b>' +
            '<p class="rc-question-meta">手动加入 · 练习 ' + currentState.attempts + ' 次 / 答错 ' + currentState.wrong + ' 次</p>' +
            (note?.reason ? '<p class="rc-tip">错因　' + esc(note.reason) + '</p>' : '') +
            row('<a class="rc-original-link" href="' + originalHref(q) + '">重练原题</a>',
                button('edit-' + q.id,'错因与自评'),button('remove-' + q.id,'移出')) + '</div>';
        }
        const current = history.at(-1);
        const missedVariant = lastMissed(q)?.v ?? 0;
        return '<div class="rc-book-item"><p class="rc-muted">' + lessonLabel(q) + '　·　' +
          labels[current.result] + '　·　' + currentState.label + '</p><b>' + q.topic + '</b>' +
          '<p class="rc-question-meta">' + q.source + '　·　难度 ' + q.difficulty + '　·　ID ' + q.id +
          '　·　练习 ' + currentState.attempts + ' 次 / 答错 ' + currentState.wrong + ' 次</p>' +
          '<p>' + rich(q.variants[lastMissed(q).v].prompt) + '</p>' +
          (note ? '<p class="rc-tip">上次错误原因　' + esc(note.reason) + '</p>' : '') +
          '<details class="rc-answer"><summary>标准答案</summary><p>' + rich(q.answer[missedVariant]) + '</p></details>' +
          row(button('same-' + q.id,'回顾原题'),button('new-' + q.id,'换题重练',true)) + '</div>';
      }
      const high = due.filter(q => state(q).priority === 'high').length;
      draw(content, heading(due.length ? '待复习 · ' + due.length + ' 题' + (high ? ' · 高优先 ' + high : '') : '暂无待复习的题') +
        (due.length ? row(button('all','按优先级依次练习',true)) + due.map(item).join('') :
          '<p>在讲义的例题或课后习题旁点击「加入错题本」。随堂检查中需再练习或使用提示的题也会自动加入。</p>') +
        (recovered.length ? '<details><summary>已降低复习优先级 · ' + recovered.length + ' 题</summary>' + recovered.map(item).join('') + '</details>' : '') +
        '<p class="rc-muted">手动加入不计答错，移出保留练习记录。答错和使用提示会提高复习优先级，独立答对会降低优先级。</p>',
        act => {
          if (act === 'all') return practice(content,due,book);
          const q = missed.find(item => act.slice(act.indexOf('-') + 1) === item.id);
          if (q?.anchor) {
            if (act.startsWith('remove-')) {
              originalEvent(q,'removed');
              return book();
            }
            return originalForm(content,q,book);
          }
          if (q) practice(content,[q],book,act.startsWith('same-'));
        });
    }
    window.openWrongbook = () => {
      if (!dialog.open) dialog.showModal();
      book();
    };

    if (!sidebar) return;
    const controls = new Map();
    const retry = new URLSearchParams(location.search).get('retry') === '1';
    for (const q of originals.filter(q => q.lesson === sidebar.dataset.lesson)) {
      const target = document.getElementById(q.anchor);
      const title = target?.matches('section') ? target.querySelector('h2') : target;
      if (!title) continue;
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'rc-add';
      control.onclick = () => {
        if (!state(q).inBook) {
          originalEvent(q,'added');
          sync();
          if (!records.has(q.id)) return;
        }
        dialog.showModal();
        originalForm(content,q,book);
      };
      const text = document.createElement('span');
      text.append(...title.childNodes);
      title.classList.add('rc-heading');
      title.append(text,control);
      controls.set(q,control);
      if (retry && location.hash === '#' + q.anchor) retryAt(title);
    }
    sidebar.setAttribute('aria-label', '随堂检查');
    sidebar.innerHTML = '<div class="rc-card"><div class="rc-title"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4.5" y="4.5" width="15" height="17" rx="3"/><path d="M9 4V2h6v3H9zM8.5 13l2.5 2.5 5-6"/></svg><h2>随堂检查</h2></div><div class="rc-panel"></div><div class="rc-foot"></div></div>';
    const host = sidebar.querySelector('.rc-panel');
    const footer = sidebar.querySelector('.rc-foot');
    const selected = new Set(own.map(q => q.id));
    function sync() {
      for (const [q,control] of controls) {
        const added = state(q).inBook;
        control.setAttribute('aria-pressed', String(added));
        control.textContent = added ? '✓ 已加入 · 记错因' : '＋ 加入错题本';
        control.title = added ? '记录错因、自评或移出错题本' : '将本题加入错题本，不计入答错次数';
      }
      const count = allQuestions.filter(pending).length;
      footer.innerHTML = button('book','错题本' + (count ? ' · ' + count : ''));
      footer.querySelector('button').onclick = window.openWrongbook;
    }
    function scope(focus = true) {
      const topics = own.map(q => {
        const entry = last(q);
        const review = state(q);
        const status = entry ? labels[entry.result] + (review.pending ? ' · ' + review.label : '') : '';
        return '<label class="rc-topic"><input type="checkbox" value="' + q.id + '" ' +
          (selected.has(q.id) ? 'checked' : '') + '><span>' + q.topic + '</span>' +
          (status ? '<small>' + status + '</small>' : '') + '</label>';
      }).join('');
      draw(host, heading('选择已学范围') + '<p class="rc-muted">只勾选已学的内容。每次一题，做完再对照解析自评。</p>' +
        topics + '<div class="rc-start">' + button('start','已学，开始自测',true) + '</div>' +
        '<p class="rc-muted">本讲自编练习 · 记录仅保存在本机</p>', () => {
          const queue = own.filter(q => selected.has(q.id)).sort((a,b) => state(b).score-state(a).score);
          if (queue.length) practice(host,queue,scope);
        },focus);
      const start = host.querySelector('[data-act="start"]');
      start.disabled = !selected.size;
      host.querySelectorAll('input[type="checkbox"]').forEach(check => {
        check.onchange = () => {
          if (check.checked) selected.add(check.value);
          else selected.delete(check.value);
          start.disabled = !selected.size;
        };
      });
      sync();
    }
    dialog.addEventListener('close', () => {
      if (host.querySelector('[data-act="start"]')) scope(false);
      else sync();
    });
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', event => {
      if (!event.key || event.key.startsWith('control-recall-')) {
        sync();
        if (dialog.open && content.querySelector('.rc-book-item')) book();
      }
    });
    sidebar.addEventListener('click', e => {
      if (e.target.closest('[data-act="right"],[data-act="wrong"]')) sync();
    });
    scope(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();

