"use strict";
function educationText(chinese, values) {
  const isZh = (document.documentElement.lang || "").toLowerCase().startsWith("zh");
  const text = isZh ? chinese : ((typeof educationEnglish !== "undefined" && educationEnglish[chinese]) || chinese);
  return values ? text.replace(/\{(\w+)\}/g, (_, key) => values[key]) : text;
}
const el = id => document.getElementById(id);
function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function button(text, action, className) {
  const item = node("button", text, className);
  item.type = "button";
  item.addEventListener("click", action);
  return item;
}
const banks = [
  { name: educationText("校本教研库"), description: educationText("学校自编练习"), topics: [educationText("函数"), educationText("数列")] },
  { name: educationText("区域教研库"), description: educationText("区域共享资源"), topics: [educationText("几何"), educationText("概率")] },
  { name: educationText("授权供应商库"), description: educationText("第三方内容服务"), topics: [educationText("向量"), educationText("统计")] }
];
const questions = [
  { text: educationText("若 f(x) = 2x + 1，求 f(3)。"), choices: ["5","6","7"], answer: "7", why: educationText("把 3 代入，2 × 3 + 1 = 7。") },
  { text: educationText("等差数列 2，5，8，… 的第 5 项是多少？"), choices: ["11","14","17"], answer: "14", why: educationText("首项为 2，加上四个公差 3，得到 14。") },
  { text: educationText("直角三角形的两条直角边分别为 3 和 4，斜边长是多少？"), choices: ["5","6","7"], answer: "5", why: educationText("由勾股定理，斜边长为 √(9 + 16) = 5。") },
  { text: educationText("投掷一枚均匀骰子，点数为偶数的概率是多少？"), choices: ["1/3","1/2","2/3"], answer: "1/2", why: educationText("六种等可能结果中有三个偶数。") },
  { text: educationText("向量 (1, 2) 与 (3, 1) 的数量积是多少？"), choices: ["4","5","6"], answer: "5", why: educationText("对应分量乘积之和为 1 × 3 + 2 × 1 = 5。") },
  { text: educationText("一组数据为 2，4，9，其中位数是多少？"), choices: ["2","4","5"], answer: "4", why: educationText("从小到大排列后，中间位置的数是 4。") }
];
let source = 0;
const basket = new Set();
function topic(index) { return banks[Math.floor(index / 2)].topics[index % 2]; }
function setSource(index) {
  source = index;
  el("query").value = "";
  document.querySelectorAll("[data-source]").forEach(item => {
    item.setAttribute("aria-pressed", String(Number(item.dataset.source) === index));
  });
  renderLibrary();
}
banks.forEach((bank, index) => {
  const item = button("", () => setSource(index), "source");
  item.dataset.source = index;
  item.append(node("span", bank.name), node("small", bank.description));
  el("library-sources").append(item);
});
function renderLibrary() {
  const query = el("query").value.trim().toLowerCase();
  const list = el("bank-results");
  list.replaceChildren();
  let matches = 0;
  banks[source].topics.forEach((label, n) => {
    const index = source * 2 + n;
    const q = questions[index];
    if (!(label + q.text).toLowerCase().includes(query)) return;
    matches++;
    const row = node("div", undefined, "question-row");
    const body = node("div");
    body.append(node("small", educationText("数学 / ") + label), node("p", q.text));
    const pick = button("", () => {
      if (basket.has(index)) basket.delete(index);
      else basket.add(index);
      refresh();
      updateStatus();
      renderPaper();
      if (role === "teacher") renderFlow();
    }, "pick");
    function refresh() {
      pick.textContent = basket.has(index) ? educationText("已选入") : educationText("选入练习");
      pick.setAttribute("aria-pressed", String(basket.has(index)));
    }
    refresh();
    row.append(body, pick);
    list.append(row);
  });
  if (!matches) list.append(node("p", educationText("当前来源没有匹配题目。可以修改关键词或切换题库。"), "empty"));
  function updateStatus() { el("bank-status").textContent = educationText("匹配 {matches} 道 · 已从各来源选入 {selected} 道示例题", { matches, selected: basket.size }); }
  updateStatus();
}
el("query").addEventListener("input", renderLibrary);

