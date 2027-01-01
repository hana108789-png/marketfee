/* Reads the usage beacons back out of Analytics Engine.
   Needs a Cloudflare API token with "Account Analytics: Read":
     CF_API_TOKEN=xxx node stats.js [days]                                     */
const ACCOUNT = 'ba1873cd392dccbde8f36a8a3611df64';
const TOKEN = process.env.CF_API_TOKEN;
const DAYS = Number(process.argv[2]) || 7;

if (!TOKEN) {
  console.error('CF_API_TOKEN 이 설정되지 않았습니다.\n\n1) https://dash.cloudflare.com/profile/api-tokens\n2) Create Token > Create Custom Token\n3) 권한: Account > Account Analytics > Read\n\n실행: CF_API_TOKEN=토큰값 node stats.js 7');
  process.exit(1);
}

const sql = q => fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/analytics_engine/sql`, {
  method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: q
}).then(async r => {
  const text = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${text.slice(0, 300)}`);
  return JSON.parse(text).data || [];
});

const period = `toDateTime(timestamp) > now() - INTERVAL '${DAYS}' DAY`;
const since = `${period} AND blob2 != 'bot'`;   // crawler page reads (worker.js) are reported on their own
const pct = (a, b) => b ? (a / b * 100).toFixed(0) + '%' : '–';
const table = (rows, cols) => {
  if (!rows.length) return '  (없음)';
  const w = cols.map(c => Math.max(c.h.length, ...rows.map(r => String(c.f(r)).length)));
  const line = r => '  ' + cols.map((c, i) => String(c.f(r)).padEnd(w[i])).join('  ');
  return ['  ' + cols.map((c, i) => c.h.padEnd(w[i])).join('  '), ...rows.map(line)].join('\n');
};

