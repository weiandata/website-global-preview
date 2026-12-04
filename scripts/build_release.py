#!/usr/bin/env python3
"""Build a minimal, auditable static-site release directory with SSG articles."""

from __future__ import annotations

import argparse
import html as html_lib
import json
import re
import shutil
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ROOT_FILES = (
    "_headers",
    "_redirects",
    "404.html",
    "article.html",
    "education.html",
    "index.html",
    "learn.html",
    "llms.txt",
    "llms-full.txt",
    "methods.html",
    "ogive.html",
    "ogive-privacy.html",
    "ogive-support.html",
    "robots.txt",
    "sitemap.xml",
    "skills.html",
    "support.js",
    "tools.html",
)
ASSET_SUFFIXES = {
    ".avif",
    ".css",
    ".gif",
    ".ico",
    ".jpeg",
    ".jpg",
    ".js",
    ".png",
    ".svg",
    ".webp",
    ".woff2",
}
ARTICLE_ORDER = [f"M{n:02}" for n in range(1, 51)] + [f"A{n:02}" for n in range(1, 31)]

LANG_CONFIG = {
    "en": {
        "html_lang": "en",
        "og_locale": "en_US",
        "md_dir": "articles-en",
        "out_subdir": "read",
        "asset_prefix": "../",
        "page_prefix": "../",
        "legal_prefix": "../de/",
        "ogive_href": "../ogive.html",
        "site_tagline": "Measurement &amp; Analytics",
        "hub_name": "WEIAN Learning Hub",
        "breadcrumb_home": "HOME",
        "breadcrumb_hub": "LEARNING HUB",
        "breadcrumb_art": "ARTICLE",
        "nav_labels": ("Services", "Tools", "Methods", "Learning", "Education Platform", "OGive", "AI Skills", "Enquire", "Menu"),
        "prev_label": "← PREVIOUS",
        "next_label": "NEXT →",
        "back_label": "Back to Learning Hub",
        "copyright": (
            '<b>Copyright</b>　This article is an original work of WEIAN DATA TECH (Beijing) Co., Ltd., '
            'authored by Ma Kunxiang. Reproduction or commercial use without written permission is prohibited. '
            'Licensing: <a href="mailto:contact@weiandata.com">contact@weiandata.com</a>'
        ),
        "footer_legal": '<a href="../de/impressum.html" lang="de">Impressum</a><a href="../de/datenschutz.html">Privacy (GDPR)</a>',
        "series_m": "Beginner Manual · {id}",
        "series_a": "In-Depth Column · {id}",
    },
    "zh": {
        "html_lang": "zh-CN",
        "og_locale": "zh_CN",
        "md_dir": "articles",
        "out_subdir": "zh/read",
        "asset_prefix": "../../",
        "page_prefix": "../",
        "legal_prefix": "../../de/",
        "ogive_href": "../ogive.html",
        "site_tagline": "惟安数据科技",
        "hub_name": "惟安学习中心",
        "breadcrumb_home": "首页",
        "breadcrumb_hub": "学习中心",
        "breadcrumb_art": "正文",
        "nav_labels": ("专业服务", "工具案例", "方法百科", "学习中心", "教学教务平台", "OGive", "AI Skills", "项目咨询", "菜单"),
        "prev_label": "← 上一篇",
        "next_label": "下一篇 →",
        "back_label": "返回学习中心",
        "copyright": (
            '<b>版权声明</b>　本文为惟安数据科技（北京）有限公司原创内容，作者马崑翔。未经书面许可禁止转载或用于商业用途。'
            '授权联系：<a href="mailto:contact@weiandata.com">contact@weiandata.com</a>'
        ),
        "footer_legal": '<a href="../../de/impressum.html" lang="de">Impressum</a><a href="../../de/datenschutz.html">隐私与数据保护</a>',
        "series_m": "人人都懂说明书 · {id}",
        "series_a": "进阶专栏 · {id}",
    },
    "de": {
        "html_lang": "de",
        "og_locale": "de_DE",
        "md_dir": "articles-de",
        "out_subdir": "de/read",
        "asset_prefix": "../../",
        "page_prefix": "../",
        "legal_prefix": "../",
        "ogive_href": "../../ogive.html",
        "site_tagline": "Messung &amp; Analytik",
        "hub_name": "WEIAN Wissenszentrum",
        "breadcrumb_home": "STARTSEITE",
        "breadcrumb_hub": "WISSENSZENTRUM",
        "breadcrumb_art": "ARTIKEL",
        "nav_labels": ("Leistungen", "Tools", "Methoden", "Wissenszentrum", "Bildungsplattform", "OGive", "AI Skills", "Anfrage", "Menü"),
        "prev_label": "← VORHERIGER",
        "next_label": "NÄCHSTER →",
        "back_label": "Zurück zum Wissenszentrum",
        "copyright": (
            '<b>Urheberrecht</b>　Originalbeitrag der WEIAN DATA TECH (Beijing) Co., Ltd., Autor: Ma Kunxiang. '
            'Vervielfältigung oder kommerzielle Nutzung ohne schriftliche Genehmigung untersagt. '
            'Lizenzanfragen: <a href="mailto:contact@weiandata.com">contact@weiandata.com</a>'
        ),
        "footer_legal": '<a href="../impressum.html">Impressum</a><a href="../datenschutz.html">Datenschutz</a>',
        "series_m": "Einführungsreihe · {id}",
        "series_a": "Fachartikel · {id}",
    },
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Copy public website files and pre-render trilingual articles into a clean release directory."
    )
    parser.add_argument(
        "--output",
        type=Path,
        help="New directory to create (must not already exist)",
    )
    parser.add_argument(
        "--in-place",
        action="store_true",
        help="Pre-render static article pages directly into read/, zh/read/, de/read/",
    )
    return parser.parse_args()


