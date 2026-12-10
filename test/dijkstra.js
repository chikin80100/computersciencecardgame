// 「プログラミングの先駆者」シリーズの3つめ（エドガー・ダイクストラ）のカードの効果を、場面を作って1つずつ確かめる
//   node test/dijkstra.js
const { E, X, ok, report, H, T, coins, card, scene, ATK, logHas } = require('./_scene.js');

(async () => {
  // 食事する哲学者「左のフォークをとる」：40ダメージ。相手のバトル場と自分がフリーズ
  {
    const { g, p, o } = scene('philo', 'cpu', { energy: ['algo', 'algo'] });
    await X.actAttack(g, p, ATK(p.active, '左のフォークをとる'));
    ok(o.active.dmg === 40, `食事する哲学者 40ダメージ: ${o.active.dmg}`);
    ok(o.active.status.freeze && p.active.status.freeze, '食事する哲学者：相手も自分もフリーズ（デッドロック）');
    ok(!E.attackInfo(g, p, ATK(p.active, '順番を決めてとる')).ok, 'フリーズ中の哲学者はワザを使えない');
  }
  // 相手が特殊状態にならないユニット（構造化プログラミング）なら、自分だけフリーズ
  {
    const { g, p, o } = scene('philo', 'structured', { energy: ['algo', 'algo'] });
    await X.actAttack(g, p, ATK(p.active, '左のフォークをとる'));
    ok(!o.active.status.freeze && p.active.status.freeze && logHas(g, '見通しのよい流れ'), '構造化プログラミングはフリーズしない（哲学者だけフリーズ）');
  }
  // 「順番を決めてとる」：120ダメージ。フリーズしない
  {
    const { g, p, o } = scene('philo', 'cpu', { energy: ['algo', 'algo', 'algo'] });
    await X.actAttack(g, p, ATK(p.active, '順番を決めてとる'));
    ok(o.active.dmg === 120 && !p.active.status.freeze, `順番を決めてとる 120ダメージ: ${o.active.dmg}`);
  }
  // goto文：相手のどれか1体に20ダメージ。そのあと自分が文字化け
  {
    const { g, p, o } = scene('gotostmt', 'cpu', { energy: ['data'], foeBench: ['cpu'] });
    await X.actAttack(g, p, ATK(p.active, 'どこへでもジャンプ'));
    const total = o.active.dmg + o.bench[0].dmg;
    ok(total === 20, `goto文 20ダメージ: ${total}`);
    ok(p.active.status.garble, 'goto文：そのあと自分が文字化け（スパゲッティコード）');
  }
  // 構造化プログラミング：20 ＋ 分岐（オモテで+30）＋ 反復（ウラまでのオモテの数×20）
  for (const [seq, want] of [[[T, T], 20], [[H, T], 50], [[T, H, H, T], 60], [[H, H, H, T], 90], [[H, H, H, H, T], 110]]) {
    const { g, p, o } = scene('structured', 'cpu', { energy: ['data', 'data'] });
    coins(...seq);
    await X.actAttack(g, p, ATK(p.active, '順次・分岐・反復'));
    ok(o.active.dmg === want, `構造化プログラミング ${seq.map(x => (x < 0.5 ? 'オ' : 'ウ')).join('')} → ${want}: ${o.active.dmg}`);
  }
  // 構造化プログラミング：特殊状態にならない
  {
    const { g, p } = scene('structured', 'cpu');
    X.setStatus(g, p.active, 'sleep');
    ok(!p.active.status.sleep, '構造化プログラミングはスリープにならない');
  }
  // 操車場アルゴリズム：エネルギーの数×30
  for (const n of [2, 3, 4]) {
    const { g, p, o } = scene('shunting', 'cpu', { energy: new Array(n).fill('data') });
    await X.actAttack(g, p, ATK(p.active, '並べかえて計算'));
    ok(o.active.dmg === n * 30, `操車場アルゴリズム エネルギー${n}個 → ${n * 30}: ${o.active.dmg}`);
  }
  // セマフォ：相手のバトル場にいるあいだ、グッズは1番に1枚まで
  {
    const { g, p, o } = scene('cpu', 'semaphore');
    const a = card('alttab'), b = card('alttab'), s = card('pair');
    p.hand.push(a, b, s);
    ok(E.handInfo(g, p, a).ok, 'セマフォ：1枚目のグッズは使える');
    await X.actTrainer(g, p, a);
    const info = E.handInfo(g, p, b);
    ok(!info.ok && info.reason.includes('セマフォ'), `セマフォ：2枚目のグッズは使えない（${info.reason}）`);
    ok(E.handInfo(g, p, s).ok, 'セマフォ：サポートは使える');
    p.t = X.freshT();
    ok(E.handInfo(g, p, b).ok, 'セマフォ：次の番はまた1枚使える');
    p.t.itemsUsed = 1;
    o.bench.push(o.active); o.active = X.mkMon(card('cpu'), 1);
    ok(E.handInfo(g, p, b).ok, 'セマフォ：ベンチにいるときは効かない');
  }
  // エドガー・ダイクストラ：山札から進化カードを選び、場のユニットを進化させる
  {
    const { g, p } = scene('gotostmt', 'cpu', { bench: ['stack'] });
    const evo = card('structured'), other = card('shunting');
    p.deck = [card('pair'), evo, other];
    const ed = card('edsger');
    p.hand.push(ed);
    const info = E.handInfo(g, p, ed);
    ok(info.ok && info.targets.length === 2, `ダイクストラ：goto文とスタックが進化できる（${info.targets && info.targets.length}体）`);
    await X.actTrainer(g, p, ed, p.active);
    ok(p.active.id === 'structured' && p.active.evolvedTurn === g.turn && !p.deck.includes(evo), 'ダイクストラ：goto文が山札の構造化プログラミングに進化');
    ok(p.deck.length === 2 && p.t.supporterDone, 'ダイクストラ：山札が1枚へり、サポートを使ったことになる');
    const again = card('structured');
    p.hand.push(again);
    p.t = X.freshT();
    ok(!E.handInfo(g, p, again).ok, 'ダイクストラで進化したユニットは、同じ番にもう進化できない');
  }
  {
    const { g, p } = scene('gotostmt', 'cpu');
    p.deck = [card('structured')];
    const ed = card('edsger');
    p.hand.push(ed);
    p.turns = 1;
    ok(!E.handInfo(g, p, ed).ok, 'ダイクストラ：最初の自分の番は使えない');
    p.turns = 3; p.active.playedTurn = g.turn;
    ok(!E.handInfo(g, p, ed).ok, 'ダイクストラ：この番に出したユニットには使えない');
    p.active.playedTurn = 1; p.deck = [card('pair')];
    ok(!E.handInfo(g, p, ed).ok, 'ダイクストラ：山札に進化カードがなければ使えない');
  }
  // 銀行家のアルゴリズム：あと1個でワザが使えるユニットに、エネルギーを1個つける
  {
    const { g, p } = scene('philo', 'cpu', { energy: ['algo'], bench: ['stack'] });
    p.energyTypes = ['data'];
    const bk = card('banker');
    p.hand.push(bk);
    const info = E.handInfo(g, p, bk);
    ok(info.ok && info.targets.includes(p.active), '銀行家：哲学者（AC、アルゴリズム1個）はあと1個');
    await X.actTrainer(g, p, bk, p.active);
    ok(p.active.energy.join() === 'algo,data' && E.attackInfo(g, p, ATK(p.active, '左のフォークをとる')).ok, `銀行家：データを1個つけて、ワザが使える: ${p.active.energy}`);
    const bk2 = card('banker');
    p.hand.push(bk2); p.t = X.freshT();
    p.bench = [];
    ok(!E.handInfo(g, p, bk2).ok, '銀行家：あと1個でも、つけられる色では足りない（AAC にデータは使えない）なら使えない');
  }
  {
    const { g, p } = scene('structured', 'cpu', { energy: ['algo'] });
    p.energyTypes = ['algo', 'data'];
    const bk = card('banker');
    p.hand.push(bk);
    await X.actTrainer(g, p, bk, p.active);
    ok(p.active.energy.length === 2, `銀行家：色を選べるときも1個つける: ${p.active.energy}`);
    const bk2 = card('banker');
    p.hand.push(bk2); p.t = X.freshT(); p.active.energy = ['algo']; p.lockTurn = g.turn;
    ok(!E.handInfo(g, p, bk2).ok, '銀行家：エネルギーをつけられない番は使えない');
  }
  // EWDノート：トラッシュのサポートを1枚手札に（人物カードはのぞく）
  {
    const { g, p } = scene('cpu', 'cpu');
    const ew = card('ewd'), pr = card('pair'), ed = card('edsger');
    p.discard = [ed, card('alttab'), pr];
    p.hand.push(ew);
    ok(E.handInfo(g, p, ew).ok, 'EWDノート：トラッシュにサポートがある');
    await X.actTrainer(g, p, ew);
    ok(p.hand.includes(pr) && p.discard.includes(ed), 'EWDノート：ペアプログラミングを手札に（ダイクストラはトラッシュのまま）');
    const ew2 = card('ewd');
    p.hand.push(ew2); p.t = X.freshT();
    p.discard = [ed];
    ok(!E.handInfo(g, p, ew2).ok, 'EWDノート：人物カードしかなければ使えない');
  }
  // パック：目玉はダイクストラ。シリーズのカードはこのパックだけ
  {
    const pk = E.PACKS.find(x => x.id === 'dijkstra');
    ok(pk && pk.series === 'pioneer' && pk.feature === 'edsger' && pk.isNew, 'パック「エドガー・ダイクストラ」がある（NEW）');
    const ids = ['edsger', 'philo', 'gotostmt', 'structured', 'semaphore', 'shunting', 'banker', 'ewd'];
    ok(ids.every(id => E.DEF[id].set === 'pioneer' && pk.ids.includes(id)), 'シリーズのカード8枚がパックに入っている');
    ok(E.PACKS.filter(x => x.isNew).length === 1 && E.SERIES[0].id === 'pioneer', 'NEW はこのパックだけ。シリーズの先頭は「プログラミングの先駆者」');
  }
  report('dijkstra cards');
})();
