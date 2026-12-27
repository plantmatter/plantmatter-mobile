/* PLANT MATTER — MOBILE (m.plantmatter.kr) */
(() => {
  const LANGS = ['ko', 'en', 'ja'];
  const DICT = window.PM_I18N || {};
  const root = document.documentElement;
  let lang = LANGS.includes(root.lang) ? root.lang : 'ko';

  const t = (key, vars = {}) => {
    const s = (DICT[lang] && DICT[lang][key]) ?? (DICT.ko && DICT.ko[key]) ?? key;
    return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  };
  const langListeners = [];

  const toast = document.querySelector('.toast');
  const search = document.getElementById('search');
  const searchOpen = document.querySelector('[data-search-open]');
  const input = document.getElementById('search-input');
  const msg = search.querySelector('.search__msg');

  /* 검색창·언어 창·장바구니·메뉴가 열려 있을 때 뒤 화면 스크롤 막기 */
  const lockScroll = () => {
    const open = search.classList.contains('is-open') || Boolean(document.querySelector('.drawer.is-open'))
      || Boolean(document.querySelector('.mega.is-open')) || Boolean(document.querySelector('.nav.is-open'));
    root.style.overflow = open ? 'hidden' : '';
  };

  /* ---------- 언어 ---------- */
  const applyLang = (next, save) => {
    lang = LANGS.includes(next) ? next : 'ko';
    root.lang = lang;
    if (save) { try { localStorage.setItem('pm-lang', lang); } catch (e) {} }
    if (window.PM_SYNC_URL) window.PM_SYNC_URL();   // 일본어면 주소 앞에 /ja (assets/js/layout.js)
    document.title = t('title');
    const pageTitle = document.querySelector('[data-page-title]');   // 이용약관 · 개인정보처리방침처럼 제목 하나뿐인 페이지
    if (pageTitle) document.title = `${t(pageTitle.dataset.i18n)} — PLANT MATTER`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('description'));
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (attr && key) el.setAttribute(attr, t(key));
      });
    });
    msg.textContent = '';
    langListeners.forEach((fn) => fn(lang));
  };
  applyLang(lang, false);

  /* 주소의 ?lang= 은 적용 후 지워서 주소를 깔끔하게 (?c= 같은 다른 값은 유지) */
  const params = new URLSearchParams(location.search);
  if (params.has('lang') || params.has('view')) {
    params.delete('lang');
    params.delete('view');
    const qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : '') + location.hash);
  }

  /* ---------- 탭 아래로 내려오는 메뉴 (PLANT) ---------- */
  /* 탭을 누르면 열리고, 한 번 더 누르거나 어두운 부분을 누르면 닫힘 */
  const gnb = document.querySelector('.gnb');
  const menuTabs = document.querySelectorAll('[data-menu]');
  let openMenu = null;
  const setMenu = (id) => {
    document.querySelectorAll('.mega').forEach((m) => {
      const on = m.id === `menu-${id}`;
      m.classList.toggle('is-open', on);
      m.setAttribute('aria-hidden', String(!on));
    });
    menuTabs.forEach((tab) => {
      const on = tab.dataset.menu === id;
      tab.classList.toggle('is-current', on);
      tab.setAttribute('aria-expanded', String(on));
    });
    gnb.classList.toggle('is-menu-open', Boolean(id));
    openMenu = id || null;
    lockScroll();
  };
  menuTabs.forEach((tab) => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      setMenu(openMenu === tab.dataset.menu ? null : tab.dataset.menu);
    });
  });
  document.querySelectorAll('[data-menu-close]').forEach((el) => el.addEventListener('click', () => setMenu(null)));

  /* ---------- ☰ 메뉴 (화면 전체) — 하위 항목이 있는 줄은 눌러서 펼침 ---------- */
  const nav = document.getElementById('site-nav');
  const navOpen = document.querySelector('[data-nav-open]');
  const setNav = (open, focus = true) => {
    if (!nav) return;
    nav.classList.toggle('is-open', open);
    nav.setAttribute('aria-hidden', String(!open));
    if (navOpen) navOpen.setAttribute('aria-expanded', String(open));
    lockScroll();
    if (!focus) return;
    if (open) nav.querySelector('[data-nav-close]').focus({ preventScroll: true });
    else if (navOpen) navOpen.focus({ preventScroll: true });
  };
  if (nav && navOpen) {
    navOpen.addEventListener('click', () => setNav(true));
    nav.querySelectorAll('[data-nav-close]').forEach((el) => el.addEventListener('click', () => setNav(false)));
    nav.addEventListener('click', (e) => {
      const sub = e.target.closest('[data-nav-sub]');
      if (sub) {
        const on = sub.getAttribute('aria-expanded') !== 'true';
        sub.setAttribute('aria-expanded', String(on));
        document.getElementById(sub.getAttribute('aria-controls')).hidden = !on;
        return;
      }
      if (e.target.closest('a, [data-lang-open]')) setNav(false, false);   // 페이지 이동 · 언어 창으로 넘어갈 때 메뉴 닫기
    });
  }

  /* ---------- 상단 탭: 화면보다 길면 옆으로 밀 수 있고, 가려진 탭이 있는 쪽 끝을 흐리게 ----------
     지금 페이지의 탭(예: CONTACT)이 화면 밖이면 처음부터 보이도록 그만큼 밀어 둠 */
  const tabRow = document.querySelector('.gnb__menu');
  if (tabRow) {
    const more = () => {
      tabRow.classList.toggle('is-more', tabRow.scrollLeft + tabRow.clientWidth < tabRow.scrollWidth - 2);
      tabRow.classList.toggle('is-less', tabRow.scrollLeft > 2);
    };
    const here = tabRow.querySelector('a.is-here');
    const showHere = () => {
      if (!here) return;
      const over = here.getBoundingClientRect().right - (tabRow.getBoundingClientRect().right - 28);   // 오른쪽 흐린 부분(28px)도 피해서
      if (over > 0) tabRow.scrollLeft += over;
      more();
    };
    tabRow.addEventListener('scroll', more, { passive: true });
    window.addEventListener('resize', more);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(showHere);
    showHere();
  }

  /* ---------- 아직 없는 페이지·기능: '준비 중' 안내 ---------- */
  let toastTimer;
  const showToast = (text) => {
    toast.textContent = text;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-show'), 2200);
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-soon]');
    if (!el) return;
    e.preventDefault();
    if (!el.closest('.mega')) setMenu(null);
    showToast(t('soon', { name: t(el.dataset.soon) }));
  });

  /* ---------- 검색 (전체 화면) ---------- */
  const setSearch = (open) => {
    search.classList.toggle('is-open', open);
    search.setAttribute('aria-hidden', String(!open));
    searchOpen.setAttribute('aria-expanded', String(open));
    lockScroll();
    if (open) input.focus({ preventScroll: true });   // 누르는 순간 바로 (아이폰 키보드), 화면은 흔들리지 않게
    else { input.value = ''; showResults(''); input.blur(); }
  };
  searchOpen.addEventListener('click', () => { setMenu(null); renderBrowse(); setSearch(true); if (!popular) loadPopular().then(renderBrowse); });   // 추천 카테고리 순서는 검색 창을 처음 열 때 읽음
  search.querySelector('[data-search-close]').addEventListener('click', () => setSearch(false));
  /* 등록된 식물(products.js) 중 이름(한·영·일)이나 학명이 맞는 것을 입력하는 동안 바로 보여줌.
     띄어쓰기·따옴표는 무시 ('무룽라야' → 무룽 라야) */
  const resultsEl = search.querySelector('.search__results');
  const norm = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s'"‘’“”「」・.·-]/g, '');
  const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  /* ---------- 연관어 검색 (사장님 지시 2026-12-23 '난초, 고사리, 덩굴식물 등 연관된 말로도 검색') ----------
     ① 이름 · 학명 · 원산지에 맞는 식물 (예전 그대로) → ② 연관어 사전(RELATED)에 맞는 식물 → ③ 설명 · 자생 환경 글(한 · 영 · 일)에 그 말이 든 식물 순서로
     연관어는 한국어 · 영어 · 일본어 어느 쪽으로 찾아도 같음 · 낱말을 더하려면 아래 words 에 넣으면 됨 (두 저장소 main.js 같게)
     cat = 분류(category) · genus = 속명 · text = 설명 · 자생 환경 글에 이 말 중 하나가 있으면 · goods = 화분 등 제품의 이름 · 규격 · 제품 정보 표에 이 말이 있으면 */
  const RELATED = [
    { words: ['난초', '난', '란', '난과', '난초과', '착생란', '오키드', 'orchid', 'orchids', 'orchidaceae', 'ラン', '蘭', '洋蘭', 'ラン科'], cat: 'orchid' },
    { words: ['고사리', '고사리류', '양치', '양치류', '양치식물', '펀', 'fern', 'ferns', 'シダ', '羊歯', 'シダ植物'], cat: 'fern' },
    { words: ['괴근', '괴근식물', '코덱스', 'caudex', 'caudiciform', '塊根', '塊根植物', 'コーデックス'], cat: 'caudex' },
    { words: ['열대', '열대식물', '트로피컬', '관엽', '관엽식물', 'tropical', 'tropicalplant', 'foliage', '熱帯', '熱帯植物', '観葉', '観葉植物'], cat: 'tropical' },
    { words: ['덩굴', '덩굴식물', '덩굴성', '넝쿨', '바인', '클라이머', '덩쿨', 'vine', 'vines', 'climber', 'climbers', 'climbing', 'creeper', 'つる', 'ツル', 'つる植物', 'つる性'],
      text: ['덩굴', '타고자랍', '타고오르', 'climb', 'vine', 'つる', 'よじ登'] },
    { words: ['천남성', '천남성과', '아로이드', 'aroid', 'aroids', 'araceae', 'サトイモ', 'サトイモ科', 'アロイド'],
      genus: ['Philodendron', 'Culcasia', 'Bucephalandra', 'Anthurium', 'Alocasia', 'Monstera', 'Schismatoglottis', 'Homalomena', 'Aglaonema', 'Rhaphidophora', 'Scindapsus', 'Epipremnum', 'Amydrium', 'Pothos', 'Aridarum', 'Piptospatha'] },
    { words: ['수초', '수생', '수생식물', '물가', '물가식물', '아쿠아', '어항', '계류', 'aquarium', 'aquatic', 'rheophyte', '水草', '渓流', '渓流植物'], genus: ['Bucephalandra', 'Aridarum', 'Piptospatha'] },
    { words: ['무화과', '고무나무', '피쿠스', 'fig', 'figs', 'イチジク'], genus: ['Ficus'] },
    { words: ['후추', 'pepper', 'コショウ', '胡椒'], genus: ['Piper'] },
    { words: ['착생', '착생식물', 'epiphyte', 'epiphytic', '着生', '着生植物'], cat: 'orchid', text: ['착생', 'epiphyt', '着生'] },
    { words: ['꽃', '꽃피는', '개화', '꽃식물', 'flower', 'flowers', 'flowering', 'bloom', '花', '開花'], text: ['꽃', 'flower', '花'] },
    { words: ['소형', '초소형', '작은', '미니어처', 'small', 'miniature', 'compact', '小型', '小さい'], text: ['소형', '초소형', 'small', 'miniature', '小型'] },   // '미니'는 상품 이름(‘미니 산티아고’ 등)으로 찾게 넣지 않음
    { words: ['무늬', '반점', '점무늬', '은빛', '실버', 'silver', 'spotted', 'spots', '斑', '斑点', 'シルバー'], text: ['반점', '점무늬', '은빛', '은녹색', '은백색', 'silver', 'spot', '斑点', '銀'] },
    { words: ['화분', '토분', '플랜터', '도자기', 'pot', 'pots', 'planter', 'bowl', '鉢', '植木鉢', 'ポット'], goods: ['鉢', 'bowl', 'pot', '화분', '식재', 'planting', '植え付け'] },
  ].map((r) => ({ ...r, words: r.words.map(norm), text: (r.text || []).map(norm), goods: (r.goods || []).map(norm), genus: (r.genus || []).map((g) => g.toLowerCase()) }));
  const isGoods = (p) => !p.category;   // 식물 = 분류(category)가 있는 상품 · 화분 등 제품(PRODUCT · COLLAB)은 없음
  const relatedHit = (r, p) => {
    const genus = String((p.taxon && p.taxon.genus) || (p.sci && p.sci[0]) || '').split(' ')[0].toLowerCase();
    if (r.cat && p.category === r.cat) return true;
    if (r.genus.length && !isGoods(p) && r.genus.includes(genus)) return true;
    if (r.text.length && !isGoods(p)) { const tx = norm([...Object.values(p.desc || {}), ...Object.values(p.habitat || {})].join(' ')); if (r.text.some((w) => tx.includes(w))) return true; }
    if (r.goods.length && isGoods(p)) { const nm = norm(JSON.stringify([p.name, p.sub, p.spec && p.spec.rows])); if (r.goods.some((w) => nm.includes(w))) return true; }
    return false;
  };
  /* 검색어가 사전의 낱말과 같으면 그 묶음 · 이름으로 맞은 식물이 없을 때만 입력 중인 앞부분(고사 → 고사리 · 한글 · 가나 2글자 · 영어 3글자부터)이나 낱말을 품은 말(덩굴식물들 → 덩굴식물)도 */
  const relatedFor = (nq, loose) => {
    const pre = /^[a-z0-9]+$/.test(nq) ? 3 : 2;
    return RELATED.filter((r) => r.words.some((w) => w === nq || (loose && ((nq.length >= pre && w.startsWith(nq)) || (w.length >= 2 && nq.includes(w))))));
  };
  const fieldsOf = (p) => [p.id, ...Object.values(p.name || {}), (p.sci || []).join(' '), (p.sciName || []).join(' '), p.sub || '', p.code || '', ...Object.values(p.origin || {})].map(norm);
  const textOf = (p) => norm([...Object.values(p.desc || {}), ...Object.values(p.habitat || {})].join(' '));
  /* 낱말 하나로 찾기: ① 이름 · 학명 · 원산지 ② 연관어 묶음 ③ 설명 · 자생 환경 글 (두 글자 이상 · 사전 낱말 그대로면 하지 않음 — プラント 의 'ラン' 같은 우연한 겹침)
     사전 낱말이 분류 · 속 묶음이면 그 식물을 먼저 — '란'이 든 이름(부세파란드라)보다 난초가 앞에 */
  const matchOne = (all, w) => {
    const direct = all.filter((p) => fieldsOf(p).some((v) => v.includes(w)));
    const rel = relatedFor(w, !direct.length);
    const byWord = rel.length ? all.filter((p) => rel.some((r) => relatedHit(r, p))) : [];
    const exact = RELATED.some((r) => r.words.includes(w));
    const groupFirst = rel.some((r) => r.words.includes(w) && (r.cat || r.genus.length));
    const seen = new Set();
    const head = (groupFirst ? [...byWord, ...direct] : [...direct, ...byWord]).filter((p) => !seen.has(p.id) && seen.add(p.id));
    const byText = w.length >= 2 && !exact ? all.filter((p) => !seen.has(p.id) && !isGoods(p) && textOf(p).includes(w)) : [];
    const list = [...head, ...byText];
    return { list, related: (!direct.length || exact) && list.length > 0 };
  };
  let lastRelatedOnly = false;   // 이름으로 맞은 식물 없이(또는 사전 낱말로) 찾았는지 — 결과 문구 '‘난초’ 관련 식물 2' (searchRelated)
  const findPlants = (q) => {
    const nq = norm(q);
    lastRelatedOnly = false;
    if (!nq) return [];
    const all = (window.PM_PRODUCTS || []).filter((p) => !/^pm-test/.test(p.id));   // 결제 테스트 상품(pm-test-…)은 검색에 안 나옴 — 주소로만 (2026-12-21)
    /* 띄어 쓴 낱말이 여럿이면 낱말마다 맞는 식물의 겹치는 것 (필로덴드론 미니 · 피커스 덩굴 → 덩굴성 피커스) — 없으면 전체를 한 말로 */
    const words = String(q).trim().split(/\s+/).map(norm).filter(Boolean);
    if (words.length > 1) {
      const each = words.map((w) => matchOne(all, w));
      const both = each[0].list.filter((p) => each.every((e) => e.list.includes(p)));
      if (both.length) { lastRelatedOnly = each.some((e) => e.related); return both; }
    }
    const m = matchOne(all, nq);
    lastRelatedOnly = m.related;
    return m.list;
  };
  /* 검색어가 없을 때 아래에 보이는 것 (사장님 지시 2026-12-18 · 모바일 전반 정리 ③)
     추천 카테고리 = 방문자 많은 카테고리 순으로 5개 (사장님 지시 2026-12-18 · 처음엔 모든 분류)
       순서: Supabase popular_categories (supabase/web41 — 최근 30일 상품 페이지 방문자를 상품의 카테고리별로 · 순서만 받음)
       방문 기록이 없는 카테고리는 판매 중인 상품이 많은 순으로 채움 · 상품이 하나도 없는 카테고리는 뺌 · 받은 순서는 1시간 기억 (sessionStorage)
       카테고리 = PLANT 분류 · COLLAB 협업사 · PRODUCT 제품군 (layout.js 목록 — 관리자에서 바꾸면 따라 바뀜 · 상품의 묶음은 shop.js groupOf 와 같은 순서)
     새롭게 입고된 식물 = 최근 올린 식물 3개 (판매 중인 것 먼저 · products.js 가 최근 순으로 줌) */
  const browseEl = search.querySelector('[data-search-browse]');
  const POP_N = 5;
  const POP_KEY = 'pm-popcats';
  const SB_KEY = 'sb_publishable_qJhjHRcc95Ew7bYRs3Qt4A_N0nQw9hu';   // 공개 키 (auth.js · products.js 와 같음). 시크릿 키는 절대 넣지 말 것
  let popular = null;   // [{ kind, id }] 방문자 많은 순
  let popLoading = null;
  const loadPopular = () => {
    if (popLoading) return popLoading;
    try {
      const c = JSON.parse(sessionStorage.getItem(POP_KEY) || 'null');
      if (c && Array.isArray(c.rows) && Date.now() - c.t < 3600e3) { popular = c.rows; return (popLoading = Promise.resolve()); }
    } catch (e) { /* 저장소를 못 쓰면 새로 읽음 */ }
    popLoading = fetch('https://qssrtzvipwvxcfszxomo.supabase.co/rest/v1/rpc/popular_categories', {
      method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' }, body: '{}',
    }).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((rows) => {
      popular = Array.isArray(rows) ? rows.filter((x) => x && x.kind && x.id) : [];
      try { sessionStorage.setItem(POP_KEY, JSON.stringify({ t: Date.now(), rows: popular })); } catch (e) { /* 없음 */ }
    });
    return popLoading;
  };
  const popularCats = (S) => {
    const prods = window.PM_PRODUCTS || [];
    const GROUPS = [
      ['plant', '/plant/', window.PM_CATEGORIES, (p, id) => p.category === id],
      ['collab', '/collaboration/', window.PM_COLLABS, (p, id) => !p.category && p.collab === id],
      ['product', '/products/', window.PM_PRODUCT_LINES, (p, id) => !p.category && !p.collab && p.line === id],
    ];
    const cands = GROUPS.flatMap(([kind, base, list, has]) => (list || []).map((c) => {
      const mine = prods.filter((p) => has(p, c.id));
      return { kind, id: c.id, name: c.name, href: `${base}?c=${encodeURIComponent(c.id)}`, n: mine.length, sale: S ? mine.filter(S.onSale).length : mine.length };
    })).filter((c) => c.n > 0);
    const rank = (c) => { const i = (popular || []).findIndex((r) => r.kind === c.kind && r.id === c.id); return i < 0 ? 1e9 : i; };
    return cands.sort((a, b) => rank(a) - rank(b) || b.sale - a.sale || b.n - a.n).slice(0, POP_N);
  };
  const renderBrowse = () => {
    if (!browseEl) return;
    const S = window.PM_SHOP;
    const chips = popularCats(S).map((c) => `<a class="pill" href="${c.href}">${escHtml(c.name)}</a>`);
    const plants = (window.PM_PRODUCTS || []).filter((p) => p.category && (!S || S.category(p.category)))
      .sort((a, b) => (Date.parse(b.created) || 0) - (Date.parse(a.created) || 0));
    const fresh = [...(S ? plants.filter(S.onSale) : []), ...plants].filter((p, i, all) => all.indexOf(p) === i).slice(0, 3);
    browseEl.innerHTML = (chips.length ? `<p class="search__h">${escHtml(t('searchBrowse'))}</p><div class="search__chips">${chips.join('')}</div>` : '')
      + (fresh.length ? `<p class="search__h">${escHtml(t('searchNew'))}</p><ul class="search__new">${fresh.map((p) => {
        const name = S ? S.nameOf(p, lang) : (p.name && (p.name[lang] || p.name.ko)) || p.id;
        return `<li><a href="/product/?id=${encodeURIComponent(p.id)}"><span class="search__img${p.plain ? ' is-plain' : ''}"><img src="${escHtml(p.image)}" alt="" width="750" height="1000" loading="lazy"></span>`
          + `<span class="search__name">${S ? S.nameHtml(name) : escHtml(name)}</span></a></li>`;
      }).join('')}</ul>` : '');
  };
  const showResults = (q, submitted = false) => {
    const query = q.trim();
    if (browseEl) browseEl.hidden = Boolean(query);
    if (!query) {
      resultsEl.innerHTML = '';
      msg.textContent = submitted ? t('searchEmpty') : '';
      return;
    }
    const list = findPlants(query);
    msg.textContent = !list.length ? t('searchNone', { q: query }) : lastRelatedOnly ? t('searchRelated', { q: query, n: list.length }) : t('searchCount', { n: list.length });   // 연관어로만 찾았으면 '‘난초’ 관련 식물 3'
    resultsEl.innerHTML = list.map((p) => {
      const S = window.PM_SHOP;
      const name = S ? S.nameOf(p, lang) : (p.name && (p.name[lang] || p.name.ko)) || p.id;   // [LA] 계통 표시 · (from …) 도 다른 화면과 같게
      const [italic = '', rest = ''] = p.sci || [];
      const price = p.price == null ? t('priceAsk') : `₩ ${Number(p.price).toLocaleString('ko-KR')}`;
      return `<li><a class="hit" href="/product/?id=${encodeURIComponent(p.id)}">
        <span class="hit__img${p.plain ? ' is-plain' : ''}"><img src="${escHtml(p.image)}" alt="" width="750" height="1000" loading="lazy"></span>
        <span class="hit__text"><span class="hit__name">${S ? S.nameHtml(name) : escHtml(name)}</span><span class="hit__sci">${p.sub ? escHtml(p.sub) : `<i>${escHtml(italic)}</i> ${escHtml(rest)}`}</span></span>
        <span class="hit__price">${escHtml(price)}</span>
      </a></li>`;
    }).join('');
  };
  let searchTimer;
  input.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => showResults(input.value), 120);
  });
  langListeners.push(() => { renderBrowse(); if (search.classList.contains('is-open')) showResults(input.value); });
  (window.PM_PRODUCTS_READY || Promise.resolve()).then(renderBrowse, () => {});   // 제품 목록을 다 읽은 뒤 한 번 더 (처음 열 때 아직 못 읽었을 수 있음)
  search.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(searchTimer);
    showResults(input.value, true);
    input.blur();
  });

  /* ---------- 언어 설정 창 ---------- */
  const drawer = document.getElementById('lang-drawer');
  const drawerOpeners = document.querySelectorAll('[data-lang-open]');   // 하단 'VIEW IN KOREAN' · ☰ 메뉴의 '언어 설정'
  let drawerOpen = drawerOpeners[drawerOpeners.length - 1];
  const langSelect = document.getElementById('lang-select');
  const setDrawer = (open) => {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    drawerOpeners.forEach((b) => b.setAttribute('aria-expanded', String(open)));
    lockScroll();
    if (open) langSelect.value = lang;
    else drawerOpen.focus();
  };
  drawerOpeners.forEach((b) => b.addEventListener('click', () => {
    drawerOpen = b.closest('.nav') ? (navOpen || b) : b;   // 닫으면 연 자리로 (메뉴에서 열었으면 ☰ 버튼)
    setMenu(null);
    setDrawer(true);
  }));
  drawer.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', () => setDrawer(false)));
  document.getElementById('lang-form').addEventListener('submit', (e) => {
    e.preventDefault();
    applyLang(langSelect.value, true);
    setDrawer(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (drawer.classList.contains('is-open')) setDrawer(false);
    else if (nav && nav.classList.contains('is-open')) setNav(false);
    else if (openMenu) setMenu(null);
    else if (search.classList.contains('is-open')) setSearch(false);
  });

  /* 다른 페이지 스크립트(PLANT 목록 등)와 공유 */
  window.PM = {
    t,
    getLang: () => lang,
    onLang: (fn) => langListeners.push(fn),
    closeMenu: () => { setMenu(null); if (nav && nav.classList.contains('is-open')) setNav(false, false); },
    closeSearch: () => { if (search.classList.contains('is-open')) setSearch(false); },
    toast: showToast,
    lockScroll,   // 장바구니(cart.js)가 열고 닫을 때 부름
  };

  /* ---------- 홈 사진 슬라이드 (자동으로 넘어감) ---------- */
  const SLIDE_INTERVAL = 6000;   /* 한 장이 머무는 시간 (밀리초) · PC 와 같음 (넘어가는 움직임만 모바일이 빠름 — style.css .slides__track) */
  const hero = document.querySelector('.hero');
  /* 홈: 상단 바는 영상 위에 투명하게 얹히고, 영상을 지나 내리면 흰 바탕 (style.css .gnb.is-solid) */
  if (hero && gnb) {
    const solid = () => gnb.classList.toggle('is-solid', window.scrollY > hero.offsetHeight - gnb.offsetHeight - 1);
    window.addEventListener('scroll', solid, { passive: true });
    window.addEventListener('resize', solid);
    solid();
  }
  const track = hero && hero.querySelector('.slides__track');
  if (track) {
    const bars = [...hero.querySelectorAll('.bar')];
    const count = bars.length;
    /* 마지막 → 첫 장으로 이어지게 첫 장 복사본을 맨 뒤에 붙임 */
    const clone = track.children[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelector('img')?.removeAttribute('fetchpriority');
    track.appendChild(clone);
    /* 영상 칸: 보이는 동안만 처음부터 재생 (소리 없음, 반복). 다른 칸으로 가면 멈춤.
       '동작 줄이기' 설정을 켠 기기는 첫 장면(poster)만 보여 줌 */
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const videoAt = (i) => (track.children[i] ? track.children[i].querySelector('video') : null);
    const syncVideos = (i, restart = true) => {
      [...track.children].forEach((s, j) => {
        const v = s.querySelector('video');
        if (!v) return;
        if (j === i && !still.matches && !document.hidden) {
          v.muted = true;
          if (restart) { try { v.currentTime = 0; } catch (e) { /* 아직 못 읽음 */ } }
          const pr = v.play();
          if (pr && pr.catch) pr.catch(() => {});
        } else v.pause();
      });
    };
    hero.style.setProperty('--interval', `${SLIDE_INTERVAL}ms`);

    let index = 0;
    let busy = false;
    let busyTimer;
    const setPos = (i, animate) => {
      track.style.transition = animate ? '' : 'none';
      track.style.transform = `translateX(${-i * 100}%)`;
      if (!animate) void track.offsetWidth;   /* 즉시 적용 */
    };
    const activate = (k) => {
      bars.forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-current', 'false'); });
      void bars[k].offsetWidth;               /* 막대 채우기 처음부터 다시 */
      bars[k].classList.add('is-active');
      bars[k].setAttribute('aria-current', 'true');
      [...track.children].forEach((s, j) => {
        if (j < count) s.setAttribute('aria-hidden', String(j !== k));
        s.querySelectorAll('a').forEach((l) => { l.tabIndex = j === k ? 0 : -1; });   /* 안 보이는 사진의 '제품 보기'는 Tab 으로 가지 않게 */
      });
      document.body.classList.toggle('is-hero-dark', track.children[k].dataset.tone === 'dark');   /* 어두운 사진이면 아래 막대를 흰색으로 (style.css) */
    };
    const goTo = (target) => {
      if (busy || target === index) return;
      busy = true;
      clearTimeout(busyTimer);
      busyTimer = setTimeout(() => { busy = false; }, 1000);   /* 넘어가는 시간(.75s)보다 조금 길게 */
      if (target < 0) { setPos(count, false); target = count - 1; }   /* 첫 장에서 뒤로: 복사본 위치로 옮긴 뒤 이동 */
      index = target;
      setPos(index, true);
      activate(index % count);
      syncVideos(index);
    };
    const next = () => goTo(index + 1);
    const prev = () => goTo(index - 1);
    track.addEventListener('transitionend', (e) => {
      if (e.target !== track) return;
      busy = false;
      if (index === count) {   /* 복사본에 도착하면 진짜 첫 장으로 조용히 교체 (영상이면 이어서 재생) */
        const cv = videoAt(count);
        const rv = videoAt(0);
        index = 0;
        setPos(0, false);
        if (cv && rv) { try { rv.currentTime = cv.currentTime; } catch (e) { /* 무시 */ } syncVideos(0, false); }
      }
    });

    bars.forEach((b, k) => {
      /* 막대가 다 차면 다음 사진으로 */
      b.querySelector('.bar__fill').addEventListener('animationend', () => { if (b.classList.contains('is-active')) next(); });
      b.addEventListener('click', () => {
        const cur = index % count;
        if (k === cur) return;
        goTo(k === 0 && cur === count - 1 ? count : k);
      });
    });

    /* 손가락으로 밀어 넘기기 */
    let sx = null;
    let sy = null;
    const area = hero.querySelector('.slides');
    area.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    area.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { (dx < 0 ? next : prev)(); swipedAt = Date.now(); }
      sx = null;
    }, { passive: true });
    /* 사진 전체가 링크인 슬라이드: 밀어서 넘긴 직후의 누름은 링크로 가지 않게 */
    let swipedAt = 0;
    area.addEventListener('click', (e) => { if (Date.now() - swipedAt < 400 && e.target.closest('a')) e.preventDefault(); }, true);

    /* 다른 탭을 보고 있을 때는 멈춤 */
    document.addEventListener('visibilitychange', () => { hero.classList.toggle('is-paused', document.hidden); syncVideos(index, false); });

    setPos(0, false);
    activate(0);
    syncVideos(0);
  }
})();
