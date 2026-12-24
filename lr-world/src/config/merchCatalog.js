// 顺序就是展柜和图册的浏览顺序。每件对应 12.23 指定目录中的原始效果图。
// preview 只用于场景和缩略图；详情始终取未经过缩放或重绘的原图。
// views 为同一件商品的多角度原图（正面/背面、抽出前后、温变前后等），图册内可切换。
const M = './assets/merch/';
// [id, 主图文件, 标题, 款式, 分类, 一句话介绍, 额外视角[[标签,文件],...]]
const items = [
  ['hoodie-elder', 'p03-hoodie-elder.png', '纯棉卫衣', '哥哥款', '服饰', '白色衣身配迷彩袖边。胸前印着潜艇，背面的名字下方还有一幅大图。', []],
  ['cup', 'p19-cup-after.png', '温变杯', '温变后', '生活', '温变后的杯身上，战机从蓝色线稿中飞出。图中并排展示了杯身两侧的图案。', [['温变前', 'p19-cup-before.png']]],
  ['plush-younger', 'p07-plush-younger-front.png', '立体毛绒', '弟弟款', '毛绒', '小将把双手交叠在胸前，身后停着一辆同样用毛绒做成的迷彩车。', [['背面', 'p07-plush-younger-back.png']]],
  ['canvas-bag', 'p05-canvas-bag.png', '联名帆布包', '吕家兄弟', '配饰', '迷彩提带搭配浅色帆布。两面分别画着潜艇与车辆，旁边还有细细的图纸标线。', []],
  ['tee-younger', 'p12-tee-younger.png', '吸汗T恤', '弟弟人像款', '服饰', '黑色短袖把小图案留在左胸，背面是大幅迷彩人像。', []],
  ['stand', 'p01-stand-after.jpg', '抽拉亚克力立牌', '抽出后', '收藏', '抽出立牌，小将和潜艇一同浮出海面。层叠的浪花托住了整艘潜艇。', [['抽出前', 'p01-stand-before.jpg']]],
  ['cap', 'p10-cap-side.png', '联名帽子', '吕家兄弟', '配饰', '黑色帽檐连接迷彩前片和浅卡其色侧片。侧面的小方标里藏着兄弟俩。', [['正面', 'p10-cap-front.png']]],
  ['morale-p1', 'p16-morale-p1.png', '士气章', 'P1', '收藏', '三对三角章把装备和球员分列两侧，红蓝色边线将每对图案连在一起。', []],
  ['patch-elder', 'p08-patch-elder-front.png', '毛绒绣片', '哥哥款', '毛绒', '哥哥站在潜艇前举起双手。黄绿色包边沿着人物和艇身的轮廓绕了一圈。', [['背面', 'p08-patch-elder-back.png']]],
  ['blanket', 'p14-blanket.jpg', '联名毛毯', '', '生活', '海面上的航母占据画面中央，四周围着飞行轨迹、坐标线和斜纹边框。', []],
  ['tee-duo', 'p13-tee-duo.png', '吸汗T恤', '双人款', '服饰', '白色短袖的两侧拼接了迷彩布，正反两面分别用了横向和斜向构图。', []],
  ['plush-elder', 'p06-plush-elder-front.png', '立体毛绒', '哥哥款', '毛绒', '张开双臂的小将穿着海军领上衣，红灰色潜艇和白色模型围在身旁。', [['背面', 'p06-plush-elder-back.png']]],
  ['scarf', 'p11-scarf.png', '联名围巾', '吕家兄弟', '配饰', '一面是兄弟俩和两端的装备插画，另一面以迷彩大字为主。', []],
  ['morale-p2', 'p16-morale-p2.png', '士气章', 'P2', '收藏', '这一组用了迷彩绿、沙棕和深蓝三套配色。每排左边是装备，右边是球员。', []],
  ['hoodie-younger', 'p04-hoodie-younger.png', '纯棉卫衣', '弟弟款', '服饰', '黑色衣身上斜穿着一条迷彩图案，背面的白色字样和竖向插画格外醒目。', []],
  ['generic-canvas', 'p18-generic-canvas.jpg', '通用帆布包', '', '配饰', '浅色提带配黑色包身。一面是装备线稿，另一面是金色字样与飞机图案。', []],
  ['tear-photo', 'p17-tear-photo.png', '撕拉片', '', '收藏', '深色封套上印着航天器和地球弧线，抽出后露出球员照片。', []],
  ['patch-younger', 'p09-patch-younger-front.png', '毛绒绣片', '弟弟款', '毛绒', '弟弟站在迷彩车旁，车轮、衣服和头发都用深色绣线勾出了轮廓。', [['背面', 'p09-patch-younger-back.png']]],
  ['morale-p3', 'p16-morale-p3.png', '士气章', 'P3', '收藏', '蓝色的舰艇与潜艇章排在左边，右边是三位穿着不同球衣的小将。', []],
];

export const MERCH_CATALOG = items.map(([id, file, title, style, category, desc, extra]) => {
  const firstView = file.includes('-front.') ? '正面' : file.includes('-side.') ? '侧面' : style || title;
  const views = [{ label: firstView, src: M + file }];
  for (const [label, f] of extra) views.push({ label, src: M + f });
  return {
    id, title, style, category, desc,
    name: style && id !== 'cup' && id !== 'stand' ? title + ' · ' + style : title,
    src: M + file,
    views,
    preview: M + 'display/' + id + '.webp',
  };
});
export const MERCH_COUNT = MERCH_CATALOG.length;