const classrooms = new Map(Array.from(el("class-select").options, option => [
  option.value, { slot: "", assigned: [], answers: new Map() }
]));
let role = "academic";
const classroom = () => classrooms.get(el("class-select").value);
function changeRole(next) {
  role = next;
  document.querySelectorAll("[data-role]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.role === role)));
  renderFlow();
}
document.querySelectorAll("[data-role]").forEach(b => b.onclick = () => changeRole(b.dataset.role));
el("class-select").onchange = renderFlow;
function renderFlow() {
  const state = classroom();
  const body = el("flow-body");
  const note = el("flow-note");
  body.replaceChildren();
  note.textContent = "";
  const title = text => body.append(node("h3", text));
  const status = text => { note.textContent = text; };
  if (role === "academic") {
    title(educationText("为这堂课安排教师、教室与时段"));
    const fields = node("div", undefined, "schedule-fields");
    function choice(labelText, options, current) {
      const label = node("label", labelText, "field");
      const select = node("select");
      for (const option of options) select.add(new Option(option, option));
      if (current) select.value = current;
      label.append(select);
      fields.append(label);
      return select;
    }
    const plans = { [educationText("数学分组研讨")]: 12, [educationText("数学全班讲评")]: 32 };
    const rooms = { [educationText("研讨室 201")]: 16, [educationText("阶梯教室 302")]: 40 };
    const plan = choice(educationText("教学安排"), Object.keys(plans), state.plan);
    const teacher = choice(educationText("授课教师"), [educationText("林老师"), educationText("陈老师")], state.teacher);
    const room = choice(educationText("上课教室"), Object.keys(rooms), state.room);
    const slot = choice(educationText("上课时段"), [educationText("周一 · 第一节"), educationText("周二 · 第三节"), educationText("周三 · 第二节")], state.slot);
    function conflict() {
      if (plans[plan.value] > rooms[room.value]) return educationText("教室座位不足，请换到阶梯教室或缩小班额。");
      if (teacher.value === educationText("陈老师") && slot.selectedIndex === 0) return educationText("陈老师周一第一节无可用时段，请调整教师或时间。");
      for (const [name, other] of classrooms) {
        if (other === state || other.slot !== slot.value) continue;
        if (other.teacher === teacher.value) return educationText("{teacher}同时段已在{group}授课。", { teacher: teacher.value, group: name });
        if (other.room === room.value) return educationText("{room}同时段已由{group}使用。", { room: room.value, group: name });
      }
      return "";
    }
    const save = button(educationText("保存并进入教师端"), () => {
      if (conflict()) return;
      Object.assign(state, { plan: plan.value, teacher: teacher.value, room: room.value, slot: slot.value });
      changeRole("teacher");
    }, "button primary");
    function check() {
      const error = conflict();
      save.disabled = Boolean(error);
      status(educationText("本课 {size} 人 · 教室 {seats} 座。", { size: plans[plan.value], seats: rooms[room.value] })
        + (error || educationText("当前组合可排课。")));
    }
    fields.addEventListener("change", check);
    body.append(fields, save);
    check();
  } else if (role === "teacher") {
    title(educationText("为这堂课选择随堂练习"));
    if (!state.slot) {
      body.append(button(educationText("去教务端安排课程"), () => changeRole("academic"), "button primary"));
      status(educationText("先为当前班级安排一节课。"));
      return;
    }
    const selected = basket.size ? Array.from(basket) : [0];
    body.append(node("p", [state.slot, state.plan, state.teacher, state.room].join(" · ")), node("p", (basket.size ? educationText("从题库选入") : educationText("默认示例题")) + " · " + selected.map(topic).join(educationText("、"))));
    const link = node("a", educationText("前往题库调整选题"), "text-link");
    link.href = "#resources";
    body.append(link, button(educationText("派发并进入学生端"), () => {
      state.assigned = selected;
      for (const index of state.answers.keys()) if (!selected.includes(index)) state.answers.delete(index);
      changeRole("student");
      renderReport();
    }, "button primary"));
    status(educationText("此次派发 {qty} 题给{group}。", { qty: selected.length, group: el("class-select").value }));
  } else {
    title(state.assigned.length ? state.slot + educationText(" · 随堂练习") : educationText("本班待接收练习"));
    if (!state.assigned.length) {
      body.append(button(educationText("去教师端查看"), () => changeRole("teacher"), "button primary"));
      status(educationText("派发后的题目会出现在这里。"));
      return;
    }
    state.assigned.forEach(index => {
      const q = questions[index];
      const block = node("div", undefined, "assignment");
      const choices = node("div", undefined, "choices");
      const feedback = node("p", "", "answer-note");
      feedback.setAttribute("role","status");
      function refresh() {
        const value = state.answers.get(index);
        Array.from(choices.children).forEach(b => b.setAttribute("aria-pressed", String(b.textContent === value)));
        feedback.textContent = value === undefined ? "" : (value === q.answer ? educationText("答对了。") : educationText("再看一下思路。")) + q.why;
      }
      for (const value of q.choices) choices.append(button(value, () => { state.answers.set(index, value); refresh(); renderReport(); }, "pick"));
      block.append(node("p", q.text), choices, feedback);
      body.append(block);
      refresh();
    });
    body.append(button(educationText("查看本班学情"), () => {
      el("report-class").value = el("class-select").value;
      renderReport();
      showAnalysis("class");
      location.hash = "insights";
      el("report-class").focus({preventScroll:true});
    }, "button primary"));
  }
}
const snapshots = [
  { week: [28,32,[18,24,26],[28,28,28]], month: [31,32,[72,94,82],[100,112,103]] },
  { week: [30,34,[24,15,23],[30,30,30]], month: [33,34,[94,69,108],[116,105,124]] }
];
const knowledge = [educationText("函数"), educationText("数列"), educationText("几何")];
function renderReport() {
  const select = el("report-class");
  const [attended,total,correct,attempts] = snapshots[select.selectedIndex][el("period").value];
  const sum = values => values.reduce((a,b) => a+b, 0);
  const stats = el("report-stats");
  stats.replaceChildren();
  for (const [value,name] of [[attended + "/" + total,educationText("参与学生")],[Math.round(sum(correct)/sum(attempts)*100) + "%",educationText("整体正确率")]]) {
    const metric = node("div"); metric.append(node("strong",value),node("small",name)); stats.append(metric);
  }
  const chart = el("chart");
  chart.replaceChildren();
  const rates = correct.map((v,i) => Math.round(v/attempts[i]*100));
  rates.forEach((rate,i) => {
    const row = node("div", undefined, "bar-row");
    const track = node("div", undefined, "track");
    const fill = node("i"); fill.style.width = rate + "%"; track.append(fill);
    row.append(node("span",knowledge[i]),track,node("strong",rate + "%"));
    chart.append(row);
  });
  const answers = classrooms.get(select.value).answers;
  const right = Array.from(answers).filter(([index,value]) => questions[index].answer === value).length;
  el("insight").textContent = educationText("讲评建议 · 优先复习{topic}。", { topic: knowledge[rates.indexOf(Math.min(...rates))] });
  if (answers.size) el("insight").append(node("span", educationText("本次课堂体验另有 {total} 道已答，答对 {right} 道。", { total: answers.size, right })));
}
el("report-class").onchange = el("period").onchange = renderReport;
const devices = {
  desktop: [educationText("电脑上并排核对题目和解析"),educationText("备课时保留完整题干与解析，方便教师核对内容、选题组卷。"),educationText("备课视图"),educationText("查看参考解析"),educationText("参考答案为 7。将 3 代入函数即可求值。")],
  tablet: [educationText("平板上分步展开解题过程"),educationText("讲评时先让学生看题，再展开关键步骤，按课堂节奏讲解。"),educationText("讲评视图"),educationText("展开讲评步骤"),educationText("先代入 x = 3，再计算 2 × 3，最后加 1。")],
  phone: [educationText("手机上复习一道随堂练习"),educationText("课后可以在手机上打开练习、查看思路；使用平台拍题入口还可提交题目图片。"),educationText("复习视图"),educationText("查看解题提示"),educationText("从题干中找出自变量的取值，再代入函数。")]
};
function previewDevice(key) {
  const [title, copy, mode, action, detail] = devices[key];
  document.querySelectorAll("[data-device]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.device === key)));
  el("device-frame").dataset.device = key;
  el("device-title").textContent = title; el("device-copy").textContent = copy; el("screen-mode").textContent = mode;
  const disclosure = node("details");
  disclosure.append(node("summary",action),node("p",detail));
  el("screen-task").replaceChildren(disclosure);
}
document.querySelectorAll("[data-device]").forEach(b => b.onclick = () => previewDevice(b.dataset.device));
const customOptions = [
  [educationText("AI 员工"),educationText("确定教务、助教与专业老师的分工和人工复核环节")],
  [educationText("师生 AI 档案"),educationText("梳理学生成就、教师教学辅助及个人档案的记录范围")],
  [educationText("题库接入"),educationText("盘点拟接入的内容来源、授权范围和接口格式")],
  [educationText("教学教务流程"),educationText("核对课程节数、教师时段、班额与教室安排")],
  [educationText("AI 识题与纸笔测评"),educationText("确认拍照解答、组卷打印、收卡复核所需流程")],
  [educationText("自动化分析"),educationText("确定弱点、学情、教学情况与机构运营报告的对象及统计周期")],
  [educationText("品牌与终端"),educationText("明确机构视觉规范以及电脑、平板和手机的适配范围")]
];
function updateBrief() {
  const selected = Array.from(el("options").querySelectorAll("input:checked"), c => customOptions[Number(c.value)][1]);
  el("brief").textContent = selected.length ? el("org").value + educationText("：") + selected.join(educationText("；")) + educationText("。") : educationText("请选择至少一项优先需求。");
  const email = el("brief-email");
  if (selected.length) {
    const lang = (document.documentElement.lang || "").toLowerCase();
    const subject = lang.startsWith("zh") ? "教学教务平台定制需求" : lang.startsWith("de") ? "Anfrage Lehr- und Schulplattform" : "Education platform requirements";
    email.href = "mailto:contact@weiandata.com?subject=" + encodeURIComponent(subject + " · " + el("org").value) +
      "&body=" + encodeURIComponent(el("brief").textContent);
    email.removeAttribute("aria-disabled");
  } else {
    email.removeAttribute("href");
    email.setAttribute("aria-disabled", "true");
  }
}
customOptions.forEach(([title],i) => {
  const label = node("label"); const input = node("input");
  input.type = "checkbox"; input.value = i; input.checked = i === 0; input.onchange = updateBrief;
  label.append(input,document.createTextNode(title)); el("options").append(label);
});
el("org").onchange = updateBrief;
setSource(0); changeRole("academic"); renderReport(); previewDevice("desktop"); updateBrief();
