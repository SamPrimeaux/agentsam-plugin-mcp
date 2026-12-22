import {
  registerAppResource,
  RESOURCE_MIME_TYPE
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/server";
import type { PublicToolSurface } from "../mcp/catalog";

export const BRAND_WORKSPACE_URI = "ui://agentsam-brand/workspace-v1.html";
export const CAMPAIGN_COMPARE_URI = "ui://agentsam-campaign/concept-compare-v1.html";

const STYLE = `
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;padding:14px;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:CanvasText;background:Canvas}
.card{border:1px solid color-mix(in srgb,CanvasText 14%,transparent);border-radius:14px;padding:14px;background:color-mix(in srgb,Canvas 94%,CanvasText 6%)}
.eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:.09em;opacity:.65;margin-bottom:4px}
h2{font-size:18px;line-height:1.2;margin:0 0 10px}
.muted{opacity:.68;font-size:12px}
.row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:7px 0;border-top:1px solid color-mix(in srgb,CanvasText 10%,transparent)}
.row:first-of-type{border-top:0}
.value{font-weight:650;text-align:right}
.pill{font-size:11px;border:1px solid color-mix(in srgb,CanvasText 14%,transparent);border-radius:999px;padding:3px 7px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.concept{border:1px solid color-mix(in srgb,CanvasText 12%,transparent);border-radius:12px;padding:11px}
.score{font-size:21px;font-weight:720;margin:4px 0}
</style>`;

const BRAND_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${STYLE}
<style>
.brand-shell{max-width:1180px;margin:0 auto;display:grid;gap:14px}
.brand-header{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap}
.brand-header h1{font-size:24px;line-height:1.15;margin:3px 0 5px;letter-spacing:-.035em}
.brand-subtitle{font-size:12px;opacity:.68;margin:0}
.brand-eyebrow{font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.6;font-weight:700}
.brand-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.brand-button,.brand-tab,.brand-link{font:inherit;color:inherit;text-decoration:none;cursor:pointer}
.brand-button{border:1px solid color-mix(in srgb,CanvasText 18%,transparent);border-radius:9px;padding:8px 12px;background:color-mix(in srgb,Canvas 92%,CanvasText 8%);font-size:12px;font-weight:650}
.brand-button.primary{background:CanvasText;color:Canvas;border-color:CanvasText}
.brand-create{position:relative}
.brand-create-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:5;min-width:230px;padding:6px;border:1px solid color-mix(in srgb,CanvasText 16%,transparent);border-radius:12px;background:Canvas;box-shadow:0 10px 32px #0002;display:none}
.brand-create[open] .brand-create-menu{display:grid;gap:3px}
.brand-create-menu a{display:block;padding:9px;border-radius:8px;font-size:12px;text-decoration:none;color:CanvasText}
.brand-create-menu a:hover{background:color-mix(in srgb,CanvasText 8%,transparent)}
.brand-tabs{display:flex;gap:3px;overflow-x:auto;border-bottom:1px solid color-mix(in srgb,CanvasText 14%,transparent);padding-bottom:1px;scrollbar-width:thin}
.brand-tab{border:0;background:transparent;white-space:nowrap;padding:10px 13px;border-radius:8px 8px 0 0;font-size:12px;opacity:.68}
.brand-tab[aria-selected="true"]{opacity:1;font-weight:700;background:color-mix(in srgb,CanvasText 8%,transparent);box-shadow:inset 0 -2px CanvasText}
.brand-panel{display:grid;gap:16px}
.brand-panel[hidden]{display:none}
.brand-section{display:grid;gap:9px}
.brand-section-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.brand-section-head h2{font-size:14px;margin:0;letter-spacing:-.015em}
.brand-section-head p{font-size:11px;opacity:.65;margin:2px 0 0}
.brand-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.brand-stat,.brand-card,.brand-empty{border:1px solid color-mix(in srgb,CanvasText 13%,transparent);border-radius:12px;background:color-mix(in srgb,Canvas 96%,CanvasText 4%)}
.brand-stat{padding:12px;min-width:0}
.brand-stat strong{display:block;font-size:22px;line-height:1.1;letter-spacing:-.04em}
.brand-stat span{display:block;font-size:10px;opacity:.65;margin-top:5px}
.brand-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.brand-card{padding:12px;min-width:0;display:grid;gap:7px;align-content:start}
.brand-card h3{font-size:12px;line-height:1.3;margin:0}
.brand-card p{font-size:11px;line-height:1.45;opacity:.68;margin:0}
.brand-card .brand-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:2px}
.brand-pill{display:inline-flex;align-items:center;border:1px solid color-mix(in srgb,CanvasText 16%,transparent);border-radius:999px;padding:3px 7px;font-size:10px;line-height:1.2;white-space:nowrap}
.brand-pill.good{border-color:color-mix(in srgb,#27965b 55%,transparent);color:color-mix(in srgb,#27965b 75%,CanvasText)}
.brand-pill.warn{border-color:color-mix(in srgb,#b98225 55%,transparent);color:color-mix(in srgb,#b98225 78%,CanvasText)}
.brand-pill.muted{opacity:.62}
.brand-preview{height:92px;border-radius:8px;background:color-mix(in srgb,CanvasText 5%,transparent);display:flex;align-items:center;justify-content:center;overflow:hidden}
.brand-preview img{width:100%;height:100%;object-fit:contain}
.brand-preview .brand-file{font-size:11px;font-weight:750;letter-spacing:.06em;opacity:.55;text-transform:uppercase}
.brand-asset-meta{font-size:10px;line-height:1.45;opacity:.65;overflow-wrap:anywhere}
.brand-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.brand-search{width:min(100%,340px);border:1px solid color-mix(in srgb,CanvasText 18%,transparent);border-radius:9px;padding:9px 10px;background:Canvas;color:CanvasText;font:inherit;font-size:12px}
.brand-list{display:grid;gap:7px}
.brand-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:11px;border:1px solid color-mix(in srgb,CanvasText 12%,transparent);border-radius:10px;background:color-mix(in srgb,Canvas 97%,CanvasText 3%)}
.brand-row-main{min-width:0;display:grid;gap:4px}
.brand-row-main strong{font-size:12px;overflow-wrap:anywhere}
.brand-row-main small{font-size:10px;opacity:.62;overflow-wrap:anywhere}
.brand-empty{padding:18px;text-align:left;font-size:12px;line-height:1.5;opacity:.75}
.brand-note{padding:10px 12px;border-left:2px solid color-mix(in srgb,CanvasText 35%,transparent);background:color-mix(in srgb,CanvasText 5%,transparent);border-radius:0 8px 8px 0;font-size:11px;line-height:1.5;opacity:.76}
.brand-pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;padding:12px;border:1px solid color-mix(in srgb,CanvasText 13%,transparent);border-radius:10px;background:color-mix(in srgb,CanvasText 4%,transparent);font-size:10px;line-height:1.5}
.brand-metric{font-weight:700}
@media(max-width:720px){.brand-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.brand-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:440px){body{padding:10px}.brand-grid{grid-template-columns:1fr}.brand-header h1{font-size:21px}.brand-stat{padding:10px}}
</style></head>
<body><main class="brand-shell" aria-live="polite">
<header class="brand-header">
  <div><div class="brand-eyebrow">AgentSam Brand / Review workspace</div><h1 id="brand-title">Brand workspace</h1><p class="brand-subtitle" id="brand-subtitle">Identity evidence, creative assets and production</p></div>
  <div class="brand-actions">
    <span class="brand-pill muted" id="brand-state">Awaiting evidence</span>
    <details class="brand-create" id="brand-create"><summary class="brand-button primary">Create <span aria-hidden="true">⌄</span></summary>
      <div class="brand-create-menu">
        <a href="https://agentsam.inneranimalmedia.com/admin/samsketch" target="_blank" rel="noopener">Logo, icons & typography ↗</a>
        <a href="https://agentsam.inneranimalmedia.com/admin/media" target="_blank" rel="noopener">Images & asset transformations ↗</a>
        <a href="https://agentsam.inneranimalmedia.com/admin/moviemode" target="_blank" rel="noopener">Video & motion production ↗</a>
        <a href="https://agentsam.inneranimalmedia.com/admin/cad" target="_blank" rel="noopener">3D & spatial scenes ↗</a>
        <a href="https://agentsam.inneranimalmedia.com/admin/library" target="_blank" rel="noopener">Guidelines & documents ↗</a>
      </div>
    </details>
  </div>
</header>
<nav class="brand-tabs" role="tablist" aria-label="Brand workspace sections">
  <button class="brand-tab" type="button" role="tab" data-tab="overview" aria-selected="true">Overview</button>
  <button class="brand-tab" type="button" role="tab" data-tab="assets" aria-selected="false">Assets</button>
  <button class="brand-tab" type="button" role="tab" data-tab="sources" aria-selected="false">Sources</button>
  <button class="brand-tab" type="button" role="tab" data-tab="usage" aria-selected="false">Usage</button>
  <button class="brand-tab" type="button" role="tab" data-tab="review" aria-selected="false">Review</button>
</nav>
<section class="brand-panel" data-panel="overview">
  <div class="brand-stats" id="brand-stats"></div>
  <section class="brand-section"><div class="brand-section-head"><div><h2>Visual identity</h2><p>Reviewable collections grouped by their observed asset roles.</p></div><span class="brand-pill muted" id="portfolio-total">No inventory</span></div><div class="brand-grid" id="brand-portfolio"></div></section>
  <section class="brand-section"><div class="brand-section-head"><div><h2>Creative production</h2><p>Existing editors and registered production capabilities, with current limitations visible.</p></div></div><div class="brand-grid" id="brand-production"></div></section>
  <section class="brand-section"><div class="brand-section-head"><h2>Latest findings</h2><span class="brand-pill muted" id="overview-review-count">0 to review</span></div><div class="brand-list" id="brand-overview-findings"></div></section>
</section>
<section class="brand-panel" data-panel="assets" hidden>
  <div class="brand-toolbar"><input class="brand-search" id="brand-asset-search" type="search" placeholder="Search name, role, format or source…" aria-label="Search brand assets"><span class="brand-pill muted" id="brand-asset-count">No inventory</span></div>
  <div class="brand-grid" id="brand-assets-grid"></div>
  <div class="brand-note" id="brand-assets-note">Asset previews and metadata are shown only when supplied by the authorized source. A path-only repository record is not treated as a visual preview.</div>
</section>
<section class="brand-panel" data-panel="sources" hidden>
  <div class="brand-note">Connected providers show authorized source access, not proof that every file in those providers has been inventoried. Repository and archive evidence is listed separately.</div>
  <div class="brand-list" id="brand-sources-list"></div>
</section>
<section class="brand-panel" data-panel="usage" hidden>
  <div class="brand-stats" id="brand-usage-stats"></div>
  <div class="brand-section"><div class="brand-section-head"><h2>Observed usage evidence</h2><span class="brand-pill muted" id="brand-usage-count">0 references</span></div><div class="brand-list" id="brand-usage-list"></div></div>
</section>
<section class="brand-panel" data-panel="review" hidden>
  <div class="brand-note">Findings are evidence-backed review candidates, not automatic design decisions. Canonical identity, licensing and publication require human approval.</div>
  <div class="brand-section"><div class="brand-section-head"><h2>Review queue</h2><span class="brand-pill warn" id="brand-review-count">0 items</span></div><div class="brand-list" id="brand-review-list"></div></div>
  <div class="brand-section"><div class="brand-section-head"><h2>BrandContract</h2><span class="brand-pill muted" id="brand-contract-state">Not defined</span></div><div id="brand-contract-content"></div></div>
  <div class="brand-section"><div class="brand-section-head"><h2>Evidence-backed findings</h2></div><div class="brand-list" id="brand-findings-list"></div></div>
</section>
</main>
<script>
(function(){
  const root=document.querySelector('.brand-shell');
  const state={data:null,assets:[],active:'overview',filter:''};
  const $=id=>document.getElementById(id);
  const arr=value=>Array.isArray(value)?value:[];
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function safeUrl(value){try{const url=new URL(String(value||''));return url.protocol==='https:'?url.href:''}catch{return ''}}
  function bytes(value){const n=Number(value);if(!Number.isFinite(n)||n<0)return '—';if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';return (n/1048576).toFixed(1)+' MB'}
  function pill(value,kind){return '<span class="brand-pill '+esc(kind||'muted')+'">'+esc(value||'Unknown')+'</span>'}
  function setTab(name){state.active=name;document.querySelectorAll('.brand-tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===name)));document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name)}
  function empty(message){return '<div class="brand-empty">'+esc(message)+'</div>'}
  function renderStats(d){const o=d.overview||{};const evidence=o.evidence_status==='evidence_supplied';const values=[
    [evidence?o.asset_count:'—','Assets inventoried'],[o.source_count||0,'Authorized sources'],[o.finding_count||0,'Evidence findings'],[o.review_count||0,'Review items']
  ];$('brand-stats').innerHTML=values.map(v=>'<div class="brand-stat"><strong>'+esc(v[0])+'</strong><span>'+esc(v[1])+'</span></div>').join('')}
  function renderPortfolio(d){const groups=arr(d.portfolio&&d.portfolio.groups);$('portfolio-total').textContent=d.portfolio&&d.portfolio.total!=null?d.portfolio.total+' assets':'No inventory';if(!groups.length){$('brand-portfolio').innerHTML=empty('No asset inventory has been supplied yet. Connect or select authorized sources, then build the workspace from their evidence.');return}
    $('brand-portfolio').innerHTML=groups.map(group=>{const items=arr(group.assets);const first=items[0]||{};const preview=safeUrl(first.preview_url||first.thumbnail_url||first.public_url||first.url);const tile=preview?'<div class="brand-preview"><img src="'+esc(preview)+'" alt="'+esc(first.label||group.label)+'"></div>':'<div class="brand-preview"><span class="brand-file">'+esc(group.id)+'</span></div>';return '<article class="brand-card">'+tile+'<div class="brand-card-foot"><h3>'+esc(group.label)+'</h3>'+pill(group.count+' items',group.count?'good':'muted')+'</div><p>'+esc(group.description)+'</p></article>'}).join('')}
  function renderProduction(d){const items=arr(d.production);$('brand-production').innerHTML=items.length?items.map(item=>'<article class="brand-card"><div class="brand-card-foot"><h3>'+esc(item.label)+'</h3>'+pill(item.status_label,item.status==='available'?'good':'warn')+'</div><p>'+esc(item.description)+'</p><div class="brand-asset-meta">Engine: '+esc(item.engine)+'<br>'+esc(item.limitation||'')+'</div><div class="brand-card-foot"><a class="brand-link" href="'+esc(safeUrl(item.href))+'" target="_blank" rel="noopener">Open editor ↗</a></div></article>').join(''):empty('No production capability catalog was returned.')}
  function assetCard(asset){const preview=safeUrl(asset.preview_url||asset.thumbnail_url||asset.public_url||asset.url);const ext=String(asset.format||'file').toUpperCase();const image=preview?'<img src="'+esc(preview)+'" alt="'+esc(asset.label||asset.path||'Brand asset')+'">':'<span class="brand-file">'+esc(ext)+'</span>';const provenance=asset.provenance||{};const needsReview=provenance.needs_review===true;return '<article class="brand-card"><div class="brand-preview">'+image+'</div><h3>'+esc(asset.label||asset.name||asset.path||'Untitled asset')+'</h3><div class="brand-asset-meta">'+esc(asset.role||'Unassigned role')+' · '+esc(ext)+' · '+esc(bytes(asset.bytes))+'<br>'+esc(asset.path||asset.source||'Source path unavailable')+'</div><div class="brand-card-foot">'+pill(needsReview?'Needs review':'Inventoried',needsReview?'warn':'good')+(asset.licensing&&asset.licensing.status==='unknown'?pill('License unknown','warn'):'')+'</div></article>'}
  function renderAssets(){const filtered=state.assets.filter(a=>[a.label,a.name,a.path,a.role,a.format,a.family,a.source].join(' ').toLowerCase().includes(state.filter));$('brand-assets-grid').innerHTML=filtered.length?filtered.map(assetCard).join(''):empty(state.assets.length?'No assets match this search.':'No assets have been inventoried.');}
  function renderSources(d){const sources=arr(d.sources);$('brand-sources-list').innerHTML=sources.length?sources.map(source=>'<div class="brand-row"><div class="brand-row-main"><strong>'+esc(source.provider||source.kind||'Source')+'</strong><small>'+esc(source.resource||source.id||'Source reference unavailable')+'</small><small>'+esc(arr(source.capabilities).join(' · ')||'No read capabilities declared')+'</small></div><div>'+pill(source.status,source.status==='connected'||source.status==='observed'?'good':'warn')+'</div></div>').join(''):empty('No connected providers or scanned repositories were returned. This is not evidence that the workspace has no brand assets.')}
  function renderUsage(d){const usage=d.usage||{};const values=[[usage.available?usage.color_references||0:'—','Color references'],[usage.available?usage.typography_references||0:'—','Typography references'],[usage.available?usage.component_families||0:'—','Component families'],[usage.available?usage.assets_with_usage||0:'—','Assets with usage links']];$('brand-usage-stats').innerHTML=values.map(v=>'<div class="brand-stat"><strong>'+esc(v[0])+'</strong><span>'+esc(v[1])+'</span></div>').join('');const refs=arr(usage.references);$('brand-usage-count').textContent=refs.length+' observed references';$('brand-usage-list').innerHTML=refs.length?refs.map(ref=>'<div class="brand-row"><div class="brand-row-main"><strong>'+esc(ref.value||ref.kind||'Usage reference')+'</strong><small>'+esc(ref.kind||'evidence')+' · '+esc(ref.occurrences||1)+' occurrences</small><small>'+esc(arr(ref.evidence).map(e=>(e.path||'')+(e.line?':'+e.line:'')).join(' · '))+'</small></div></div>').join(''):empty(usage.reason||'No source-level usage evidence was supplied. Connected providers are not counted as usage until their actual content is inspected.')}
  function renderReview(d){const queue=arr(d.review_queue);$('brand-review-count').textContent=queue.length+' items';$('brand-review-list').innerHTML=queue.length?queue.map(item=>'<div class="brand-row"><div class="brand-row-main"><strong>'+esc(item.title||item.kind||'Review item')+'</strong><small>'+esc(item.detail||'')+'</small></div><div>'+pill(item.status,item.status==='approval_required'?'warn':item.status==='blocked'?'muted':'warn')+'</div></div>').join(''):empty('No review items were returned. This does not imply the brand is approved; check the evidence coverage and contract status.')
    const contract=d.contract||{};const current=contract.current||{};const draft=contract.draft||{};$('brand-contract-state').textContent=current.status|| (draft.contract?'Draft available':'Not defined');const parts=[];if(current.id)parts.push('<div class="brand-row"><div class="brand-row-main"><strong>Current approved record</strong><small>'+esc(current.id)+' · '+esc(current.updated_at||'date unavailable')+'</small></div>'+pill(current.status,'good')+'</div>');if(draft.contract)parts.push('<div class="brand-row"><div class="brand-row-main"><strong>New evidence-based draft</strong><small>'+esc(draft.contract.name||draft.contract.brand_name||draft.contract.id||'Draft BrandContract')+'</small></div>'+pill('Approval required','warn')+'</div><details><summary class="brand-button">Inspect draft contract</summary><pre class="brand-pre">'+esc(JSON.stringify(draft.contract,null,2))+'</pre></details>');if(!parts.length)parts.push(empty('No BrandContract draft can be produced until source evidence is supplied.'));parts.push('<div class="brand-note">Drafting never changes canonical identity. Saving an approved contract requires explicit human approval through the separate write operation.</div>');$('brand-contract-content').innerHTML=parts.join('');const findings=arr(d.findings);$('brand-findings-list').innerHTML=findings.length?findings.map(item=>'<div class="brand-row"><div class="brand-row-main"><strong>'+esc(item.title||item.kind||'Finding')+'</strong><small>'+esc(item.detail||'')+'</small></div>'+pill(item.status||'needs review','warn')+'</div>').join(''):empty('No deterministic findings were returned.')}
  function render(d){state.data=d||{};const o=d.overview||{};const w=d.workspace||{};const c=d.contract&&d.contract.current||{};const title=o.name||w.display_name||'Brand workspace';$('brand-title').textContent=title;$('brand-subtitle').textContent=(w.slug||'')+(w.slug?' · ':'')+'Brand intelligence · creative production · asset management';const supplied=o.evidence_status==='evidence_supplied';$('brand-state').textContent=supplied?'Evidence supplied':'Context only';$('brand-state').className='brand-pill '+(supplied?'good':'warn');renderStats(d);renderPortfolio(d);renderProduction(d);state.assets=arr(d.assets&&d.assets.items);$('brand-asset-count').textContent=(d.assets&&d.assets.total!=null?d.assets.total:state.assets.length)+' assets';$('brand-assets-note').textContent=d.assets&&d.assets.inventory_truncated?'The source scan itself was truncated: '+state.assets.length+' of '+d.assets.total+' assets are represented. Expand or continue the source inventory before treating this portfolio as complete.':d.assets&&d.assets.has_more?'Showing '+state.assets.length+' of '+d.assets.total+' inventoried assets. Request the next page before treating the portfolio as complete.':'Asset previews and metadata are shown only when supplied by the authorized source. Path-only records are not treated as visual previews.';renderAssets();renderSources(d);renderUsage(d);renderReview(d);const findings=arr(d.findings).slice(0,4);$('brand-overview-findings').innerHTML=findings.length?findings.map(item=>'<div class="brand-row"><div class="brand-row-main"><strong>'+esc(item.title||item.kind)+'</strong><small>'+esc(item.detail||'')+'</small></div>'+pill('Review','warn')+'</div>').join(''):empty(supplied?'No findings were returned from this scan.':'Build the workspace with source evidence to populate findings and the portfolio.');$('overview-review-count').textContent=(o.review_count||0)+' to review';}
  document.querySelectorAll('.brand-tab').forEach(button=>button.addEventListener('click',()=>setTab(button.dataset.tab)));
  $('brand-asset-search').addEventListener('input',event=>{state.filter=String(event.target.value||'').toLowerCase();renderAssets()});
  window.addEventListener('message',function(event){if(event.source!==window.parent)return;const message=event.data;if(!message||message.jsonrpc!=='2.0'||message.method!=='ui/notifications/tool-result')return;const envelope=message.params&&message.params.structuredContent;if(!envelope)return;if(envelope.ok===false){$('brand-state').textContent='Unable to load';$('brand-assets-grid').innerHTML=empty(envelope.error&&envelope.error.message||'The workspace could not be loaded.');return;}const data=envelope.data||envelope;if(data.overview)render(data);else{const workspace=data.workspace||{};render({workspace,overview:{name:workspace.display_name||'Brand workspace',evidence_status:'context_only',asset_count:0,source_count:arr(data.connections).length,finding_count:0,review_count:0},assets:{items:[],total:0},sources:arr(data.connections).map(c=>({provider:c.providerKey,status:c.status,capabilities:c.capabilities,id:c.id})),portfolio:{groups:[],total:0},production:[],usage:{available:false,reason:'Build the workspace with brand.workspace.build to inspect source evidence.'},review_queue:[],findings:[],contract:{current:data.latestContract||null}});}}, {passive:true});
})();
</script></body></html>`;
const CAMPAIGN_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${STYLE}</head>
<body><main class="card" aria-live="polite">
<div class="eyebrow">AgentSam Campaign</div><h2>Concept Compare</h2>
<div id="content" class="muted">Waiting for ranked concepts…</div>
</main>
<script>
(function(){
  const content=document.getElementById("content");
  function esc(v){return String(v==null?"—":v).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function pct(v){const n=Number(v);return Number.isFinite(n)?Math.round(n*100)+"%":"—"}
  function render(sc){
    const envelope=sc||{};
    const d=envelope.data||envelope;
    const ranked=Array.isArray(d.ranked)?d.ranked:[];
    if(!ranked.length){content.className="muted";content.textContent="No ranked concepts returned.";return}
    content.className="grid";
    content.innerHTML=ranked.slice(0,4).map(function(row){
      const ev=row.evaluation||{};
      const concept=row.concept||{};
      const dims=ev.dimensions||{};
      return '<section class="concept"><div class="eyebrow">#'+esc(row.rank||"—")+'</div><strong>'+
        esc(concept.name||ev.concept_name||"Concept")+'</strong><div class="score">'+pct(ev.score)+
        '</div><div class="muted">Confidence '+pct(ev.confidence)+'</div>'+
        '<div class="row"><span>Brand</span><span>'+pct(dims.brand_fit&&dims.brand_fit.score)+'</span></div>'+
        '<div class="row"><span>Margin</span><span>'+pct(dims.margin_fit&&dims.margin_fit.score)+'</span></div>'+
        '<div class="row"><span>Evidence</span><span>'+pct(dims.evidence_quality&&dims.evidence_quality.score)+'</span></div></section>';
    }).join("");
  }
  window.addEventListener("message",function(event){
    if(event.source!==window.parent)return;
    const message=event.data;
    if(!message||message.jsonrpc!=="2.0")return;
    if(message.method==="ui/notifications/tool-result"){
      render(message.params&&message.params.structuredContent);
    }
  },{passive:true});
})();
</script></body></html>`;

function registerBrandSnapshot(server: McpServer) {
  registerAppResource(
    server,
    "agentsam-brand-workspace",
    BRAND_WORKSPACE_URI,
    {},
    async () => ({
      contents: [{
        uri: BRAND_WORKSPACE_URI,
        mimeType: RESOURCE_MIME_TYPE,
        text: BRAND_HTML,
        _meta: { ui: { prefersBorder: true } }
      }]
    })
  );
}

function registerCampaignCompare(server: McpServer) {
  registerAppResource(
    server,
    "agentsam-campaign-concept-compare",
    CAMPAIGN_COMPARE_URI,
    {},
    async () => ({
      contents: [{
        uri: CAMPAIGN_COMPARE_URI,
        mimeType: RESOURCE_MIME_TYPE,
        text: CAMPAIGN_HTML,
        _meta: { ui: { prefersBorder: true } }
      }]
    })
  );
}

export function registerUiResources(server: McpServer, surface: PublicToolSurface) {
  if (surface === "all" || surface === "brand") registerBrandSnapshot(server);
  if (surface === "all" || surface === "campaign") registerCampaignCompare(server);
}

export function toolUiMeta(toolId: string) {
  if (["brand.get_context", "brand.workspace.build", "brand.sources.discover", "brand.assets.list", "brand.inspect", "brand.review.queue"].includes(toolId)) {
    return {
      ui: { resourceUri: BRAND_WORKSPACE_URI, visibility: ["model", "app"] },
      "openai/outputTemplate": BRAND_WORKSPACE_URI
    };
  }
  if (toolId === "campaign.concepts.rank") {
    return {
      ui: { resourceUri: CAMPAIGN_COMPARE_URI, visibility: ["model", "app"] },
      "openai/outputTemplate": CAMPAIGN_COMPARE_URI
    };
  }
  return {};
}
