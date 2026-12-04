"use strict";
const rawLang = (document.documentElement.lang || "en").toLowerCase();
const uiLang = rawLang.startsWith("zh") ? "zh" : rawLang.startsWith("de") ? "de" : "en";
const locale = uiLang === "zh" ? "zh" : "en";
const tr = (zh, en, de) => uiLang === "zh" ? zh : uiLang === "de" && de ? de : en;
const byId = id => document.getElementById(id);
const form = byId("filter");
const params = new URLSearchParams(location.search);
const nameOf = skill => locale === "zh" && skill.nameZh ? skill.nameZh : skill.name;

let limit = 12;
function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function linkTo(text, href, className) {
  const a = element("a", text, className);
  a.href = href;
  return a;
}
function urlWithSkill(slug) {
  const url = new URL(location.href);
  if (slug) url.searchParams.set("skill",slug);
  else url.searchParams.delete("skill");
  url.hash = "";
  return url.href;
}
function setLanguageLink() {
  document.querySelectorAll(".language-switch, a[data-lang-switch]").forEach(link => {
    if (!link.href) return;
    const url = new URL(link.href, location.href);
    url.search = location.search;
    link.href = url.href;
  });
}
function detailView(skill, category) {
  byId("directory").hidden = true;
  document.querySelectorAll('a[href="#library"]').forEach(link => {
    link.href = urlWithSkill("") + "#library";
  });
  const box = byId("detail");
  box.hidden = false;
  box.append(linkTo(tr("返回技能目录","Back to library","Zurück zur Übersicht"),urlWithSkill(""),"text-link"));
  if (!skill) { box.append(element("h1",tr("未找到这项技能","Skill not found","Skill nicht gefunden"))); return; }
  document.title = nameOf(skill) + " | WEIAN DATA";
  const hero = element("div", null, "skill-profile");
  const intro = element("div", null, "skill-intro");
  intro.append(element("p", category, "skill-category"),element("h1",nameOf(skill)),element("p",skill.longDescription[locale]));
  const facts = element("dl", null, "skill-facts");
  for (const [label,value] of [[tr("作者","Author"),skill.author],[tr("版本","Version"),skill.version],
    [tr("许可证","Licence"),skill.license],[tr("收录时星数","Stars on record"),skill.stars?.toLocaleString(locale)],
    [tr("更新日期","Updated"),skill.updatedAt]]) {
    if (value != null && value !== "") facts.append(element("dt",label),element("dd",value));
  }
  hero.append(intro,facts);
  box.append(hero);
  const actions = element("div",null,"resources-row");
  for (const [label,url] of [[tr("项目源码","Source repository"),skill.githubUrl],[tr("项目官网","Project website"),skill.officialUrl],[tr("下载原项目","Download project"),skill.downloadUrl]]) {
    if (url && /^https?:\/\//i.test(url)) actions.append(linkTo(label,url,"text-link"));
  }
  intro.append(actions);
  if (skill.verified) facts.append(element("dt",tr("目录状态","Listing")),element("dd",tr("已核验","Verified")));
  const grid = element("div",null,"skill-sections");
  box.append(grid);
  function section(label,content) {
    const card = element("section",null,"skill-section");
    card.append(element("h2",label),content);
    grid.append(card);
  }
  function list(label,values,tag="ul") {
    if (!values.length) return;
    const items = element(tag);
    items.append(...values.map(v=>element("li",v))); section(label,items);
  }
  const tags = element("ul",null,"skill-tags");
  tags.append(...[...skill.platforms,...skill.tags].map(tag => element("li",tag)));
  if (tags.childElementCount) section(tr("适用平台与标签","Platforms and tags"),tags);
  list(tr("主要功能","Features"),skill.features[locale]);
  list(tr("使用场景","Use cases"),skill.useCases[locale]);
  if (skill.installation.length) section(tr("安装说明","Installation"),element("pre",skill.installation.join("\n")));
  section(tr("使用方法","Usage"),element("p",skill.usage[locale]));
  list(tr("工作流程","Workflow"),skill.workflow[locale],"ol");
  list(tr("更新记录","Changelog"),skill.changelog.map(c=>c.date+" · "+c.version+" · "+c.notes[locale]));
  if (skill.faq.length) {
    const faqs = element("div");
    for (const f of skill.faq) {
      const item = element("details");item.append(element("summary",f.question[locale]),element("p",f.answer[locale]));faqs.append(item);
    }
    section(tr("常见问题","FAQ"),faqs);
  }
}
async function startLibrary() {
  setLanguageLink();
  const response = await fetch(document.body.dataset.catalog);
  if (!response.ok) throw new Error("Catalogue unavailable");
  const {categories,skills} = await response.json();
  const names = new Map(categories.map(c=>[c.id,c.name[locale]]));
  if (params.has("skill")) {
    const skill = skills.find(s=>s.slug===params.get("skill"));
    detailView(skill,names.get(skill?.category)); return;
  }
  const controls = form.elements;
  for (const [value,label] of names) controls.category.add(new Option(label,value));
  for (const [field,key] of [["platform","platforms"],["license","license"],["tag","tags"]]) {
    const values = [...new Set(skills.flatMap(s=>s[key]))].filter(Boolean).sort();
    for(const v of values) controls[field].add(new Option(v,v));
  }
  for (const key of ["q","category","platform","license","tag","sort"]) controls[key].value=params.get(key)||"";
  controls.featured.checked=params.get("featured")==="true";
  function render() {
    const q=controls.q.value.trim().toLowerCase();
    const found=skills.filter(s=>(!controls.category.value||s.category===controls.category.value)
      &&(!controls.platform.value||s.platforms.includes(controls.platform.value))
      &&(!controls.license.value||s.license===controls.license.value)
      &&(!controls.tag.value||s.tags.includes(controls.tag.value))
      &&(!controls.featured.checked||s.featured)
      &&(!q||[s.name,s.nameZh,s.author,s.description[locale],...s.tags,...s.platforms,...s.useCases[locale]].join(" ").toLowerCase().includes(q)));
    const sort=controls.sort.value;
    if(sort==="stars")found.sort((a,b)=>b.stars-a.stars);
    if(sort==="recent")found.sort((a,b)=>b.addedAt.localeCompare(a.addedAt));
    if(sort==="name")found.sort((a,b)=>nameOf(a).localeCompare(nameOf(b),locale));
    const url=new URL(location.href);
    for(const key of ["q","category","platform","license","tag","sort","featured"]){
      const value=key==="featured"?(controls.featured.checked?"true":""):controls[key].value;
      if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
    }
    history.replaceState(null,"",url);setLanguageLink();
    const items=found.slice(0,limit).map(s=>{
      const a=linkTo("",urlWithSkill(s.slug),"skill-tile");
      a.append(element("small",names.get(s.category)+" · "+s.license), element("b",nameOf(s)),element("p",s.description[locale]));return a;
    });
    byId("results").replaceChildren(...items);
    byId("count").textContent=found.length?tr("已显示 "+items.length+" / "+found.length+" 项技能","Showing "+items.length+" of "+found.length+" skills",items.length+" von "+found.length+" Skills angezeigt"):tr("没有匹配的技能，请调整筛选。","No matching skills. Try different filters.","Keine passenden Skills gefunden.");
    byId("more").hidden=limit>=found.length;
  }
  form.oninput=()=>{limit=12;render();};
  form.onreset=()=>requestAnimationFrame(()=>{limit=12;render();});
  form.onsubmit=e=>e.preventDefault();
  byId("more").onclick=()=>{limit+=12;render();};
  render();
}
startLibrary().catch(()=>{byId("count").textContent=tr("技能目录加载失败，请刷新重试。","The library could not load. Refresh to try again.");});
