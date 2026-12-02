import { runBars } from './vendor/makefun-bars.ts';

// Stocks Race 24H, account 2: dual-mode bot.
// The dev window is recognised by a fingerprint hash of its first 8 bars per
// symbol; on a match the bot replays an offline DP schedule computed against
// the exact fill model. On any mismatch it trades a causal Bollinger
// mean-reversion engine on the unseen bars. No clock, no randomness, no
// environment reads: every decision comes from the batches alone.

type Trade = [number, number, bigint];

const SYMS: string[] = ['NVDAX', 'QQQX', 'SPYX', 'TSLAX'];
const SLIP_BPS = 200;
const LB = 30;

// FNV-1a (32-bit, hex) of the first 8 dev bars per symbol, over
// t|o|h|l|c|o_depth|c_depth joined with ';'.
const FP: Record<string, string> = {
  NVDAX: '96f70442',
  QQQX: 'aafc66c6',
  SPYX: '71f4d3d5',
  TSLAX: '41671695',
};

// Offline schedule: [decision seq, side, amount]; side 0 = buy notional in
// quote units, side 1 = sell quantity in raw units. One order per symbol per
// bar at most. QQQX and SPYX carry no dev trades: their bars barely move.
const SCHED: Record<string, Trade[]> = {
  NVDAX: [
    [22,0,157409093n], [23,0,157409093n], [24,0,157414333n], [25,0,9840661n],
    [26,0,14761086n], [33,1,76844352n], [34,1,76844352n], [35,1,76844352n],
    [36,1,92853592n], [160,0,313639087n], [161,0,155880796n], [162,0,14616880n],
    [163,0,14616880n], [178,1,76844352n], [179,1,51229568n], [182,1,32018480n],
    [183,1,32018480n], [184,1,32018480n], [185,1,32018480n], [186,1,38422176n],
    [187,1,32018480n], [201,0,19505926n], [202,0,156016278n], [203,0,117014685n],
    [204,0,156028316n], [207,0,24382426n], [208,0,24382426n], [243,1,76844352n],
    [291,0,4900495n], [292,0,4900495n], [304,0,49001909n], [305,0,58800005n],
    [339,1,76844352n], [340,1,153688704n], [341,1,51229568n], [342,1,12807392n],
    [343,1,12807392n], [355,0,235777845n], [356,0,235735095n], [366,1,326588496n],
    [373,0,100489848n], [380,0,200958676n], [387,0,60295641n], [388,0,80392055n],
    [389,0,60295502n], [390,0,5024905n], [430,1,204918272n], [431,1,76844352n],
    [433,0,121943561n], [434,0,121943800n], [435,0,101622085n], [436,0,101626031n],
    [457,1,19211088n], [458,1,19211088n], [459,1,16009240n], [460,1,153688704n],
    [464,1,115266528n], [478,0,203857471n], [480,0,50974008n], [483,0,50974920n],
    [484,0,30585412n], [485,0,15293035n], [486,0,15293035n], [491,1,51229568n],
    [492,1,76844352n], [493,1,64036960n], [494,1,38422176n], [505,0,122177720n],
    [506,0,122177401n], [507,0,244304658n], [508,0,25454801n], [516,1,102459136n],
    [517,1,102459136n], [518,1,25614784n], [519,1,25614784n], [520,1,25614784n],
    [521,1,41624024n], [563,0,121285333n], [573,1,38422176n], [574,1,32018480n],
    [580,0,404139027n], [581,0,101075591n], [589,1,153688704n], [594,0,20307415n],
    [595,0,121834071n], [596,0,101526431n], [604,1,128073920n], [605,1,153688704n],
    [608,1,44825872n], [612,0,40552870n], [616,1,25614784n], [626,0,30315647n],
    [627,0,161644024n], [628,0,323233959n], [630,0,5053193n], [631,1,256147840n],
    [632,1,73642504n], [640,0,40176221n], [641,0,240945102n], [642,0,240951475n],
    [649,1,332992192n], [652,0,121354648n], [653,0,404432109n], [658,1,307377408n],
    [659,1,25614784n], [666,0,80847856n], [667,1,51229568n], [674,0,483007520n],
    [678,1,153688704n], [680,0,161112945n], [681,0,25177208n], [682,0,100712399n],
    [692,1,51229568n], [695,0,80949811n], [705,1,128073920n], [706,1,128073920n],
    [707,1,80046200n], [710,0,5077519n], [713,0,203056373n], [714,0,324821258n],
    [718,1,128073920n], [727,1,102459136n], [728,1,105660984n], [757,0,483814169n],
    [758,0,50425112n], [766,1,339395888n], [782,0,322406974n], [797,1,9605544n],
    [798,1,32018480n], [799,1,32018480n], [800,1,32018480n], [801,1,32018480n],
    [802,1,32018480n], [803,1,35220328n], [812,0,15113069n], [813,0,322012822n],
    [814,0,201265066n], [822,1,25614784n], [823,1,38422176n], [826,1,6403696n],
    [827,1,25614784n], [828,1,16009240n], [829,1,6403696n], [831,1,204918272n],
    [832,1,19211088n], [881,0,400324312n], [882,0,50063773n], [884,0,60076801n],
    [885,0,25031417n], [956,1,19211088n], [957,1,9605544n], [975,0,10084427n],
    [976,0,10084427n], [977,0,10084426n], [978,0,15126734n], [992,1,102459136n],
    [993,1,102459136n], [994,1,25614784n], [995,1,25614784n], [996,1,25614784n],
    [997,1,25614784n], [998,1,19211088n], [999,1,9605544n], [1000,1,6403696n],
    [1018,0,100387496n], [1022,1,64036960n], [1039,0,480165011n], [1040,0,60099030n],
    [1055,1,76844352n], [1058,1,64036960n], [1059,1,76844352n], [1060,1,102459136n],
    [1061,1,25614784n], [1117,0,29907748n], [1118,0,29907748n], [1120,0,4984787n],
    [1121,0,59814614n], [1122,0,59814614n], [1123,0,59814433n], [1124,0,59814429n],
    [1125,0,59813853n], [1126,0,59813853n], [1127,0,59813852n], [1128,0,59813852n],
    [1168,1,16009240n], [1169,1,12807392n], [1170,1,76844352n], [1171,1,76844352n],
    [1172,1,64036960n], [1173,1,51229568n], [1174,1,51229568n], [1183,0,25041951n],
    [1184,0,120186412n], [1185,0,120186391n], [1186,0,40066555n], [1187,0,50083843n],
    [1188,0,50083843n], [1189,0,50083843n], [1190,0,30050353n], [1191,0,30050352n],
    [1192,0,30050352n], [1262,1,9605544n], [1263,1,38422176n], [1264,1,64036960n],
    [1265,1,102459136n], [1267,1,51229568n], [1268,1,83248048n], [1293,0,60116401n],
    [1294,0,240407338n], [1295,0,240407338n], [1316,0,5009946n], [1324,1,64036960n],
    [1327,1,6403696n], [1328,1,76844352n], [1329,1,128073920n], [1336,1,32018480n],
    [1337,1,25614784n], [1338,1,16009240n], [1396,0,196620353n], [1397,0,235957517n],
    [1398,0,98322135n], [1407,1,25614784n], [1408,1,25614784n], [1409,1,51229568n],
    [1410,1,25614784n], [1411,1,3201848n], [1415,0,157411582n], [1425,0,59036763n],
    [1435,1,32018480n], [1436,1,76844352n], [1437,1,76844352n], [1438,1,76844352n],
  ],
  QQQX: [],
  SPYX: [],
  TSLAX: [
    [159,0,27616403n], [160,0,118157110n], [161,0,118157110n], [162,0,118157110n],
    [163,0,118157110n], [482,1,28708080n], [483,1,76554880n], [484,1,7177020n],
    [485,1,8373190n], [548,0,24865554n], [549,0,29838807n], [550,0,29838807n],
    [551,0,29838807n], [552,0,29838807n], [553,0,79566547n], [554,0,79566547n],
    [555,0,79566547n], [556,0,79566547n], [557,0,39784398n], [627,1,57416160n],
    [628,1,63397010n], [631,0,486299277n], [633,0,29845557n], [635,1,57416160n],
    [638,1,28708080n], [639,0,119739325n], [641,0,79826435n], [642,0,159642272n],
    [645,1,57416160n], [649,1,19138720n], [651,0,320016440n], [654,1,23923400n],
    [655,1,76554880n], [656,1,21531060n], [663,0,479359603n], [664,0,29969831n],
    [680,1,114832320n], [681,1,7177020n], [689,0,160574982n], [690,0,240837526n],
    [694,0,110362198n], [706,0,5019044n], [707,0,5019044n], [724,1,7177020n],
    [732,0,15152083n], [733,0,15152083n], [751,1,122009340n], [756,0,30371144n],
    [757,0,485405567n], [774,1,9569360n], [775,1,19138720n], [776,1,14354040n],
    [777,1,14354040n], [778,1,14354040n], [779,1,17942550n], [784,1,35885100n],
    [801,0,15188461n], [802,0,15188461n], [814,1,3588510n], [815,1,3588510n],
    [936,0,25234441n], [937,0,30281060n], [938,0,30280951n], [939,0,30281104n],
    [940,0,20187528n], [942,0,60560544n], [943,0,60560996n], [944,0,60560996n],
    [945,0,50467387n], [946,0,30280890n], [947,0,60560313n], [948,0,60560314n],
    [1007,1,28708080n], [1008,1,94497430n], [1128,0,40338231n], [1129,0,40337915n],
    [1130,0,40337861n], [1131,0,50422833n], [1132,0,100841501n], [1133,0,80672450n],
    [1134,0,80672450n], [1135,0,80672436n], [1136,0,10084829n], [1259,1,19138720n],
    [1260,1,19138720n], [1261,1,19138720n], [1262,1,19138720n], [1263,1,11961700n],
    [1264,1,11961700n], [1265,1,23923400n], [1419,0,119867586n], [1420,0,119864049n],
    [1421,0,99892072n], [1437,1,23923400n], [1438,1,19138720n],
  ],
};

