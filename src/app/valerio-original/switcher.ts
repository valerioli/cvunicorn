// Shared by the three Valerio pages. All selectors stay within the portfolio.
export const languageStyle = `
.top .topin{gap:clamp(12px,2.4vw,32px);min-height:64px;padding-block:12px}
.topin .logo{margin-right:auto;flex-shrink:0}
.topin .back{white-space:nowrap}
.vl-lang{display:inline-flex;flex:none;align-items:stretch;gap:0;padding:2px;border:1.5px solid var(--ink);border-radius:7px;background:var(--paper);font:700 12px/1 var(--mono)}
.vl-lang a{position:relative;display:grid;place-items:center;min-width:41px;min-height:30px;color:var(--ink);text-decoration:none;border:0;border-radius:4px;letter-spacing:.02em;transition:background-color .14s,color .14s}
.vl-lang a[lang=zh-CN]{font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif}
.vl-lang a:not([aria-current]):hover{background:var(--lime)}
.vl-lang a[aria-current]{background:var(--ink);color:var(--lime)}
.vl-lang a:focus-visible{outline:2px solid var(--ink);outline-offset:4px;z-index:1}
html{scroll-padding-top:78px}
html:lang(zh){--mono:'JetBrains Mono',ui-monospace,Menlo,"PingFang SC","Microsoft YaHei",monospace;--vl-sans:"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif}
html:lang(zh) body{font-family:var(--mono),var(--vl-sans)}
html:lang(zh) .bio p,html:lang(zh) .ds,html:lang(zh) .lede,html:lang(zh) .about p,html:lang(zh) .feat p,html:lang(zh) .kind,html:lang(zh) .sum,html:lang(zh) .quote,html:lang(zh) .pts{line-height:1.85;letter-spacing:.015em;font-family:var(--vl-sans)}
html:lang(zh) .bio p{max-width:42em;text-wrap:pretty}
html:lang(zh) .role{letter-spacing:.08em;text-transform:none;text-wrap:balance}
html:lang(zh) .bio .mk{font-weight:600;box-decoration-break:clone;-webkit-box-decoration-break:clone}
html:lang(zh) .topin .nav{font:600 14px/1.5 var(--vl-sans);letter-spacing:.05em}
html:lang(zh) :is(.sectitle,.vibe-h,.head h1,.hero h1:not(.name),.row .ti,.write .wt,.about .big){font-family:"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif;letter-spacing:.01em}
html:lang(zh) :is(.sectitle,.head h1,.hero h1:not(.name)){line-height:1.12}
html:lang(zh) .vibe-h{line-height:1.04}
html:lang(zh) :is(.row .ti,.write .wt,.about .big){line-height:1.5;text-wrap:balance}
html:lang(zh) .row .ti{font-size:clamp(17px,2vw,21px)}
html:lang(zh) .bio .mk,html:lang(zh) .ds b{margin-inline:.1em}
@media(min-width:551px){html:lang(zh) .bio .mk{white-space:nowrap}}
html:lang(zh) .about .big{font-weight:500}
html:lang(zh) .step .z,html:lang(zh) .ph>.zh,html:lang(zh) h1>.zh{display:none}
html:lang(zh) :is(.step .t,.runbtn,.fac,.lab,.chip){letter-spacing:.02em}
html:lang(zh) :is(.chip,.step .t,.cell .kind,.cell .st){font-size:13px}
html:lang(zh) .marq .run{min-width:max-content}
@media(max-width:910px){
 .top .topin{flex-wrap:wrap;gap:9px 14px;padding:10px 22px;min-height:60px}
 .topin .nav{width:100%;order:3;flex-wrap:nowrap;justify-content:space-between;gap:6px}
 .topin .nav a{white-space:nowrap}
 html{scroll-padding-top:108px}
}
@media(max-width:550px){
 .top .topin{padding:10px 16px;gap:7px}
 .topin .nav{font-size:clamp(9px,2.62vw,11px);letter-spacing:0;gap:3px}
 html:lang(zh) .topin .nav{font-size:13px}
 .topin .back{font-size:clamp(9px,2.6vw,12px);letter-spacing:0}
 .topin .logo{font-size:13px;letter-spacing:.5px}
 .vl-lang a{min-width:39px;min-height:33px}
 .wrap{padding-inline:18px}
 .hero:has(.namerow){padding:42px 0 28px}
 .namerow{gap:8px;justify-content:space-between}
 .namerow h1.name{font-size:clamp(34px,10.8vw,58px)}
 .namerow>div{align-items:center;gap:10px!important}
 .namerow .avatar{width:clamp(64px,18vw,85px);height:clamp(64px,18vw,85px)}
 .namerow .socials{gap:5px}
 .namerow .soc{width:clamp(29px,8vw,36px);height:clamp(29px,8vw,36px)}
 .bio{padding-left:15px}
 .cell .code{overflow-wrap:anywhere}
 .ftmail{font-size:clamp(16px,5.4vw,28px);overflow-wrap:anywhere}
}
@media(max-width:360px){
 .top .topin{padding-inline:12px}
 .topin .logo{font-size:12px}
 .topin .nav{font-size:9px}
 .vl-lang a{min-width:36px}
}
@media(prefers-reduced-motion:reduce){.vl-lang a{transition:none}}
`;

// Keep the reading position relative to a paragraph or card even when the
// translation occupies a different number of lines. Links work without JS.
export const positionScript = `
(() => {
  const nav = document.querySelector('.vl-lang');
  if (!nav) return;
  const key = 'vl-reading:' + location.pathname;
  const marks = () => Array.from(document.querySelectorAll('.bio p, .work, .blk, .gphoto, .cell, .write, .feat, .grouphead, .row, .panel, .about, footer'));
  function edge(el) {
    const transform = getComputedStyle(el).transform;
    return el.getBoundingClientRect().top - (transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42);
  }
  const top = () => document.querySelector('.top').getBoundingClientRect().bottom;
  try {
    const mark = JSON.parse(sessionStorage.getItem(key) || 'null');
    sessionStorage.removeItem(key);
    if (mark && Date.now()-mark.time < 30000 && mark.url === location.search) {
      const target = marks()[mark.index];
      if (target) {
        const restore = () => window.scrollBy({top:edge(target)-top()-mark.offset,behavior:'instant'});
        restore();
        window.addEventListener('pageshow', () => requestAnimationFrame(restore), {once:true});
      }
    }
  } catch {}
  nav.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (link.hasAttribute('aria-current')) { e.preventDefault(); return; }
    const url = new URL(location.href);
    url.searchParams.set('lang', link.hreflang);
    link.href = url.href;
    if (scrollY < 40) return;
    const y = top();
    const blocks = marks();
    let index = -1, offset = Infinity;
    blocks.forEach((el,i) => {
      const dy = edge(el)-y;
      if (dy < innerHeight-y && dy+el.offsetHeight > 0 && Math.abs(dy) < Math.abs(offset)) {
        index = i;
        offset = dy;
      }
    });
    if (index < 0) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({index,offset,time:Date.now(),url:url.search}));
    } catch {}
  });
})();
`;