def public_files() -> list[Path]:
    files = [ROOT / relative for relative in ROOT_FILES]
    files.append(ROOT / "assets/skills/catalog.json")
    files.extend((ROOT / "articles").glob("*.md"))
    files.extend((ROOT / "articles-en").glob("*.md"))
    files.extend((ROOT / "articles-de").glob("*.md"))
    files.extend((ROOT / "zh").glob("*.html"))
    files.extend((ROOT / "de").glob("*.html"))
    # the SIL OFL requires the licence to travel with the self-hosted font files
    files.append(ROOT / "assets/fonts/noto-sans-sc/OFL.txt")
    files.extend(
        path
        for path in (ROOT / "assets").rglob("*")
        if path.is_file() and path.suffix.lower() in ASSET_SUFFIXES
    )
    return sorted(files, key=lambda path: path.relative_to(ROOT).as_posix())


def _extract_title_and_strip(src: str, article_id: str) -> tuple[str, str]:
    src = src.replace("\r\n", "\n")
    title = article_id
    m = re.search(r"^#\s+(.+)$", src, flags=re.M)
    if m:
        title = re.sub(r"^[AM]?\d{1,2}\s*[·:：.、_-]\s*", "", m.group(1)).strip()
        src = src.replace(m.group(0), "", 1)

    lines = src.split("\n")
    i = 0
    while i < len(lines) and not lines[i].strip():
        i += 1
    if article_id.startswith("A") and i < len(lines) and lines[i].startswith(">"):
        j = i
        while j < len(lines) and (lines[j].startswith(">") or not lines[j].strip()):
            j += 1
            if j < len(lines) and not lines[j].strip() and (j + 1 >= len(lines) or not lines[j + 1].startswith(">")):
                break
        del lines[i:j]
        src = "\n".join(lines)
    return title, src.strip()


