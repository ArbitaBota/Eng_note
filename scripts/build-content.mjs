/**
 * content-src/*.txt (원고) → data/*.json 생성 + 검증
 *   node scripts/build-content.mjs
 *
 * 원고 형식
 *   @file 파일이름.json
 *   @frame 유형 = 답변 뼈대
 *   @cats 분류1, 분류2      (없으면 오픽 분류: 자기소개|서베이|돌발|롤플레이)
 *   @freetypes             (유형 이름 자유, @frame 없어도 됨 — 문법·동사 파트)
 *   T 주제id | 주제이름 | 분류 | (주제 설명)
 *   Q 질문id | 유형 | 영어 질문 | 한국어 해석 | (d=설명)
 *   - [S]덩어리 [V]덩어리 ... | 해석 | n=포인트 설명 | x=만능 표현
 *   # 주석
 *
 * 말문 트기 원고에서 더 쓰는 것 (speaking_core.txt)
 *   > 단원 설명 문단
 *   X 틀린 문장 => 맞는 문장 | 이유
 *   - [S]덩어리{우리말 힌트} ... | 해석 | s=상황 | a=다른 답 / 다른 답 | p=상대 말 | pk=상대 말 해석
 *     (' 로 시작하는 덩어리 'm, 'll 은 앞말에 붙인다)
 *   ! 보기 / 보기 / ... | 정답 번호 | 설명 ^ 설명
 *
 * 단어장 원고 (*.vocab.txt)
 *   @file 파일이름.json
 *   G 그룹id | 그룹이름 | 설명
 *   단어 | 품사 | 뜻 | 예문 | 예문 해석
 * 영어 문장(en)은 덩어리를 공백으로 이어서 만든다.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'content-src');
const OUT = path.join(ROOT, 'data');
const ROLES = { S: '주어', V: '동사', O: '목적어', C: '보어', M: '수식어', L: '연결어' };
const TYPES = ['자기소개', '묘사', '루틴', '비교', '경험', '질문하기', '문제해결'];
const CATS = ['자기소개', '서베이', '돌발', '롤플레이'];

const errors = [];
const docs = [];
const ids = new Set();
let stats = { files: 0, topics: 0, questions: 0, sentences: 0 };
const xs = new Map();

for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith('.txt') && !f.endsWith('.vocab.txt')).sort()) {
  const lines = fs.readFileSync(path.join(SRC, f), 'utf8').split('\n');
  let doc, topic, question;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const at = `${f}:${i + 1}`;
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@file ')) {
      doc = { file: line.slice(6).trim(), cats: CATS, free: false, json: { roles: ROLES, frames: {}, topics: [] } };
      docs.push(doc);
    } else if (line.startsWith('@cats ')) {
      doc.cats = line.slice(6).split(',').map((s) => s.trim());
    } else if (line === '@freetypes') {
      doc.free = true;
    } else if (line.startsWith('@frame ')) {
      const [k, v] = line.slice(7).split('=').map((s) => s.trim());
      doc.json.frames[k] = v;
    } else if (line.startsWith('T ')) {
      const [id, name, category, desc] = line.slice(2).split(' | ').map((s) => s.trim());
      if (!doc.cats.includes(category)) errors.push(`${at} 분류 오류: ${category}`);
      topic = { id, name, category, ...(desc ? { desc } : {}), questions: [] };
      doc.json.topics.push(topic);
    } else if (line.startsWith('Q ')) {
      const [id, type, q, qKo, d] = line.slice(2).split(' | ').map((s) => s.trim());
      if (!doc.free && !TYPES.includes(type)) errors.push(`${at} 유형 오류: ${type}`);
      if (!qKo) errors.push(`${at} 질문 칸 부족`);
      if (d && !d.startsWith('d=')) errors.push(`${at} 다섯째 칸은 d=설명 이어야 해요`);
      if (ids.has(id)) errors.push(`${at} 질문 id 중복: ${id}`);
      ids.add(id);
      question = { id, type, q, qKo, ...(d ? { d: d.slice(2).trim() } : {}), answer: [] };
      topic.questions.push(question);
    } else if (line.startsWith('- ')) {
      const parts = line.slice(2).split(' | ').map((s) => s.trim());
      const [chunkSrc, ko, ...rest] = parts;
      const bits = chunkSrc.split(/\[([SVOCML])\]/);
      if (bits[0].trim()) errors.push(`${at} 첫 덩어리 앞에 역할 표시가 없어요`);
      const c = [];
      const g = [];
      for (let k = 1; k < bits.length; k += 2) {
        const t = bits[k + 1].trim();
        if (!t) errors.push(`${at} 빈 덩어리`);
        const m = t.match(/^(.*?)\{([^{}]+)\}$/);
        if (m) g.push(m[2].trim());
        else if (/[{}]/.test(t)) errors.push(`${at} 우리말 힌트 { } 모양 오류`);
        c.push([m ? m[1].trim() : t, bits[k]]);
      }
      if (g.length && g.length !== c.length) errors.push(`${at} 우리말 힌트가 빠진 덩어리가 있어요`);
      const card = { en: c.map((x) => x[0]).join(' ').replace(/ (?=')/g, ''), ko, c, ...(g.length ? { g } : {}) };
      if (!ko) errors.push(`${at} 해석 없음`);
      for (const r of rest) {
        if (r.startsWith('n=')) card.n = r.slice(2).trim();
        else if (r.startsWith('x=')) card.x = r.slice(2).trim();
        else if (r.startsWith('s=')) card.s = r.slice(2).trim();
        else if (r.startsWith('a=')) card.a = r.slice(2).split(' / ').map((x) => x.trim());
        else if (r.startsWith('pk=')) card.pk = r.slice(3).trim();
        else if (r.startsWith('p=')) card.p = r.slice(2).trim();
        else errors.push(`${at} 알 수 없는 칸: ${r}`);
      }
      if (/\s{2,}/.test(card.en)) errors.push(`${at} 공백 두 칸`);
      if (card.x) xs.set(card.x, (xs.get(card.x) ?? 0) + 1);
      question.answer.push(card);
      stats.sentences++;
    } else if (line.startsWith('> ')) {
      topic.learn ??= { why: [], bad: '', good: '', trap: '' };
      topic.learn.why.push(line.slice(2).trim());
    } else if (line.startsWith('X ')) {
      const m = line.slice(2).match(/^(.+?) => (.+?) \| (.+)$/);
      if (!m || !topic.learn) errors.push(`${at} X 줄은 설명(>) 뒤에 '틀린 문장 => 맞는 문장 | 이유'로 써요`);
      else Object.assign(topic.learn, { bad: m[1], good: m[2], trap: m[3] });
    } else if (line.startsWith('! ')) {
      const [opts, n, why] = line.slice(2).split(' | ').map((x) => x.trim());
      const o = opts.split(' / ').map((x) => x.trim());
      const a = Number(n) - 1;
      if (new Set(o).size !== o.length) errors.push(`${at} 보기 중복`);
      if (!o[a] || !why) errors.push(`${at} 정답 번호나 설명 오류`);
      // 빈칸에 정답을 넣은 문장이 아래 문장 카드와 같은지 확인
      const filled = question.q.replace('___', o[a]).replace(/ (?=')/g, '');
      if (filled !== question.answer[0]?.en) errors.push(`${at} 정답을 넣은 문장이 카드와 달라요: ${filled}`);
      question.quiz = { o, a, why: why.split(' ^ ') };
    } else errors.push(`${at} 알 수 없는 줄: ${line}`);
  });
}

for (const d of docs) {
  for (const t of d.json.topics) {
    stats.topics++;
    for (const q of t.questions) {
      stats.questions++;
      if (!q.answer.length) errors.push(`${q.id}: 답변 문장이 없어요`);
      if (!d.free && !d.json.frames[q.type]) errors.push(`${d.file}: '${q.type}' 유형의 답변 뼈대(@frame)가 없어요`);
    }
  }
}

/* ---------- 단어장 ---------- */
const POS = ['명', '동', '형', '부', '구', '접', '전'];
const vocabStats = [];
for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith('.vocab.txt')).sort()) {
  const lines = fs.readFileSync(path.join(SRC, f), 'utf8').split('\n');
  let doc, group;
  const seen = new Map();
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const at = `${f}:${i + 1}`;
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@file ')) {
      doc = { file: line.slice(6).trim(), json: { groups: [] } };
      docs.push(doc);
      vocabStats.push(doc);
    } else if (line.startsWith('G ')) {
      const [id, name, desc] = line.slice(2).split(' | ').map((x) => x.trim());
      group = { id, name, desc: desc ?? '', words: [] };
      doc.json.groups.push(group);
    } else {
      const parts = line.split(' | ').map((x) => x.trim());
      if (parts.length !== 5 || parts.some((x) => !x)) return errors.push(`${at} 칸이 5개가 아니에요: ${line}`);
      const [w, pos, ko, ex, exKo] = parts;
      if (!POS.includes(pos)) errors.push(`${at} 품사 오류: ${pos}`);
      const id = w.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (seen.has(id)) errors.push(`${at} 단어 중복: ${w} (${seen.get(id)})`);
      seen.set(id, at);
      group.words.push({ id, w, pos, ko, ex, exKo });
    }
  });
}

if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exit(1);
}
for (const d of docs) {
  fs.writeFileSync(path.join(OUT, d.file), JSON.stringify(d.json, null, 2) + '\n');
  stats.files++;
}
console.log(stats);
for (const d of vocabStats)
  console.log(`${d.file}: ${d.json.groups.length}개 그룹, ${d.json.groups.reduce((n, g) => n + g.words.length, 0)}단어`,
    d.json.groups.map((g) => `${g.name} ${g.words.length}`).join(' · '));
console.log('만능 표현', xs.size, '개:');
for (const [x, n] of [...xs].sort((a, b) => b[1] - a[1])) console.log(`  ${n}× ${x}`);