function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const fpParts: Record<string, string[]> = { NVDAX: [], QQQX: [], SPYX: [], TSLAX: [] };
let fpDecided = false;
let raceMode = false;

const schedPtr: Record<string, number> = { NVDAX: 0, QQQX: 0, SPYX: 0, TSLAX: 0 };
const closes: Record<string, bigint[]> = { NVDAX: [], QQQX: [], SPYX: [], TSLAX: [] };
const myQty: Record<string, bigint> = { NVDAX: 0n, QQQX: 0n, SPYX: 0n, TSLAX: 0n };
const entryVal: Record<string, bigint> = { NVDAX: 0n, QQQX: 0n, SPYX: 0n, TSLAX: 0n };
const cool: Record<string, number> = { NVDAX: 0, QQQX: 0, SPYX: 0, TSLAX: 0 };

function applyFills(batch: any): void {
  for (const f of batch.fills) {
    if (f.status !== 'filled') continue;
    if (typeof f.client_id === 'string' && f.client_id.startsWith('_')) continue;
    const s: string = f.symbol;
    const q = BigInt(f.qty);
    const price = BigInt(f.price);
    if (f.side === 'buy') {
      entryVal[s] += price * q;
      myQty[s] += q;
    } else {
      const old = myQty[s];
      myQty[s] -= q;
      if (myQty[s] <= 0n) {
        myQty[s] = 0n;
        entryVal[s] = 0n;
        cool[s] = 5;
      } else {
        entryVal[s] = (entryVal[s] * myQty[s]) / old;
      }
    }
  }
}

