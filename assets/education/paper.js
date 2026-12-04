"use strict";

const photoSteps = {
  read: [educationText("识别到题干与学生作答"), educationText("一个等差数列的首项为 4，公差为 3，求第 8 项。"), educationText("从作答区域读到的答案是 28。")],
  solve: [educationText("第 8 项是 25"), educationText("从第 1 项到第 8 项，一共增加 7 个公差。"), educationText("a₈ = a₁ + (8 − 1)d = 4 + 7 × 3 = 25。")],
  review: [educationText("学生作答 28，参考答案 25"), educationText("28 是在首项上加了 8 个公差。可以先写出第 1、2、3 项，对照项数和累加次数。"), educationText("在正式平台，教师可以对照原图修正识别或判定，学生可在错题本复习。")]
};
function displayPhoto(step) {
  document.querySelectorAll("[data-photo]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.photo === step)));
  const [heading, first, second] = photoSteps[step];
  el("photo-result").replaceChildren(node("h4", heading), node("p", first), node("p", second));
}
document.querySelectorAll("[data-photo]").forEach(b => b.onclick = () => displayPhoto(b.dataset.photo));
displayPhoto("read");

function paperItems() {
  return basket.size ? Array.from(basket) : [0, 1];
}
function paperCode(items) {
  return "DEMO-" + items.map(index => index + 1).join("");
}
function letter(i) { return String.fromCharCode(65 + i); }
function renderPaper() {
  const items = paperItems();
  el("paper-origin").textContent = (basket.size ? educationText("已采用题库中的所选题目") : educationText("默认示例卷，可返回题库自行选题")) + educationText(" · {qty} 题", { qty: items.length });
  el("paper-questions").replaceChildren(...items.map(index => node("li", questions[index].text)));
  const card = el("sample-card");
  card.replaceChildren(node("strong", educationText("随堂练习答题卡")), node("small", paperCode(items) + educationText(" · 第 1 页 · 样例生")));
  items.forEach((index, pos) => {
    const row = node("div", undefined, "bubble-row");
    row.append(node("b", String(pos + 1)));
    questions[index].choices.forEach((value, i) => {
      const mark = node("span", letter(i), value === questions[index].answer ? "bubble marked" : "bubble");
      if (value === questions[index].answer) mark.setAttribute("aria-label", letter(i) + educationText(" 已填涂"));
      row.append(mark);
    });
    card.append(row);
  });
  el("read-card").setAttribute("aria-expanded", "false");
  el("card-result").textContent = "";
  buildPrintPages(items);
}
el("read-card").setAttribute("aria-controls", "card-result");
el("read-card").onclick = () => {
  const items = paperItems();
  const open = el("read-card").getAttribute("aria-expanded") === "true";
  el("read-card").setAttribute("aria-expanded", String(!open));
  const recorded = items.map((index,pos) => {
    const q = questions[index];
    return (pos+1) + educationText(" 题 ") + letter(q.choices.indexOf(q.answer));
  });
  el("card-result").textContent = open ? "" : educationText("匹配卷版 {code}，第 1 页。填涂示例：{marks}。教师核对卡面姓名与学生档案后，可确认收录。", { code: paperCode(items), marks: recorded.join(educationText("、")) });
};
function buildPrintPages(items) {
  const book = node("article", undefined, "print-book");
  const card = node("article", undefined, "print-card");
  const code = paperCode(items);
  for (const [page, title] of [[book, educationText("题目册")], [card, educationText("答题卡")]]) {
    page.append(node("p", educationText("惟安科技 · 纸笔测评演示")), node("h1", educationText("数学随堂练习 · ") + title),
      node("p", educationText("示例卷号 ") + code + educationText("　姓名 ______________　班级 ______________")));
  }
  book.append(node("p", educationText("请在配套答题卡上填涂所选字母。")));
  card.append(node("p", educationText("请按题号填涂。此卡供官网打印体验使用。")));
  items.forEach((index, pos) => {
    const q = questions[index];
    const question = node("div", undefined, "printed-question");
    question.append(node("strong", (pos + 1) + ". " + q.text),
      node("p", q.choices.map((v,i) => letter(i) + ". " + v).join(educationText("　　 "))));
    book.append(question);
    card.append(node("p", (pos + 1) + educationText(".　　 ◯ A　　　 ◯ B　　　 ◯ C"), "printed-answer"));
  });
  el("print-pages").replaceChildren(book, card);
}
el("print-paper").onclick = () => window.print();
renderPaper();