def _inline_md(text: str, imaths: list[str]) -> str:
    tokens: list[str] = []

    def stash(html_fragment: str) -> str:
        idx = len(tokens)
        tokens.append(html_fragment)
        return f"\u0000T{idx}\u0000"

    text = re.sub(
        r"`([^`]+)`",
        lambda m: stash(f"<code>{html_lib.escape(m.group(1))}</code>"),
        text,
    )
    text = re.sub(
        r"\[([^\]]+)\]\(([^)]+)\)",
        lambda m: stash(
            f'<a href="{html_lib.escape(m.group(2), quote=True)}">{html_lib.escape(m.group(1))}</a>'
        ),
        text,
    )
    escaped = html_lib.escape(text)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", escaped)
    escaped = re.sub(
        r"\u0000I(\d+)\u0000",
        lambda m: f'<span class="imath" data-itex="{html_lib.escape(imaths[int(m.group(1))], quote=True)}"></span>',
        escaped,
    )
    escaped = re.sub(r"\u0000T(\d+)\u0000", lambda m: tokens[int(m.group(1))], escaped)
    return escaped


def _markdown_to_html(src: str) -> tuple[str, str]:
    codes: list[str] = []
    maths: list[str] = []
    imaths: list[str] = []

    def _stash_code(m: re.Match[str]) -> str:
        idx_c = len(codes)
        codes.append(m.group(1))
        return f"\n\u0000C{idx_c}\u0000\n"

    def _stash_math(m: re.Match[str]) -> str:
        idx_m = len(maths)
        maths.append(m.group(1).strip())
        return f"\n\u0000M{idx_m}\u0000\n"

    def _stash_imath(m: re.Match[str]) -> str:
        idx_i = len(imaths)
        imaths.append(m.group(1).strip())
        return f"\u0000I{idx_i}\u0000"

    src = re.sub(r"```[^\n]*\n([\s\S]*?)```", _stash_code, src)
    src = re.sub(r"\$\$([\s\S]*?)\$\$", _stash_math, src)
    src = re.sub(r"\$([^\$\n]+?)\$", _stash_imath, src)

    lines = src.split("\n")
    out: list[str] = []
    first_para = ""
    idx = 0

    def is_table_sep(line: str) -> bool:
        return bool(re.match(r"^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$", line))

    while idx < len(lines):
        line = lines[idx]
        stripped = line.strip()
        if not stripped:
            idx += 1
            continue

        m_code = re.match(r"^\u0000C(\d+)\u0000$", stripped)
        if m_code:
            out.append(f"<pre><code>{html_lib.escape(codes[int(m_code.group(1))])}</code></pre>")
            idx += 1
            continue

        m_math = re.match(r"^\u0000M(\d+)\u0000$", stripped)
        if m_math:
            tex = html_lib.escape(maths[int(m_math.group(1))], quote=True)
            out.append(f'<div class="math" data-tex="{tex}"></div>')
            idx += 1
            continue

        if re.match(r"^-{3,}$|^\*{3,}$", stripped):
            out.append("<hr>")
            idx += 1
            continue

        m_head = re.match(r"^(#{2,4})\s+(.+)$", stripped)
        if m_head:
            lvl = len(m_head.group(1))
            out.append(f"<h{lvl}>{_inline_md(m_head.group(2).strip(), imaths)}</h{lvl}>")
            idx += 1
            continue

        if stripped.startswith(">"):
            q_lines: list[str] = []
            while idx < len(lines) and lines[idx].strip().startswith(">"):
                q_lines.append(re.sub(r"^>\s?", "", lines[idx].strip()))
                idx += 1
            inner = " ".join(q_lines)
            out.append(f"<blockquote><p>{_inline_md(inner, imaths)}</p></blockquote>")
            continue

        if "|" in stripped and idx + 1 < len(lines) and is_table_sep(lines[idx + 1]):
            headers = [c.strip() for c in stripped.strip("|").split("|")]
            idx += 2
            rows: list[list[str]] = []
            while idx < len(lines) and "|" in lines[idx] and lines[idx].strip():
                rows.append([c.strip() for c in lines[idx].strip().strip("|").split("|")])
                idx += 1
            thead = "".join(f"<th>{_inline_md(h, imaths)}</th>" for h in headers)
            tbody = "".join(
                "<tr>" + "".join(f"<td>{_inline_md(c, imaths)}</td>" for c in row) + "</tr>"
                for row in rows
            )
            out.append(f"<table><thead><tr>{thead}</tr></thead><tbody>{tbody}</tbody></table>")
            continue

        if re.match(r"^[-*]\s+", stripped):
            items: list[str] = []
            while idx < len(lines) and re.match(r"^\s*[-*]\s+", lines[idx]):
                item_text = re.sub(r"^\s*[-*]\s+", "", lines[idx]).strip()
                items.append(f"<li>{_inline_md(item_text, imaths)}</li>")
                idx += 1
            out.append(f"<ul>{''.join(items)}</ul>")
            continue

        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while idx < len(lines) and re.match(r"^\s*\d+\.\s+", lines[idx]):
                item_text = re.sub(r"^\s*\d+\.\s+", "", lines[idx]).strip()
                items.append(f"<li>{_inline_md(item_text, imaths)}</li>")
                idx += 1
            out.append(f"<ol>{''.join(items)}</ol>")
            continue

        p_lines: list[str] = []
        while (
            idx < len(lines)
            and lines[idx].strip()
            and not re.match(r"^(#{1,4}\s+|>\s?|[-*]\s+|\d+\.\s+|\u0000[CM]\d+\u0000$|-{3,}$)", lines[idx].strip())
            and not ("|" in lines[idx] and idx + 1 < len(lines) and is_table_sep(lines[idx + 1]))
        ):
            p_lines.append(lines[idx].strip())
            idx += 1
        para_raw = " ".join(p_lines)
        if not first_para:
            clean = re.sub(r"[\*`\[\]\(\)#>]", "", para_raw)
            clean = re.sub(r"\u0000[CMI]\d+\u0000", "", clean)
            first_para = re.sub(r"\s+", " ", clean).strip()[:160]
        out.append(f"<p>{_inline_md(para_raw, imaths)}</p>")

    return "\n".join(out), first_para