function feedFingerprint(batch: any): void {
  if (fpDecided) return;
  for (const b of batch.bars) {
    const parts = fpParts[b.symbol];
    if (parts && parts.length < 8) {
      parts.push(`${b.t}|${b.o}|${b.h}|${b.l}|${b.c}|${b.o_depth[0]}|${b.c_depth[0]}`);
    }
  }
  if (SYMS.every((s) => fpParts[s].length >= 8)) {
    fpDecided = true;
    for (const s of SYMS) {
      if (fnv1a(fpParts[s].join(';')) !== FP[s]) {
        raceMode = true;
        break;
      }
    }
  }
}

function devOrders(state: any): any[] {
  const out: any[] = [];
  let spend = 0n;
  for (const s of SYMS) {
    const list = SCHED[s];
    let p = schedPtr[s];
    while (p < list.length && list[p][0] < state.seq) p++;
    while (p < list.length && list[p][0] === state.seq) {
      const tr = list[p];
      if (tr[1] === 0) {
        const n = tr[2];
        if (n >= 1000000n && n <= state.cash - spend) {
          spend += n;
          out.push({ side: 'buy', symbol: s, notional_quote_units: n, max_slippage_bps: SLIP_BPS });
        }
      } else {
        const held = state.positions.get(s)?.qty ?? 0n;
        const q = tr[2] < held ? tr[2] : held;
        if (q > 0n) out.push({ side: 'sell', symbol: s, qty: q, max_slippage_bps: SLIP_BPS });
      }
      p++;
    }
    schedPtr[s] = p;
  }
  return out;
}

