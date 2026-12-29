"use strict";

// 기본 명언 20개 (주제마다 4개)
const DEFAULT_QUOTES = [
  { theme: "행복", text: "행복은 우리 자신에게 달려 있다.", author: "아리스토텔레스" },
  { theme: "행복", text: "만족할 줄 아는 사람은 부유하다.", author: "노자" },
  { theme: "행복", text: "웃으면 복이 온다.", author: "한국 속담" },
  { theme: "행복", text: "현재를 즐겨라. 내일에 너무 기대지 마라.", author: "호라티우스" },

  { theme: "사랑", text: "사랑받고 싶다면 먼저 사랑하라.", author: "세네카" },
  { theme: "사랑", text: "사랑은 모든 것을 이긴다.", author: "베르길리우스" },
  { theme: "사랑", text: "사랑은 오래 참고 사랑은 온유하다.", author: "고린도전서 13장" },
  { theme: "사랑", text: "가는 말이 고와야 오는 말이 곱다.", author: "한국 속담" },

  { theme: "용기", text: "천 리 길도 한 걸음부터.", author: "노자" },
  { theme: "용기", text: "시작이 반이다.", author: "한국 속담" },
  { theme: "용기", text: "가장 큰 영광은 넘어질 때마다 다시 일어서는 데 있다.", author: "올리버 골드스미스" },
  { theme: "용기", text: "용기는 두려움이 없는 것이 아니라 두려움을 이겨 내는 것이다.", author: "넬슨 만델라" },

  { theme: "위로", text: "이 또한 지나가리라.", author: "페르시아 격언" },
  { theme: "위로", text: "비 온 뒤에 땅이 굳는다.", author: "한국 속담" },
  { theme: "위로", text: "고생 끝에 낙이 온다.", author: "한국 속담" },
  { theme: "위로", text: "겨울이 오면 봄도 멀지 않으리.", author: "퍼시 비시 셸리" },

  { theme: "행운", text: "행운은 준비된 자를 찾아온다.", author: "루이 파스퇴르" },
  { theme: "행운", text: "행운은 용감한 자를 돕는다.", author: "테렌티우스" },
  { theme: "행운", text: "하늘이 무너져도 솟아날 구멍이 있다.", author: "한국 속담" },
  { theme: "행운", text: "쥐구멍에도 볕 들 날 있다.", author: "한국 속담" },
].map((q, i) => ({ ...q, id: `default-${i}` }));

const THEMES = ["행복", "사랑", "용기", "위로", "행운"];
const STORAGE_KEY = "fortune-cookie-quotes";

const $ = (id) => document.getElementById(id);
const stage = $("stage");
const cookie = $("cookie");
const paper = $("paper");
const copyBtn = $("copy-btn");
const shareBtn = $("share-btn");
const statusEl = $("status");
const form = $("quote-form");
const textInput = $("text-input");
const authorInput = $("author-input");
const themeInput = $("theme-input");
const saveBtn = $("save-btn");
const cancelBtn = $("cancel-btn");
const list = $("quote-list");
const manageStatus = $("manage-status");

let customQuotes = loadQuotes();
let current = null;
let editingId = null;
let drawTimer = null;

/* ---------- 저장소(localStorage) ---------- */

function loadQuotes() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(data)) return [];
    // 형식이 잘못된 값은 걸러 냅니다
    return data.filter((q) => q && typeof q.id === "string" && typeof q.text === "string" && typeof q.author === "string")
      .map((q) => ({ ...q, theme: THEMES.includes(q.theme) ? q.theme : "행운" }));
  } catch {
    return [];
  }
}

function saveQuotes(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    customQuotes = next;
    return true;
  } catch {
    manageStatus.textContent = "저장하지 못했어요. 브라우저의 저장 공간 설정을 확인해 주세요.";
    return false;
  }
}

/* ---------- 행운 뽑기 ---------- */