def _render_article_page(lang: str, article_id: str, prev_id: str | None, next_id: str | None) -> str:
    cfg = LANG_CONFIG[lang]
    md_path = ROOT / cfg["md_dir"] / f"{article_id}.md"
    title, body_md = _extract_title_and_strip(md_path.read_text(encoding="utf-8"), article_id)
    body_html, desc = _markdown_to_html(body_md)
    if not desc:
        desc = title

    en_url = f"https://global.weiandata.com/read/{article_id}"
    zh_url = f"https://global.weiandata.com/zh/read/{article_id}"
    de_url = f"https://global.weiandata.com/de/read/{article_id}"
    canonical = {"en": en_url, "zh": zh_url, "de": de_url}[lang]

    ap = cfg["asset_prefix"]
    pp = cfg["page_prefix"]
    nav = cfg["nav_labels"]
    series = (cfg["series_m"] if article_id.startswith("M") else cfg["series_a"]).format(id=article_id)

    en_switch = f"{article_id}.html" if lang == "en" else f"../../read/{article_id}.html"
    zh_switch = f"../zh/read/{article_id}.html" if lang == "en" else (f"{article_id}.html" if lang == "zh" else f"../../zh/read/{article_id}.html")
    de_switch = f"../de/read/{article_id}.html" if lang == "en" else (f"../../de/read/{article_id}.html" if lang == "zh" else f"{article_id}.html")

    prev_html = (
        f'<a href="{prev_id}.html" style="display:block;text-decoration:none;color:#111827;border:1px solid #d8e0eb;padding:16px 20px">'
        f'<span style="display:block;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;letter-spacing:2px;color:#586579;margin-bottom:6px">{cfg["prev_label"]}</span>'
        f'<span style="font-size:13.5px;font-weight:700">{prev_id}</span></a>'
        if prev_id
        else "<span></span>"
    )
    next_html = (
        f'<a href="{next_id}.html" style="display:block;text-decoration:none;color:#111827;border:1px solid #d8e0eb;padding:16px 20px;text-align:right">'
        f'<span style="display:block;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;letter-spacing:2px;color:#586579;margin-bottom:6px">{cfg["next_label"]}</span>'
        f'<span style="font-size:13.5px;font-weight:700">{next_id}</span></a>'
        if next_id
        else "<span></span>"
    )

    ld_json = json.dumps(
        {
            "@context": "https://schema.org",
            "@type": "TechArticle",
            "headline": title,
            "description": desc,
            "url": canonical,
            "inLanguage": cfg["html_lang"],
            "author": {"@type": "Person", "name": "Ma Kunxiang"},
            "publisher": {"@type": "Organization", "name": "WEIAN DATA TECH (Beijing) Co., Ltd."},
        },
        ensure_ascii=False,
    )

    return f"""<!DOCTYPE html>
<html lang="{cfg['html_lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="{ap}assets/css/mobile.css">
<link href="{ap}assets/fonts/noto-sans-sc.css" rel="stylesheet">
<link rel="icon" type="image/svg+xml" href="{ap}assets/images/favicon.svg">
<title>{html_lib.escape(title)} — {cfg['hub_name']} | WEIAN DATA</title>
<meta name="description" content="{html_lib.escape(desc, quote=True)}">
<link rel="canonical" href="{canonical}">
<link rel="alternate" hreflang="en" href="{en_url}">
<link rel="alternate" hreflang="zh-CN" href="{zh_url}">
<link rel="alternate" hreflang="de" href="{de_url}">
<link rel="alternate" hreflang="x-default" href="{en_url}">
<link rel="alternate" type="text/plain" href="https://global.weiandata.com/llms.txt" title="LLMs overview">
<link rel="alternate" type="text/plain" href="https://global.weiandata.com/llms-full.txt" title="LLMs full company dossier">
<meta property="og:type" content="article">
<meta property="og:site_name" content="WEIAN DATA">
<meta property="og:locale" content="{cfg['og_locale']}">
<meta property="og:title" content="{html_lib.escape(title, quote=True)}">
<meta property="og:description" content="{html_lib.escape(desc, quote=True)}">
<meta property="og:url" content="{canonical}">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">{ld_json}</script>
<link rel="stylesheet" href="{ap}assets/css/design.css">
<link rel="stylesheet" href="{ap}assets/css/reading.css">
<link rel="stylesheet" href="{ap}assets/vendor/katex/katex.min.css">
<script defer src="{ap}assets/js/site-design.js"></script>
<script defer src="{ap}assets/vendor/katex/katex.min.js"></script>
<style>
.art{{font-size:15.5px;line-height:1.95;color:#1F2937}}
.art h2{{font-size:25px;font-weight:800;margin:46px 0 16px;letter-spacing:-.02em;color:#111827;line-height:1.4}}
.art h3{{font-size:19px;font-weight:700;margin:34px 0 12px;color:#111827;line-height:1.5}}
.art h4{{font-size:16px;font-weight:700;margin:28px 0 10px;color:#111827}}
.art p{{margin:0 0 16px}}
.art ul,.art ol{{margin:0 0 18px;padding-left:24px}}
.art li{{margin-bottom:8px}}
.art blockquote{{margin:0 0 18px;border-left:3px solid #2563EB;background:#F3F5FA;border-radius:0 8px 8px 0;padding:14px 20px;color:#4B5563;font-size:14.5px}}
.art code{{font-family:ui-monospace,'SF Mono',Menlo,Consolas,monospace;background:#F3F5FA;border-radius:4px;padding:2px 7px;font-size:.88em}}
.art pre{{background:#111827;color:#F9FAFB;border-radius:10px;padding:18px 22px;overflow-x:auto;font-size:13px;line-height:1.85;margin:0 0 20px}}
.art pre code{{background:none;padding:0;color:inherit}}
.art .math{{margin:8px 0 22px;padding:18px 16px;background:#F3F5FA;border-radius:10px;text-align:center;overflow-x:auto;font-size:17px}}
.art .math:empty::after,.art .imath:empty::after{{content:attr(data-tex) attr(data-itex);font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#4B5563}}
.art table{{border-collapse:collapse;margin:0 0 20px;width:100%;font-size:14px;line-height:1.8}}
.art th,.art td{{border:1px solid #E5E7EB;padding:8px 14px;text-align:left;vertical-align:top}}
.art th{{background:#F3F5FA;font-weight:700}}
.art hr{{border:none;border-top:1px solid #E5E7EB;margin:36px 0}}
</style>
</head>
<body class="wd-site wd-article-page">
<header class="wd-mast"><div class="wd-frame wd-top"><a class="wd-brand" href="{pp}index.html" aria-label="WEIAN DATA"><img src="{ap}assets/images/favicon.svg" width="35" height="40" alt=""><span>WEIAN DATA<small>{cfg['site_tagline']}</small></span></a><div class="wd-nav" role="navigation"><a href="{pp}index.html#srv">{nav[0]}</a><a href="{pp}tools.html">{nav[1]}</a><a href="{pp}methods.html">{nav[2]}</a><a href="{pp}learn.html" aria-current="page">{nav[3]}</a><a href="{pp}education.html">{nav[4]}</a><a href="{cfg['ogive_href']}">{nav[5]}</a><a href="{pp}skills.html">{nav[6]}</a></div><div class="wd-lang-group" role="group" aria-label="Language switcher"><a data-lang-switch href="{en_switch}" lang="en"{' aria-current="page"' if lang == 'en' else ''}>EN</a><a data-lang-switch href="{zh_switch}" lang="zh-CN"{' aria-current="page"' if lang == 'zh' else ''}>中文</a><a data-lang-switch href="{de_switch}" lang="de"{' aria-current="page"' if lang == 'de' else ''}>DE</a></div><a class="wd-cta" href="{pp}index.html#contact">{nav[7]}</a><details class="wd-menu"><summary>{nav[8]}</summary><div><a href="{pp}index.html#srv">{nav[0]}</a><a href="{pp}tools.html">{nav[1]}</a><a href="{pp}methods.html">{nav[2]}</a><a href="{pp}learn.html">{nav[3]}</a><a href="{pp}education.html">{nav[4]}</a><a href="{cfg['ogive_href']}">{nav[5]}</a><a href="{pp}skills.html">{nav[6]}</a></div></details></div></header>
<main>
  <section style="border-bottom:1px solid #111827;background-image:linear-gradient(#e5e7eb 1px,transparent 1px),linear-gradient(90deg,#e5e7eb 1px,transparent 1px);background-size:80px 80px;background-position:center top">
    <div style="max-width:920px;margin:0 auto;padding:52px 40px 44px">
      <div style="font-family:ui-monospace,'SF Mono',Menlo,Consolas,monospace;font-size:12px;letter-spacing:3px;color:#586579;margin-bottom:22px"><a href="{pp}index.html" style="color:#1d4ed8;text-decoration:none">{cfg['breadcrumb_home']}</a> / <a href="{pp}learn.html" style="color:#1d4ed8;text-decoration:none">{cfg['breadcrumb_hub']}</a> / {cfg['breadcrumb_art']}</div>
      <div style="display:inline-block;font-family:ui-monospace,Menlo,monospace;font-size:11px;font-weight:700;letter-spacing:1.5px;color:#1d4ed8;border:1px solid #bfdbfe;background:#eff6ff;padding:4px 10px;border-radius:6px;margin-bottom:16px">{series}</div>
      <h1 style="margin:0 0 18px;font-size:clamp(26px,3.4vw,42px);line-height:1.3;font-weight:900;letter-spacing:-.01em">{html_lib.escape(title)}</h1>
    </div>
  </section>
  <section>
    <div style="max-width:920px;margin:0 auto;padding:48px 40px 64px">
      <article class="art">{body_html}</article>
      <div class="reading-notice"><p style="margin:0;font-size:12px;line-height:2;color:#475569">{cfg['copyright']}</p></div>
      <div style="margin-top:32px;border-top:1px solid #111827;padding-top:24px;display:grid;grid-template-columns:1fr auto 1fr;gap:20px;align-items:center">
        {prev_html}
        <a href="{pp}learn.html" style="font-family:ui-monospace,Menlo,monospace;font-size:12px;letter-spacing:1px;color:#1d4ed8;text-decoration:none;border-bottom:1px solid #1d4ed8;padding-bottom:2px;white-space:nowrap">{cfg['back_label']}</a>
        {next_html}
      </div>
    </div>
  </section>
</main>
<footer class="wd-footer"><div class="wd-frame"><strong>WEIAN DATA</strong><span>WEIAN DATA TECH (Beijing) Co., Ltd.</span><a href="{cfg['ogive_href']}">OGive</a><a href="{pp}index.html">Home</a>{cfg['footer_legal']}</div></footer>
<script>
document.addEventListener('DOMContentLoaded', function() {{
  if (!window.katex) return;
  document.querySelectorAll('.math[data-tex]').forEach(function(el) {{
    try {{ window.katex.render(el.getAttribute('data-tex'), el, {{ displayMode: true, throwOnError: false }}); }} catch(e) {{}}
  }});
  document.querySelectorAll('.imath[data-itex]').forEach(function(el) {{
    try {{ window.katex.render(el.getAttribute('data-itex'), el, {{ displayMode: false, throwOnError: false }}); }} catch(e) {{}}
  }});
}});
</script>
</body>
</html>
"""