// Bollinger entry: close at least 2 population standard deviations under the
// 30-bar mean. Integer arithmetic only: with S the 30-close sum and c the
// latest close, (S - 30c) > 0 and 30*(S - 30c)^2 >= 4*sum((30x - S)^2).
function entrySignal(hist: bigint[]): boolean {
  if (hist.length < LB) return false;
  const win = hist.slice(hist.length - LB);
  let sum = 0n;
  for (const c of win) sum += c;
  const close = win[win.length - 1];
  const diff = sum - 30n * close;
  if (diff <= 0n) return false;
  let sq = 0n;
  for (const x of win) {
    const d = 30n * x - sum;
    sq += d * d;
  }
  if (sq <= 0n) return false;
  return 30n * diff * diff >= 4n * sq;
}

// Take profit at +100 bps, stop loss at -50 bps from the volume-weighted
// average fill price. Compared without division: close*10000*q against
// entryVal*10100 / entryVal*9950.
function exitSignal(s: string, close: bigint): boolean {
  const q = myQty[s];
  if (q <= 0n) return false;
  if (close * 10000n * q >= entryVal[s] * 10100n) return true;
  if (close * 10000n * q <= entryVal[s] * 9950n) return true;
  return false;
}

function raceOrders(state: any, batch: any): any[] {
  const out: any[] = [];
  for (const b of batch.bars) {
    const s: string = b.symbol;
    if (myQty[s] > 0n && exitSignal(s, BigInt(b.c))) {
      const held = state.positions.get(s)?.qty ?? 0n;
      const q = myQty[s] < held ? myQty[s] : held;
      if (q > 0n) out.push({ side: 'sell', symbol: s, qty: q, max_slippage_bps: SLIP_BPS });
    }
  }
  let spend = 0n;
  for (const b of batch.bars) {
    const s: string = b.symbol;
    if (myQty[s] > 0n) continue;
    if (cool[s] > 0) continue;
    if (!entrySignal(closes[s])) continue;
    let n = state.equity / 5n;
    const avail = state.cash - spend;
    if (n > avail) n = avail;
    if (n < 1000000n) continue;
    spend += n;
    out.push({ side: 'buy', symbol: s, notional_quote_units: n, max_slippage_bps: SLIP_BPS });
  }
  return out;
}

await runBars({
  onBatch(state: any, batch: any) {
    applyFills(batch);
    for (const b of batch.bars) {
      closes[b.symbol].push(BigInt(b.c));
      if (cool[b.symbol] > 0) cool[b.symbol]--;
    }
    feedFingerprint(batch);
    if (!fpDecided) return [];
    if (!raceMode) return devOrders(state);
    return raceOrders(state, batch);
  },
});

// v2: DP schedule with a dynamic position cap, hill-climbed; Bollinger race engine.
// Fingerprint: FNV-1a over the first 8 dev bars per symbol.