function pickQuote() {
  const all = [...DEFAULT_QUOTES, ...customQuotes];
  // 바로 앞에 나온 명언은 연속으로 나오지 않게 합니다
  const pool = current ? all.filter((q) => q.id !== current.id) : all;
  return pool[Math.floor(Math.random() * pool.length)];
}

function showQuote(q) {
  current = q;
  $("quote-theme").textContent = q.theme;
  $("quote-text").textContent = q.text;
  $("quote-author").textContent = `— ${q.author}`;
  paper.hidden = false;
  // 애니메이션을 처음부터 다시 재생합니다
  paper.style.animation = "none";
  void paper.offsetWidth;
  paper.style.animation = "";
  stage.classList.add("open");
  cookie.setAttribute("aria-label", "포춘쿠키 다시 열기");
  copyBtn.disabled = false;
  shareBtn.disabled = false;
}

function drawFortune() {
  clearTimeout(drawTimer);
  statusEl.textContent = "";
  const next = pickQuote();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (stage.classList.contains("open") && !reduceMotion) {
    // 이미 열린 쿠키는 잠깐 닫았다가 다시 엽니다
    stage.classList.remove("open");
    paper.hidden = true;
    copyBtn.disabled = true;
    shareBtn.disabled = true;
    drawTimer = setTimeout(() => showQuote(next), 450);
  } else {
    showQuote(next);
  }
}

cookie.addEventListener("click", drawFortune);
$("draw-btn").addEventListener("click", drawFortune);

/* ---------- 복사와 공유 ---------- */

function message() {
  return `🥠 나의 작은 행운\n"${current.text}" — ${current.author}`;
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* 아래 대체 방법을 사용합니다 */ }
  }
  const temp = document.createElement("textarea");
  temp.value = text;
  temp.setAttribute("readonly", "");
  temp.style.position = "fixed";
  temp.style.opacity = "0";
  document.body.appendChild(temp);
  temp.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  temp.remove();
  copyBtn.focus();
  return ok;
}

copyBtn.addEventListener("click", async () => {
  if (!current) return;
  const ok = await copyText(message());
  statusEl.textContent = ok ? "명언을 복사했어요! 원하는 곳에 붙여 넣어 보세요." : "복사하지 못했어요. 문구를 직접 선택해 복사해 주세요.";
});

shareBtn.addEventListener("click", async () => {
  if (!current) return;
  const text = message();
  const isWeb = location.protocol.startsWith("http");
  const url = isWeb ? location.href.split("#")[0] : "";

  if (navigator.share) {
    try {
      await navigator.share({ title: "나의 작은 행운", text, ...(url ? { url } : {}) });
      statusEl.textContent = "행운을 나누었어요!";
      return;
    } catch (err) {
      // 사용자가 공유 창을 닫은 경우에는 아무것도 하지 않습니다
      if (err.name === "AbortError") {
        statusEl.textContent = "공유를 취소했어요.";
        return;
      }
    }
  }

  // Web Share API를 쓸 수 없으면 X(트위터) 공유 링크를 엽니다
  const params = new URLSearchParams({ text });
  if (url) params.set("url", url);
  window.open(`https://twitter.com/intent/tweet?${params}`, "_blank", "noopener,noreferrer");
  statusEl.textContent = "X(트위터) 공유 창을 열었어요.";
});

/* ---------- 나만의 문구 추가·수정·삭제 ---------- */

