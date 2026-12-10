// 新しいカードが実際に使われているかを、ログから数える
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['data.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
const ctx = { console, module: { exports: {} }, Math, setTimeout, Promise };
vm.createContext(ctx); vm.runInContext(src, ctx);
const E = ctx.module.exports;
const P = id => E.PRESETS.find(p => p.id === id);
const words = ['「アラン・チューリング」を使った', '「ジョン・フォン・ノイマン」を使った', '「暗号解読」を使った', '「ゲーム理論」を使った', '「チューリングテスト」を使った',
  'を手札にもどした', 'チューリングテスト+', 'のエネルギーを2個トラッシュ', 'パンチカード', '「読み取り」', '「総当たり解読」', '「並列テープ読み取り」', '「自動計算」', '「止まるか？」', '「オウム返し」',
  '「プログラム内蔵」', '「全力演算」', '「ランダムサンプリング」', '「最悪を最小に」', '「カード制御」', '「ローター暗号」',
  '「クロード・シャノン」を使った', '「データ圧縮」を使った', '「究極の機械」をつけた', '究極の機械が作動', '「3ビット」', '「パリティチェック」', '「1ビット訂正」', '「反復復号」', '「シャノン限界」',
  '「AND回路」', '「OR回路」', '「迷路学習」', '「一度きりの鍵」', '特性「誤り訂正」',
  '「エイダ・ラブレス」を使った', '「グレース・ホッパー」を使った', '「詩的科学」を使った', '「ナノ秒の針金」を使った', '「作業日誌」をつけた', '作業日誌のおかげで', '「ラブレスの反論」をつけた', 'ラブレスの反論-30',
  '「ベルヌーイ数」', '「n²回のくり返し」', '「模様を織る」', '「ハーモニー」', '「安全な実行」', '「0と1の命令」', '「英語で書く」', '「事務処理」', '「大量のデータ処理」', '特性「レガシー」', '「紙テープの命令」', '「リレーにはさまる」',
  '「マーク・ワイザー」を使った', '「カーム・テクノロジー」を使った', '「ICタグ」を使った', '「環境発電」をつけた', '環境発電で', 'フィールド「TRONハウス」', 'TRONハウス：ベンチ', '「落合陽一」を使った', '落合陽一+20', '「空中プラズマ」を使った',
  'センサーが見張っていた', '組込みOS+', '「分身」で', '「鏡」！', '「実体がない」で', '「そろう」！', '「どこにでもある」！', '「モノのインターネット」！', '「締め切りを守る」！', '「計算機自然」！', '「null」！',
  '「エドガー・ダイクストラ」を使った', '山札から', '「銀行家のアルゴリズム」を使った', '「EWDノート」を使った', '「左のフォークをとる」', '「順番を決めてとる」', '「どこへでもジャンプ」', '「順次・分岐・反復」', '「シグナル」', '「並べかえて計算」', 'は特性「見通しのよい流れ」で', '相手のセマフォ'];
(async () => {
  const cnt = {}; words.forEach(w => { cnt[w] = 0; });
  const pairs = [['p_turing', 'p_neumann'], ['p_turing', 'p_ai'], ['p_neumann', 'p_sec'], ['p_ai', 'p_quantum'], ['p_shannon', 'p_turing'], ['p_shannon', 'p_neumann'], ['p_ai', 'p_sec'], ['p_ada', 'p_hopper'], ['p_ada', 'p_ai'], ['p_hopper', 'p_sec'], ['p_weiser', 'p_tron'], ['p_ochiai', 'p_weiser'], ['p_tron', 'p_ochiai'], ['p_tron', 'p_net'], ['p_dijkstra', 'p_hopper'], ['p_dijkstra', 'p_algo'], ['p_dijkstra', 'p_ai']];
  for (const [a, b] of pairs) for (let k = 0; k < 30; k++) {
    // チューリングテストを試すため、AIデッキに1枚入れる
    const da = Object.assign({}, P(a).cards), db = Object.assign({}, P(b).cards);
    if (a === 'p_ai') { da.turtest = 2; da.alttab = 0; da.patch = 0; }
    // シャノンのパックの、プリセットに入っていないカードも試す
    if (a === 'p_ai' && b === 'p_sec') { da.theseus = 2; da.turtest = 0; db.otp = 2; }
    // エイダのパックの、プリセットに入っていないカードも試す
    if (a === 'p_hopper' && b === 'p_sec') { da.jacquard = 2; da.update = 0; da.grep = 0; db.adalang = 2; db.caesar = 1; db.pubkey = 1; }
    const g = E.newGame({ io: E.NOOP_IO, players: [{ name: 'A', isCPU: true, deck: da, energy: P(a).energy }, { name: 'B', isCPU: true, deck: db, energy: P(b).energy }] });
    await E.runGame(g);
    for (const l of g.log) for (const w of words) if (String(l.msg || l).includes(w)) cnt[w]++;
  }
  console.log(cnt);
})();