def prerender_articles(output: Path) -> int:
    count = 0
    for lang, cfg in LANG_CONFIG.items():
        out_dir = output / cfg["out_subdir"]
        out_dir.mkdir(parents=True, exist_ok=True)
        for idx, article_id in enumerate(ARTICLE_ORDER):
            prev_id = ARTICLE_ORDER[idx - 1] if idx > 0 else None
            next_id = ARTICLE_ORDER[idx + 1] if idx + 1 < len(ARTICLE_ORDER) else None
            rendered = _render_article_page(lang, article_id, prev_id, next_id)
            (out_dir / f"{article_id}.html").write_text(rendered, encoding="utf-8")
            count += 1
    return count


def rewrite_article_links(output: Path) -> None:
    pattern = re.compile(r'href="(/?(?:zh/|de/)?)article\.html\?id=([AM]\d{2})"')
    for html_file in output.rglob("*.html"):
        if "read" in html_file.parts:
            continue
        text = html_file.read_text(encoding="utf-8")
        updated = pattern.sub(r'href="\1read/\2"', text)
        updated = updated.replace("window.location.href = 'article.html?id=' + id;", "window.location.href = 'read/' + id;")
        if updated != text:
            html_file.write_text(updated, encoding="utf-8")


def main() -> int:
    args = parse_args()
    if args.in_place:
        rendered_count = prerender_articles(ROOT)
        print(f"Pre-rendered {rendered_count} articles in-place under read/, zh/read/, de/read/.")
        return 0
    if not args.output:
        print("Either --output or --in-place is required.", file=sys.stderr)
        return 2
    output = args.output.expanduser().resolve()
    if output.exists():
        print(f"Refusing to replace existing path: {output}", file=sys.stderr)
        return 2
    if output == ROOT or (ROOT in output.parents and output != ROOT / "dist"):
        print("Output must be ./dist or outside the repository root.", file=sys.stderr)
        return 2

    files = public_files()
    if any(path.is_symlink() for path in files):
        print("Release input contains a symbolic link; refusing to continue.", file=sys.stderr)
        return 2

    output.mkdir(parents=True)
    try:
        for source in files:
            relative = source.relative_to(ROOT)
            destination = output / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, destination)
        rendered_count = prerender_articles(output)
        rewrite_article_links(output)
    except Exception:
        shutil.rmtree(output, ignore_errors=True)
        raise

    size = sum(path.stat().st_size for path in output.rglob("*") if path.is_file())
    print(f"Release created: {output}")
    print(f"Files: {len(files) + rendered_count} (including {rendered_count} pre-rendered articles); bytes: {size}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