(async () => {
  const [h] = await sql(`
    SELECT sum(_sample_interval) AS all_rows,
           sum(double7 * _sample_interval) AS humans
    FROM analytics_engine WHERE ${since}`);
  const allRows = Math.round(Number(h?.all_rows || 0));
  const humans = Math.round(Number(h?.humans || 0));
  const HUMAN = `${since} AND double7 = 1`;

  const [t] = await sql(`
    SELECT sum(_sample_interval) AS views,
           sum(double2 * _sample_interval) AS used,
           avg(double1) AS secs,
           avg(double3) AS edits,
           sum(double4 * _sample_interval) AS adv,
           sum(if(double5 > 0, 1, 0) * _sample_interval) AS faq,
           avg(double6) AS depth
    FROM analytics_engine WHERE ${HUMAN}`);

  if (!t || !Number(t.views)) {
    console.log(`최근 ${DAYS}일: 사람 방문 없음. (전체 기록 ${allRows}건은 모두 봇/크롤러)`);
    await daily();
    await webAnalytics();
    return;
  }
  const views = Math.round(Number(t.views));
  const used = Math.round(Number(t.used));
  console.log(`\n═══ 최근 ${DAYS}일 (사람만) ═══`);
  console.log(`전체 기록 ${allRows}건 중 사람 ${humans}건 · 나머지 ${allRows - humans}건은 봇/크롤러`);
  console.log(`방문 ${views} · 계산기 사용 ${used} (${pct(used, views)}) · 평균 체류 ${Number(t.secs).toFixed(0)}초`);
  console.log(`평균 편집 횟수 ${Number(t.edits).toFixed(1)}회 · 상세설정 열기 ${pct(Math.round(Number(t.adv)), views)} · FAQ 열기 ${pct(Math.round(Number(t.faq)), views)} · 평균 스크롤 ${Number(t.depth).toFixed(0)}%`);

  // double8: 1 new, 2 back on a later day, 0 not measured (European time zone, or before 2026-09-23)
  const [rv] = await sql(`
    SELECT sum(if(double8 = 1, 1, 0) * _sample_interval) AS fresh,
           sum(if(double8 = 2, 1, 0) * _sample_interval) AS back,
           sum(if(double8 = 0, 1, 0) * _sample_interval) AS unknown
    FROM analytics_engine WHERE ${HUMAN}`);
  const fresh = Math.round(Number(rv?.fresh || 0)), back = Math.round(Number(rv?.back || 0));
  console.log(`첫 방문 ${fresh} · 다른 날 재방문 ${back} (${pct(back, fresh + back)}) · 측정 안 됨 ${Math.round(Number(rv?.unknown || 0))} (유럽 시간대·9/23 이전)\n`);

  // Which inputs people actually keep changing — the answer to "what do they use repeatedly".
  const raw = await sql(`
    SELECT blob6 AS fields, sum(_sample_interval) AS n
    FROM analytics_engine WHERE ${HUMAN} AND blob6 != '' GROUP BY fields`);
  const tally = {};
  for (const r of raw) {
    const weight = Number(r.n) || 1;
    for (const part of String(r.fields).split(',')) {
      const [k, c] = part.split(':');
      if (!k) continue;
      tally[k] = tally[k] || { field: k, edits: 0, sessions: 0 };
      tally[k].edits += (Number(c) || 0) * weight;
      tally[k].sessions += weight;
    }
  }
  const fields = Object.values(tally).sort((a, b) => b.edits - a.edits).slice(0, 15);
  console.log('많이 쓰는 입력칸');
  console.log(table(fields, [
    { h: '항목', f: r => r.field },
    { h: '총 편집', f: r => Math.round(r.edits) },
    { h: '쓴 방문', f: r => Math.round(r.sessions) },
    { h: '1회당', f: r => (r.edits / r.sessions).toFixed(1) }
  ]));

  const pages = await sql(`
    SELECT blob1 AS path, sum(_sample_interval) AS views,
           sum(double2 * _sample_interval) AS used,
           avg(double1) AS secs, avg(double3) AS edits, avg(double6) AS depth
    FROM analytics_engine WHERE ${HUMAN}
    GROUP BY path ORDER BY views DESC LIMIT 20`);
  console.log('\n페이지별');
  console.log(table(pages, [
    { h: '경로', f: r => r.path },
    { h: '방문', f: r => Math.round(Number(r.views)) },
    { h: '사용률', f: r => pct(Number(r.used), Number(r.views)) },
    { h: '체류', f: r => Number(r.secs).toFixed(0) + '초' },
    { h: '편집', f: r => Number(r.edits).toFixed(1) },
    { h: '스크롤', f: r => Number(r.depth).toFixed(0) + '%' }
  ]));

  const countries = await sql(`
    SELECT blob4 AS country, sum(_sample_interval) AS views,
           avg(double1) AS secs, sum(double2 * _sample_interval) AS used
    FROM analytics_engine WHERE ${HUMAN}
    GROUP BY country ORDER BY views DESC LIMIT 12`);
  console.log('\n국가별');
  console.log(table(countries, [
    { h: '국가', f: r => r.country },
    { h: '방문', f: r => Math.round(Number(r.views)) },
    { h: '사용률', f: r => pct(Number(r.used), Number(r.views)) },
    { h: '체류', f: r => Number(r.secs).toFixed(0) + '초' }
  ]));

  const [b] = await sql(`
    SELECT sum(_sample_interval) AS quick
    FROM analytics_engine WHERE ${HUMAN} AND double1 < 10 AND double2 = 0`);
  const quick = Math.round(Number(b?.quick || 0));
  console.log(`\n10초 안에 아무것도 안 하고 이탈: ${quick} (${pct(quick, views)})`);

  await daily();
  await visits();
  await bots();
  await webAnalytics();
})().catch(e => { console.error('조회 실패:', e.message); process.exit(1); });

