"use strict";

const jobs = {
  office: {
    question: educationText("周二的数学讲评课，谁有空？哪间教室坐得下？"),
    title: educationText("AI 教务老师 · 协调排课"),
    detail: educationText("汇总课程需求与师生可用时段，核对班额、教室座位和教师占用，给教务人员一份可确认的安排。"),
    link: "#roles", action: educationText("体验排课与派题")
  },
  assistant: {
    question: educationText("学生拍来一道错题，先帮我读清他写了什么。"),
    title: educationText("AI 助教老师 · 识题与整理"),
    detail: educationText("从照片中读取题干、图表和学生作答，检索同题并整理给专业老师。复核后的考点和错题可用于学生复练。"),
    link: "#photo", action: educationText("查看题图识别过程")
  },
  expert: {
    question: educationText("我算出第 8 项是 28，为什么答案是 25？"),
    title: educationText("AI 专业老师 · 定制问题解答"),
    detail: educationText("根据这名学生的原始作答分步讲解。首项是 4，从第 1 项到第 8 项只需加 7 个公差，因此结果是 4 + 7 × 3 = 25。"),
    link: "#photo", action: educationText("对照原题看 AI 解答")
  }
};
function selectButton(attribute, value) {
  document.querySelectorAll("[data-" + attribute + "]").forEach(b => {
    b.setAttribute("aria-pressed", String(b.getAttribute("data-" + attribute) === value));
  });
}
function showJob(key) {
  const job = jobs[key];
  selectButton("job", key);
  el("job-question").textContent = job.question;
  el("job-title").textContent = job.title;
  el("job-detail").textContent = job.detail;
  const link = el("job-link");
  link.href = job.link;
  link.textContent = job.action;
  link.onclick = () => { if (job.link === "#photo") displayPhoto(key === "expert" ? "solve" : "read"); };
}
const profiles = {
  student: {
    owner: educationText("高一 · 小禾"), title: educationText("学生成长与成就体系"), view: "weak", action: educationText("看一次个人弱点分析"),
    entries: [
      [educationText("学习记录"), educationText("把拍题、在线练习、纸笔作答与复核结果按学科归档，可回看原题和历次订正。")],
      [educationText("本次进步"), educationText("首次将等差数列第 8 项算为 28，复练时写出 4 + 7 × 3，答对了这道题。")],
      [educationText("已解锁成就 · 解开心结"), educationText("曾答错的在线卷题，在后续重做中首次答对。成就保留在个人档案里。")]
    ]
  },
  teacher: {
    owner: educationText("高中数学 · 林老师"), title: educationText("教师档案与教学辅助体系"), view: "teaching", action: educationText("看一份教学情况分析"),
    entries: [
      [educationText("课前备课"), educationText("从本人所带班级的已核错题中，找出混淆项数与间隔数的学生，挑选两道变式题。")],
      [educationText("课中讲评"), educationText("调出原题和典型作答，对照第 1、2、3 项的递推过程讲解，再派发课堂练习。")],
      [educationText("课后跟进"), educationText("在教师个人教学档案中回看所授班级、派发试卷和复练表现，列出仍需单独辅导的学生。")]
    ]
  }
};
function labeledEntry(title, body) {
  const row = node("div", undefined, "record-entry");
  row.append(node("h4", title), node("p", body));
  return row;
}
function showProfile(key) {
  selectButton("profile", key);
  const profile = profiles[key];
  el("profile-owner").textContent = profile.owner;
  el("profile-title").textContent = profile.title;
  el("profile-entries").replaceChildren(...profile.entries.map(([title,body]) => labeledEntry(title,body)));
  el("profile-link").textContent = profile.action;
  el("profile-link").onclick = () => showAnalysis(profile.view);
}
const reports = {
  weak: {
    title: educationText("个人弱点 · 数列的项数与间隔"),
    entries: [
      [educationText("依据"), educationText("小禾最近 3 道已核数列题中，有 2 道把第 n 项误写为首项加 n 个公差。")],
      [educationText("判断"), educationText("两次都比正确结果多一个公差，优先检查学生是否把项数当作间隔数。")],
      [educationText("复练安排"), educationText("先写出第 1、2、3 项并标明间隔，再换一个首项独立求第 8 项。")]
    ]
  },
  teaching: {
    title: educationText("教学情况 · 数列讲评后的变化"),
    entries: [
      [educationText("依据"), educationText("同一组 12 名学生完成同考点练习，讲评前有 5 人答对，讲评后有 9 人答对。")],
      [educationText("教学反馈"), educationText("本次讲评后，多数学生能区分项数与间隔数。仍有 3 名学生需要核对作答步骤。")],
      [educationText("教师下一步"), educationText("查看这 3 份作答，区分计算失误与公式理解问题，分别准备复练题。")]
    ]
  },
  operations: {
    title: educationText("机构运营 · 下周教室怎么安排"),
    entries: [
      [educationText("依据"), educationText("本周周二晚有 4 项大班开课需求，仅有 3 间满足班额的空教室；周三晚尚有 1 间可用。")],
      [educationText("运营判断"), educationText("周二晚有 1 项需求尚未排入，限制条件是大教室在该时段的可用数量。")],
      [educationText("教务动作"), educationText("核对该班师生周三的共同空档，再决定是否调课，并更新教师与教室安排。")]
    ]
  }
};
function showAnalysis(key) {
  selectButton("analysis", key);
  el("class-view").hidden = key !== "class";
  el("narrative-view").hidden = key === "class";
  if (key === "class") return;
  const report = reports[key];
  el("report-heading").textContent = report.title;
  el("report-story").replaceChildren(...report.entries.map(([title,body]) => labeledEntry(title,body)));
}
for (const [attribute, show] of [["job", showJob], ["profile", showProfile], ["analysis", showAnalysis]]) {
  document.querySelectorAll("[data-" + attribute + "]").forEach(b => {
    b.onclick = () => show(b.getAttribute("data-" + attribute));
  });
}
showJob("office"); showProfile("student"); showAnalysis("class");

const sceneLinks = Array.from(document.querySelectorAll(".scene-links a"));
function showScene(id) {
  for (const link of sceneLinks) {
    const current = link.hash === "#" + id;
    el(link.hash.slice(1)).hidden = !current;
    if (current) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}
function sceneFromHash(hash) {
  if (hash === "#experience") return "roles";
  return sceneLinks.find(link => link.hash === hash)?.hash.slice(1);
}
showScene(sceneFromHash(location.hash) || "resources");
// Reveal the target before native fragment navigation measures its position.
document.addEventListener("click", event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest("a[href^='#']");
  const scene = link && sceneFromHash(link.hash);
  if (scene) showScene(scene);
});
window.addEventListener("hashchange", () => {
  const scene = sceneFromHash(location.hash);
  if (scene) {
    const wasHidden = el(scene).hidden;
    showScene(scene);
    if (wasHidden) document.querySelector(location.hash).scrollIntoView();
  }
});