function setError(input, errorId, msg) {
  $(errorId).textContent = msg;
  if (msg) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

function updateCount() {
  $("text-count").textContent = `${textInput.value.length} / 120`;
}

textInput.addEventListener("input", () => {
  updateCount();
  if (textInput.value.trim()) setError(textInput, "text-error", "");
});
authorInput.addEventListener("input", () => {
  if (authorInput.value.trim()) setError(authorInput, "author-error", "");
});

function resetForm() {
  form.reset();
  editingId = null;
  saveBtn.textContent = "문구 저장하기";
  cancelBtn.hidden = true;
  setError(textInput, "text-error", "");
  setError(authorInput, "author-error", "");
  updateCount();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = textInput.value.trim();
  const author = authorInput.value.trim();
  setError(textInput, "text-error", text ? "" : "명언 문구를 입력해 주세요.");
  setError(authorInput, "author-error", author ? "" : "저자를 입력해 주세요.");
  if (!text) return textInput.focus();
  if (!author) return authorInput.focus();

  const theme = themeInput.value;
  const wasEditing = Boolean(editingId);
  const next = wasEditing
    ? customQuotes.map((q) => (q.id === editingId ? { ...q, text, author, theme } : q))
    : [{ id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, author, theme }, ...customQuotes];

  if (!saveQuotes(next)) return;

  // 지금 보이는 명언을 수정했다면 종이 메시지도 함께 바꿉니다
  if (wasEditing && current && current.id === editingId) {
    const updated = customQuotes.find((q) => q.id === editingId);
    current = updated;
    $("quote-theme").textContent = updated.theme;
    $("quote-text").textContent = updated.text;
    $("quote-author").textContent = `— ${updated.author}`;
  }

  resetForm();
  renderList();
  manageStatus.textContent = wasEditing ? "문구를 수정했어요." : "새 문구를 저장했어요.";
});

cancelBtn.addEventListener("click", () => {
  resetForm();
  renderList();
  manageStatus.textContent = "수정을 취소했어요.";
  textInput.focus();
});

function startEdit(q) {
  resetForm();
  editingId = q.id;
  textInput.value = q.text;
  authorInput.value = q.author;
  themeInput.value = q.theme;
  saveBtn.textContent = "수정 완료";
  cancelBtn.hidden = false;
  updateCount();
  renderList();
  manageStatus.textContent = "문구를 수정하고 있어요.";
  textInput.focus();
}

function removeQuote(q) {
  if (!window.confirm(`"${q.text}" 문구를 삭제할까요?`)) return;
  if (!saveQuotes(customQuotes.filter((item) => item.id !== q.id))) return;
  if (editingId === q.id) resetForm();
  renderList();
  manageStatus.textContent = "문구를 삭제했어요.";
  $("list-title").focus();
}

function makeButton(label, className, ariaLabel, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `btn small ${className}`;
  btn.textContent = label;
  btn.setAttribute("aria-label", ariaLabel);
  btn.addEventListener("click", onClick);
  return btn;
}

function renderList() {
  list.replaceChildren();
  $("list-count").textContent = customQuotes.length;
  $("empty-list").hidden = customQuotes.length > 0;

  for (const q of customQuotes) {
    const li = document.createElement("li");
    if (q.id === editingId) li.classList.add("editing");

    // textContent로 넣어 사용자 입력이 코드로 실행되지 않게 합니다
    const text = document.createElement("p");
    text.textContent = q.text;
    const meta = document.createElement("p");
    meta.className = "item-meta";
    meta.textContent = `${q.theme} · ${q.author}`;

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.append(
      makeButton("수정", "", `수정: ${q.text}`, () => startEdit(q)),
      makeButton("삭제", "ghost", `삭제: ${q.text}`, () => removeQuote(q)),
    );

    li.append(text, meta, actions);
    list.append(li);
  }
}

// 다른 탭에서 바꾼 내용도 반영합니다
window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY) return;
  customQuotes = loadQuotes();
  if (editingId && !customQuotes.some((q) => q.id === editingId)) resetForm();
  renderList();
});

renderList();

/* ---------- 다크모드 ---------- */

const THEME_KEY = "fortune-cookie-theme";
const themeBtn = $("theme-btn");
const root = document.documentElement;
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function isDark() {
  return root.dataset.theme ? root.dataset.theme === "dark" : darkQuery.matches;
}

function syncTheme() {
  const dark = isDark();
  themeBtn.setAttribute("aria-pressed", String(dark));
  document.querySelector('meta[name="theme-color"]').content = dark ? "#2a1f22" : "#fff6e6";
}

themeBtn.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch { /* 저장이 막혀 있어도 화면은 바뀝니다 */ }
  syncTheme();
});

darkQuery.addEventListener("change", syncTheme);
syncTheme();
