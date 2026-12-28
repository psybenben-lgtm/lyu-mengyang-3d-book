// 顺序就是展摊和图册的浏览顺序。每件对应 12.23 指定目录中的原始效果图。
// preview 只用于场景和缩略图；详情始终取未经过缩放或重绘的原图。
// views 为同一件商品的多角度原图（正面/背面、抽出前后、温变前后等），图册内可切换。
// 产品名称严格对齐【小将×军工 产品图库】文件夹官方命名。
const M = './assets/merch/';
// [id, 主图文件, 官方全称, 系列, 短名, 角标/款式, 分类, 额外视角[[标签,文件],...], 配对信息?]
const items = [
  ['hoodie-elder', 'p03-hoodie-elder.png', '深海藏锋系列长袖-白色款', '深海藏锋系列', '长袖-白色款', '', '服饰', [], null],
  ['tee-younger', 'p12-tee-younger.png', '深海藏锋系列短袖-黑色款', '深海藏锋系列', '短袖-黑色款', '', '服饰', [], null],
  ['tee-duo', 'p13-tee-duo.png', '深海藏锋系列短袖-白色款', '深海藏锋系列', '短袖-白色款', '', '服饰', [], null],
  ['hoodie-younger', 'p04-hoodie-younger.png', '深海藏锋系列长袖-黑色款', '深海藏锋系列', '长袖-黑色款', '', '服饰', [], null],
  ['canvas-bag', 'p05-canvas-bag.png', '深海藏锋系列帆布包', '深海藏锋系列', '帆布包', '', '配饰', [], null],
  ['generic-canvas', 'p18-generic-canvas.jpg', '大国重器系列帆布包', '大国重器系列', '帆布包', '', '配饰', [], null],
  ['morale-p1', 'p16-morale-p1.png', '大国重器系列士气章盲袋-P1', '大国重器系列', '士气章盲袋-P1', 'P1', '收藏', [], null],
  ['morale-p2', 'p16-morale-p2.png', '大国重器系列士气章盲袋-P2', '大国重器系列', '士气章盲袋-P2', 'P2', '收藏', [], null],
  ['morale-p3', 'p16-morale-p3.png', '大国重器系列士气章盲袋-P3', '大国重器系列', '士气章盲袋-P3', 'P3', '收藏', [], null],
  ['scarf', 'p11-scarf.png', '深海藏锋系列应援围巾', '深海藏锋系列', '应援围巾', '', '配饰', [], null],
  ['blanket', 'p14-blanket.jpg', '大国重器系列毛毯', '大国重器系列', '毛毯', '', '生活', [], null],
  ['cap', 'p10-cap-side.png', '深海藏锋系列鸭舌帽', '深海藏锋系列', '鸭舌帽', '', '配饰', [['正面', 'p10-cap-front.png']], null],
  ['plush-elder', 'p06-plush-elder-front.png', '深海藏锋系列毛绒玩具-哥哥款', '深海藏锋系列', '毛绒玩具-哥哥款', '哥哥款', '毛绒', [['背面', 'p06-plush-elder-back.png']], { key: 'elder', role: '毛绒玩具', groupTitle: '哥哥款', ids: ['plush-elder', 'patch-elder'] }],
  ['patch-elder', 'p08-patch-elder-front.png', '深海藏锋系列毛绒挂件-哥哥款', '深海藏锋系列', '毛绒挂件-哥哥款', '哥哥款', '毛绒', [['背面', 'p08-patch-elder-back.png']], { key: 'elder', role: '毛绒挂件', groupTitle: '哥哥款', ids: ['plush-elder', 'patch-elder'] }],
  ['cup', 'p19-cup-after.png', '大国重器系列温变杯', '大国重器系列', '温变杯', '温变后', '生活', [['温变前', 'p19-cup-before.png']], null],
  ['stand', 'p01-stand-after.jpg', '深海藏锋系列抽拉亚克力摆件', '深海藏锋系列', '抽拉亚克力摆件', '抽出后', '收藏', [['抽出前', 'p01-stand-before.jpg']], null],
  ['tear-photo', 'p17-tear-photo.png', '大国重器系列撕拉片', '大国重器系列', '撕拉片', '', '收藏', [], null],
  ['plush-younger', 'p07-plush-younger-front.png', '深海藏锋系列毛绒玩具-弟弟款', '深海藏锋系列', '毛绒玩具-弟弟款', '弟弟款', '毛绒', [['背面', 'p07-plush-younger-back.png']], { key: 'younger', role: '毛绒玩具', groupTitle: '弟弟款', ids: ['plush-younger', 'patch-younger'] }],
  ['patch-younger', 'p09-patch-younger-front.png', '深海藏锋系列毛绒挂件-弟弟款', '深海藏锋系列', '毛绒挂件-弟弟款', '弟弟款', '毛绒', [['背面', 'p09-patch-younger-back.png']], { key: 'younger', role: '毛绒挂件', groupTitle: '弟弟款', ids: ['plush-younger', 'patch-younger'] }],
];

export const MERCH_CATALOG = items.map(([id, file, name, series, shortTitle, style, category, extra, pair]) => {
  const firstView = file.includes('-front.') ? '正面' : file.includes('-side.') ? '侧面' : style || shortTitle;
  const views = [{ label: firstView, src: M + file }];
  for (const [label, f] of extra) views.push({ label, src: M + f });
  return {
    id,
    name,
    title: shortTitle,
    series,
    shortTitle,
    style,
    category,
    pair,
    src: M + file,
    views,
    preview: M + 'display/' + id + '.webp',
  };
});
export const MERCH_COUNT = MERCH_CATALOG.length;