const kst = ts => new Date(new Date(String(ts).replace(' ', 'T') + 'Z').getTime() + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');

// Per day, so a single burst (the owner testing, a bot wave) stands out from the trend.
async function daily() {
  const rows = await sql(`
    SELECT toDate(timestamp) AS d, sum(_sample_interval) AS n,
           sum(double7 * _sample_interval) AS humans, sum(double2 * double7 * _sample_interval) AS used
    FROM analytics_engine WHERE ${since} GROUP BY d ORDER BY d`);
  console.log('\n일별 (UTC 날짜)');
  console.log(table(rows, [
    { h: '날짜', f: r => r.d },
    { h: '기록', f: r => Math.round(Number(r.n)) },
    { h: '사람', f: r => Math.round(Number(r.humans)) },
    { h: '계산 사용', f: r => Math.round(Number(r.used)) }
  ]));
}

// Pages read by search and AI crawlers, recorded by worker.js since 2027-01-01. ChatGPT-User, Claude-User and
// Perplexity-User mean someone asked the assistant and it opened the page to answer.
async function bots() {
  const rows = await sql(`
    SELECT blob3 AS bot, blob1 AS path, sum(_sample_interval) AS n
    FROM analytics_engine WHERE ${period} AND blob2 = 'bot' GROUP BY bot, path ORDER BY n DESC LIMIT 1000`);
  const by = {};
  for (const r of rows) (by[r.bot] ??= []).push(r);
  const sum = list => Math.round(list.reduce((a, r) => a + Number(r.n), 0));
  console.log('\n검색·AI 로봇이 읽은 페이지');
  console.log(table(Object.entries(by).sort((a, b) => sum(b[1]) - sum(a[1])), [
    { h: '로봇', f: r => r[0] },
    { h: '횟수', f: r => sum(r[1]) },
    { h: '페이지', f: r => r[1].length },
    { h: '많이 읽은 곳', f: r => r[1].slice(0, 3).map(x => x.path).join(' ') }
  ]));
}

// Every human visit, one line each: at this volume the individual rows say more than averages,
// and a run of pages minutes apart from one place is usually someone testing.
async function visits() {
  const rows = await sql(`
    SELECT timestamp, blob1 AS path, blob4 AS country, blob5 AS colo, double1 AS secs,
           double3 AS edits, double6 AS depth, double8 AS visit, blob6 AS fields
    FROM analytics_engine WHERE ${since} AND double7 = 1 ORDER BY timestamp`);
  console.log('\n사람 방문 (한국시간, 빈 줄 = 다른 방문자로 추정)');
  if (!rows.length) return console.log('  (없음)');
  // Nothing identifies a person, so visitors are estimated: pages from the same country less than
  // 30 minutes apart are one visit. Two strangers in the same half hour would merge; rare at this volume.
  let prev = null;
  const visitors = [];
  for (const r of rows) {
    const t = new Date(String(r.timestamp).replace(' ', 'T') + 'Z').getTime();
    // A browser reports the same new/returning flag on every page of a day, so a change means another person.
    if (!prev || r.country !== prev.country || t - prev.t > 30 * 60e3 || Number(r.visit) !== prev.visit) {
      if (prev) console.log('');
      visitors.push({ day: kst(r.timestamp).slice(0, 5), back: 0 });
    }
    prev = { t, country: r.country, visit: Number(r.visit) };
    if (Number(r.visit) === 2) visitors.at(-1).back = 1;
    const back = Number(r.visit) === 2 ? ' 재방문' : '';
    console.log(`  ${kst(r.timestamp)}  ${(r.country + '/' + r.colo).padEnd(7)} ${String(Math.round(r.secs) + '초').padStart(6)}  편집${String(Math.round(r.edits)).padEnd(3)} 스크롤${String(Math.round(r.depth)).padStart(3)}%${back}  ${r.path}${r.fields ? '  [' + r.fields + ']' : ''}`);
  }
  const perDay = {};
  for (const v of visitors) { const d = perDay[v.day] ??= { n: 0, back: 0 }; d.n++; d.back += v.back; }
  console.log(`\n추정 방문자 ${visitors.length}명 · 본 페이지 ${rows.length}개`);
  console.log('일별(한국시간, 재방문 = 다른 날 왔던 사람)');
  for (const [d, x] of Object.entries(perDay)) console.log(`  ${d}  ${String(x.n).padStart(3)}명  재방문 ${x.back} (${pct(x.back, x.n)})`);
}

/* Cloudflare Web Analytics has been recording since launch, unlike the beacon above.
   Its counts are sampled, so they arrive rounded to the sample interval. */
async function webAnalytics() {
  const from = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 19) + 'Z';
  const to = new Date().toISOString().slice(0, 19) + 'Z';
  const filter = `datetime_geq: "${from}", datetime_leq: "${to}"`;
  const gq = async (fields, order, limit = 15) => {
    const q = `query { viewer { accounts(filter: {accountTag: "${ACCOUNT}"}) { rumPageloadEventsAdaptiveGroups(limit: ${limit}, filter: {${filter}}, orderBy: [${order}]) { count sum { visits } ${fields} } } } }`;
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q })
    }).then(x => x.json());
    return r?.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || [];
  };

  const [tot] = await gq('', 'count_DESC', 1);
  if (!tot) return;
  console.log(`\n═══ Cloudflare Web Analytics (최근 ${DAYS}일) ═══`);
  console.log(`페이지뷰 ${tot.count} · 방문 ${tot.sum.visits} · 방문당 ${(tot.count / Math.max(1, tot.sum.visits)).toFixed(1)}페이지`);
  console.log('(샘플링 집계라 10 단위로 반올림됩니다)\n');

  const entry = await gq('dimensions { requestPath }', 'sum_visits_DESC', 15);
  console.log('진입 페이지 (방문 / 총 뷰)');
  console.log(table(entry.filter(r => r.sum.visits > 0), [
    { h: '경로', f: r => r.dimensions.requestPath },
    { h: '방문', f: r => r.sum.visits },
    { h: '뷰', f: r => r.count }
  ]));

  const inner = entry.filter(r => r.sum.visits === 0 && r.count > 0);
  if (inner.length) {
    console.log('\n사이트 안에서만 열린 페이지 (검색 유입 없음)');
    console.log(table(inner, [
      { h: '경로', f: r => r.dimensions.requestPath },
      { h: '뷰', f: r => r.count }
    ]));
  }

  const ref = await gq('dimensions { refererHost }', 'sum_visits_DESC', 10);
  console.log('\n유입 경로');
  console.log(table(ref, [
    { h: '출처', f: r => r.dimensions.refererHost || '(직접 방문)' },
    { h: '방문', f: r => r.sum.visits },
    { h: '뷰', f: r => r.count }
  ]));

  // Which page each search engine sent people to — the beacon cannot see referrers.
  const land = await gq('dimensions { refererHost requestPath }', 'sum_visits_DESC', 30);
  const fromSearch = land.filter(r => /google|naver|bing|yahoo|daum|duckduckgo|ecosia|yandex|chatgpt|openai|perplexity|gemini|copilot|claude/.test(r.dimensions.refererHost || ''));
  console.log('\n검색엔진·AI → 도착 페이지');
  console.log(fromSearch.length ? table(fromSearch, [
    { h: '검색엔진', f: r => r.dimensions.refererHost },
    { h: '페이지', f: r => r.dimensions.requestPath },
    { h: '방문', f: r => r.sum.visits }
  ]) : '  (없음)');

  const geo = await gq('dimensions { countryName }', 'sum_visits_DESC', 10);
  console.log('\n국가');
  console.log(table(geo, [
    { h: '국가', f: r => r.dimensions.countryName },
    { h: '방문', f: r => r.sum.visits },
    { h: '뷰', f: r => r.count }
  ]));
}
