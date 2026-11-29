import type { Language } from '../../types';

type Copy = Record<Language, string>;
export interface ProductSource { id: string; publisher: string; title: Copy; url: string; date?: string; scope: Copy; }
export interface HardwareProductStudy {
  projectId: string; name: string; brand: string; accent: string;
  metrics: { value: string; label: Copy; detail: Copy; sourceId: string }[];
  comparisons: { name: string; observation: Copy; implication: Copy; sourceId: string }[];
  marketNote: Copy;
  journeyLabel: Copy;
  journey: { title: Copy; behavior: Copy; priority: Copy }[];
  principles: { title: Copy; content: Copy }[];
  sources: ProductSource[];
}
const c = (zh: string, en: string): Copy => ({ zh, en });
const chargerReview: ProductSource = {
  id: 'charger-review', publisher: '充电头网 / ChargerLAB', date: '2026-11-03',
  title: c('大眼仔智能屏显充电器实机评测', 'Big Eye: hands-on charger review'),
  url: 'https://www.chongdiantou.com/archives/1793668717273.html',
  scope: c('实机屏显、参数读取与触控行为。评测含拽拽紫版本，独占百宝袋功能不纳入本案例。', 'Observed display, telemetry and touch behavior. Purple-exclusive toolbox features are excluded from this case.'),
};
const nano: ProductSource = {
  id: 'anker', publisher: 'Anker',
  title: c('Nano 45W 智能屏充电器产品页', 'Nano Charger 45W with Smart Display'),
  url: 'https://www.anker.com/products/a121d-45w-usb-c-fast-charger-foldable-plug-compact?variant=45660613804182',
  scope: c('竞品官方资料：智能显示、设备识别及可折叠插脚。用于能力与信息层级比较。', 'Official competitor reference: smart display, device recognition and folding pins. Used for feature and information-hierarchy comparison.'),
};
export const HARDWARE_PRODUCTS: Record<string, HardwareProductStudy> = {
  'torras-big-eye': {
    projectId: 'torras-big-eye', name: 'Big Eye', brand: 'TORRAS', accent: '#457896',
    metrics: [
      { value: '60W', label: c('单 USB-C 输出', 'Single USB-C output'), detail: c('屏显款标称最大输出功率。', 'Rated maximum output for the display model.'), sourceId: 'launch' },
      { value: '¥227.8', label: c('报道发售价格', 'Reported launch price'), detail: c('2026-05-02 报道，非当前成交价。', 'Reported May 2, 2026; not a current transaction price.'), sourceId: 'launch' },
      { value: '45°', label: c('倾斜圆形屏', 'Angled circular screen'), detail: c('桌面摆放时，让信息朝向使用者。', 'The screen faces the user when placed on a desk.'), sourceId: 'charger-review' },
    ],
    comparisons: [
      { name: 'TORRAS · Big Eye', observation: c('圆屏里的眼睛、充电信息与点触回应共存。', 'Expressive eyes, charging information and touch responses share a circular display.'), implication: c('同一屏幕要分配情绪反馈与状态信息的优先级。', 'The same surface needs a hierarchy between character and charging state.'), sourceId: 'charger-review' },
      { name: 'Anker · Nano 45W', observation: c('官方强调智能显示、设备识别与紧凑体积。', 'The official presentation emphasizes smart telemetry, recognition and compactness.'), implication: c('对照重点是信息是否易懂，而非只比较屏幕或功率大小。', 'Compare how readily the information is understood, alongside power and size.'), sourceId: 'anker' },
    ],
    marketNote: c('单款累计销量未见可核验披露。这里保留屏显款的发售价格与产品差异，不混用大眼仔 Pro、普通无屏款或品牌整体销量。', 'No verifiable cumulative unit sales were found for this SKU. Launch price and product differences are kept separate from Big Eye Pro, non-display models and brand-wide sales.'),
    journeyLabel: c('基于公开实机行为的交互复盘', 'Interaction analysis of publicly documented product behavior'),
    journey: [
      { title: c('通电', 'Power on'), behavior: c('眼睛出现，设备进入待机。', 'The eyes appear as the charger enters standby.'), priority: c('建立角色，而不是长时间占用注意力。', 'Establish character without demanding sustained attention.') },
      { title: c('接入', 'Connect'), behavior: c('识别设备，进入充电状态。', 'Recognize the connected device and begin charging.'), priority: c('先确认正在充电，再补充细节。', 'Confirm charging before offering detail.') },
      { title: c('查看', 'Inspect'), behavior: c('触控查看功率、电压与电流。', 'Touch to inspect power, voltage and current.'), priority: c('数字有稳定基线，单位与主数值分级。', 'Keep a stable numeric baseline and distinguish units from values.') },
      { title: c('回应', 'Respond'), behavior: c('轻点触发表情互动。', 'A tap triggers an expressive response.'), priority: c('回应结束后回到可读、安静的状态。', 'Return to a quiet, readable state after responding.') },
    ],
    principles: [
      { title: c('信息先于表演', 'Information before performance'), content: c('连接与充电状态变化拥有更高优先级；趣味反馈不应遮挡需要判断的信息。', 'Connection and charging changes take priority. Expressive feedback should not obscure information needed for a decision.') },
      { title: c('圆形不是圆角矩形', 'Design for the circle'), content: c('数值、单位和图形围绕可视区域分层，边缘留出余量；实际尺寸与斜视条件比放大的设计稿更重要。', 'Arrange values, units and graphics within the circular viewing area, with edge clearance. Actual scale and viewing angle matter more than a magnified mockup.') },
    ],
    sources: [
      { id: 'launch', publisher: 'IT之家 / IT Home', date: '2026-05-02', title: c('大眼仔屏显充电器发售报道', 'Big Eye display charger: launch report'), url: 'https://www.ithome.com/0/950/463.htm', scope: c('屏显款名称、60W 与发售价格；不作为销量证明。', 'Display-model identity, rated power and launch price; not sales-volume evidence.') },
      { id: 'launch-imagery', publisher: 'IT之家 / IT Home · 品牌产品图', date: '2026-05-01', title: c('大眼仔屏显款上架与产品结构图', 'Big Eye listing and product construction image'), url: 'https://www.ithome.com/0/948/367.htm', scope: c('案例中的产品结构图来源，保留媒体水印。', 'Source for the construction image, with the publisher watermark retained.') },
      chargerReview, nano,
    ],
  },
  'torras-little-ice': {
    projectId: 'torras-little-ice', name: 'Little Ice · Vision', brand: 'TORRAS', accent: '#5d78a5',
    metrics: [
      { value: '60W', label: c('单 USB-C 输出', 'Single USB-C output'), detail: c('公开产品参数，支持 PD 3.2 AVS。', 'Published rating; supports PD 3.2 AVS.'), sourceId: 'ice-launch' },
      { value: '¥188', label: c('报道首发价', 'Reported introductory price'), detail: c('2026-10-25；报道标价为 ¥238。', 'October 25, 2026; reported list price was ¥238.'), sourceId: 'ice-launch' },
      { value: '45 mm', label: c('机身一侧尺寸', 'One body dimension'), detail: c('完整报道尺寸为 45 × 37.7 × 38.6 mm。', 'Reported dimensions: 45 × 37.7 × 38.6 mm.'), sourceId: 'ice-launch' },
    ],
    comparisons: [
      { name: 'TORRAS · Little Ice Vision', observation: c('透明材质与隐藏式屏幕共同构成产品特征。', 'A translucent shell and a concealed display define the product.'), implication: c('界面需要面对透光、反射与不同环境背景的干扰。', 'The interface must account for transmission, reflections and changing surroundings.'), sourceId: 'ice-launch' },
      { name: 'Anker · Nano 45W', observation: c('把智能屏作为独立的状态信息窗口。', 'Presents its smart display as a distinct information window.'), implication: c('对照显式屏幕，检查隐藏屏亮起后是否同样容易发现、读懂。', 'Compare the concealed display with an explicit window for discoverability and legibility.') },
    ].map(item => ({ ...item, sourceId: item.name.startsWith('Anker') ? 'anker' : 'ice-launch' })),
    marketNote: c('单款累计销量未见可核验披露。首发价只用于解释产品进入市场时的位置，不视为实时售价或销售表现；普通小冰块与 Vision 分开建档。', 'No verifiable cumulative unit sales were found for this SKU. Introductory price describes launch positioning, not current pricing or performance. Vision is treated separately from the non-display Little Ice.'),
    journeyLabel: c('根据公开产品图整理的显示信息层级', 'Display hierarchy reconstructed from public product imagery'),
    journey: [
      { title: c('识别', 'Recognize'), behavior: c('产品图展示设备识别画面。', 'Product images show a device-recognition screen.'), priority: c('设备信息简短，先建立连接确认。', 'Keep device information short and confirm the connection.') },
      { title: c('读数', 'Read'), behavior: c('屏幕展示实时充电功率。', 'The display presents charging wattage.'), priority: c('主数值占据视觉中心，降低扫读负担。', 'Give the main value visual priority for a quick glance.') },
      { title: c('理解', 'Understand'), behavior: c('产品图提供充电模式信息。', 'Product imagery includes charging-mode information.'), priority: c('模式说明辅助理解，避免与功率数字争抢注意力。', 'Mode information supports the reading rather than competing with it.') },
    ],
    principles: [
      { title: c('亮起后清楚，熄屏时完整', 'Legible on, coherent off'), content: c('隐藏屏把材质也变成界面的一部分。亮度、字重、对比度和镜面反射需要在真实样机上一起评估。', 'A concealed screen makes the shell part of the interface. Brightness, type weight, contrast and reflections need to be evaluated together on hardware.') },
      { title: c('变化要可感知，读数要稳定', 'Visible changes, stable readings'), content: c('状态切换可以被注意到；持续变化的参数不应让布局跟着跳动。数字宽度与更新节奏是后续验证重点。', 'Transitions can draw attention, while changing telemetry should keep a stable layout. Numeric width and update cadence are priorities for validation.') },
    ],
    sources: [
      { id: 'ice-launch', publisher: 'IT之家 / IT Home · 产品官方图', date: '2026-10-25', title: c('小冰块 Vision 上市与官方产品图', 'Little Ice Vision launch and official product imagery'), url: 'https://www.ithome.com/1/017/644.htm', scope: c('名称、隐藏屏、尺寸、材质、输出与首发价格；图库中品牌产品图由该报道引用。', 'Identity, concealed display, dimensions, material, output and introductory price. The article reproduces brand product imagery.') },
      nano,
    ],
  },
  'ranvoo-bubble': {
    projectId: 'ranvoo-bubble', name: 'Bubble · SPA3', brand: 'RANVOO', accent: '#788253',
    metrics: [
      { value: '02:00', label: c('刷牙计时', 'Brushing timer'), detail: c('官方图展示两分钟计时与完成彩蛋。', 'Official imagery shows a two-minute timer and a completion surprise.'), sourceId: 'bubble-official' },
      { value: '46%', label: c('行业线上零售额占比', 'Share of online category revenue'), detail: c('2025 年线上 ¥400+ 电动牙刷；非泡泡仔份额。', 'Toothbrushes priced ¥400+ in 2025; not Bubble’s share.'), sourceId: 'avc' },
      { value: '10.15', label: c('2026 年上市报道', '2026 launch report'), detail: c('10 月 15 日发布；官网名称为 SPA3 泡泡仔。', 'Reported October 15; the official site calls it SPA3 泡泡仔.'), sourceId: 'bubble-launch' },
    ],
    comparisons: [
      { name: 'RANVOO · Bubble', observation: c('拿起唤醒、摇晃彩蛋、两分钟后的泡泡签。', 'Pick-up wake, shake-triggered surprises and a bubble fortune after two minutes.'), implication: c('用角色反馈串起开始、过程与结束，让完成动作有回应。', 'Use character feedback across the beginning, routine and completion.'), sourceId: 'bubble-launch' },
      { name: 'Oral-B · iO9', observation: c('官方强调交互屏幕、计时、刷头提醒与压力反馈。', 'The official page highlights an interactive display, timer, brush-head reminders and pressure feedback.'), implication: c('对照专业指导与角色陪伴两种表达，保留清晰的基础状态。', 'Compare guided coaching with character companionship while preserving clear core status.'), sourceId: 'oralb' },
    ],
    marketNote: c('奥维云网的 46% 是 2025 年行业线上 ¥400+ 价格段零售额占比，不是本产品售价、份额或销量。尚未查到泡泡仔单款的可核验销量，也不将品牌其他牙刷的成绩归入此项目。', 'AVC’s 46% describes 2025 online category revenue for the ¥400+ segment; it is not this product’s price, share or sales. No verified Bubble-specific unit sales were found; results for other models are excluded.'),
    journeyLabel: c('公开交互流程复盘 · 非内部测试结论', 'Public interaction review · not an internal test finding'),
    journey: [
      { title: c('拿起', 'Pick up'), behavior: c('角色唤醒，出现小表情。', 'The character wakes with an expression.'), priority: c('确认设备醒来，建立轻松的开始。', 'Acknowledge wake-up and establish a relaxed start.') },
      { title: c('摇晃', 'Shake'), behavior: c('触发轻量的角色彩蛋。', 'Trigger a small character surprise.'), priority: c('趣味动作与刷牙任务区分。', 'Distinguish play from the brushing task.') },
      { title: c('刷牙', 'Brush'), behavior: c('进入两分钟计时。', 'Enter the two-minute timer.'), priority: c('过程一眼能懂，减少主动操作。', 'Make progress clear with minimal deliberate input.') },
      { title: c('完成', 'Finish'), behavior: c('两分钟后出现泡泡签。', 'A bubble fortune appears after two minutes.'), priority: c('先确认完成，再给一个小惊喜。', 'Confirm completion, then offer a small surprise.') },
    ],
    principles: [
      { title: c('动效放在合适的时刻', 'Motion at the right moment'), content: c('拿起和结束适合更有性格的反馈；刷牙中更需要稳定、简短的信息。角色不应让用户停下来研究屏幕。', 'Wake and completion can carry stronger character. During brushing, information should stay brief and stable, without asking users to study the screen.') },
      { title: c('趣味与任务共享一个节奏', 'One rhythm for play and task'), content: c('彩蛋与两分钟计时连接，但完成反馈不能被解读为刷净认证；计时完成与实际清洁效果是两件事。', 'The surprise connects to the timer, while completion feedback must not imply verified cleaning quality. Elapsed time and actual cleaning are different signals.') },
    ],
    sources: [
      { id: 'bubble-official', publisher: 'RANVOO 锐舞 · 官方网站', title: c('喷气电动牙刷 SPA3 泡泡仔', 'SPA3 泡泡仔: official product page'), url: 'https://cn.ranvoo.com/ppz/', scope: c('正式产品名称、外观、计时与角色画面；本案例产品照片的品牌来源。', 'Official name, appearance, timer and character imagery; brand source for the product photographs in this case.') },
      { id: 'bubble-launch', publisher: 'AI云资讯 · 新品发布报道', date: '2026-10-15', title: c('泡泡仔 SPA3(O2) 发布与角色交互', 'Bubble SPA3(O2): launch and character interactions'), url: 'https://www.icloudnews.net/a/123741.html', scope: c('上市日期、拿起/摇晃反馈与泡泡签。属于品牌发布资料转述，不等于独立用户验证。', 'Launch date, pick-up/shake responses and bubble fortunes. Brand launch claims reported by the publisher, not independent user validation.') },
      { id: 'avc', publisher: '奥维云网 AVC · 中国家电网', date: '2026-02-24', title: c('2025 电动牙刷市场全景复盘', '2025 electric toothbrush market review'), url: 'https://info.cheaa.com/2026/0224/652774.shtml', scope: c('2025 年行业价格结构，仅作市场背景；不用于推算单品销售。', '2025 category price structure, used only for market context; not to estimate product sales.') },
      { id: 'oralb', publisher: 'Oral-B · 官方网站', title: c('iO9 电动牙刷产品页', 'iO9 electric toothbrush'), url: 'https://www.oralb.co.uk/en-gb/products/electric-toothbrushes/oral-b-io-series-9-electric-toothbrush', scope: c('竞品官方屏幕、计时、提醒与压力反馈说明。', 'Official competitor description of display, timer, reminders and pressure feedback.') },
    ],
  },
};
