import { years, sources, metrics, esgGroups, value, missingReason, comparison, crossesComparisonBoundary, isTrainingEstimate, seriesSource, correlation } from './data.js';

const $ = selector => document.querySelector(selector);
const svg = (path) => ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
const icons = {
  auto:'<path d="m4 10 2-5h12l2 5M3 10h18v7H3zM6 17v2m12-2v2m-12-5h2m8 0h2"/>',
  innovation:'<path d="M3 19h18M6 15l4-5 4 2 5-7m-4 0h4v4"/>',
  esg:'<path d="M20 4C9 3 4 8 5 15c4 5 14 4 15-11ZM4 20l10-10"/>',
  sources:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  filter:'<path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/>',
  info:'<circle cx="12" cy="12" r="8"/><path d="M12 11v5m0-8h.01"/>'
};
document.querySelectorAll('[data-icon]').forEach(element=>{element.innerHTML=svg(icons[element.dataset.icon]);});

const pageNames = {auto:'新能源汽车',innovation:'创新与盈利',esg:'ESG 表现',sources:'资料来源与口径'};
const autoKeys = ['sales','bev','phev','commercial'];
const innovationKeys = ['rd','rdRate','capRate','grossMargin','margin','revenue','profit'];
const structure = [
  {key:'bev',label:'纯电动乘用车',color:'blue'},
  {key:'phev',label:'插混乘用车',color:'green'},
  {key:'commercial',label:'新能源商用车',color:'teal'}
];
const state = {page:'auto',year:2025,base:2024,autoKey:'sales',autoMode:'level',esgKey:'operational',esgMode:'level',rdKey:'rd',profitKey:'margin',lag:0};
const format = (number,digits=2) => new Intl.NumberFormat('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(number);
const pretty = (key,number) => format(metrics[key].type==='money' ? number/100000 : number, metrics[key].digits);
const withUnit = (key,number) => pretty(key,number) + (metrics[key].unit==='%' ? '%' : ' ' + metrics[key].unit);
const signed = (number,unit) => (number>0?'+':number<0?'−':'') + format(Math.abs(number)) + unit;
const missing = (reason='') => `<span class="missing"` + (reason ? ` title="${reason}"` : '') + '>待补资料</span>';
const link = (label,href) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const reportingYears = () => years.filter(year=>year<=state.year);
const yearLabel = year => year===2026 ? '2026 年（待补）' : `${year} 年`;
const opts = (keys,current,names=key=>metrics[key].label) => keys.map(key=>`<option value="${key}" ${key===current?'selected':''}>${names(key)}</option>`).join('');
const labelSelect = (label,id,options) => `<label for="${id}">${label}<select id="${id}">${options}</select></label>`;
const modeSwitch = (mode,name) => `<div class="segments" role="group" aria-label="图表显示方式"><button type="button" data-mode="${name}" data-choice="level" aria-pressed="${mode==='level'}">数值</button><button type="button" data-mode="${name}" data-choice="yoy" aria-pressed="${mode==='yoy'}">同比</button></div>`;

function deltaTag(change) {
  if (change.result==null) return `<span class="muted">${change.label}</span>`;
  const direction=change.result>0?'positive':change.result<0?'negative':'neutral';
  return `<span class="delta ${direction}">${signed(change.result,change.unit)}</span>`;
}

function cards(keys) {
  return `<div class="kpis">${keys.map(key=>{
    const amount=value(key,state.year);
    const change=comparison(key,state.year,state.base);
    const unit=metrics[key].unit;
    return `<article class="kpi"><div class="kpi-label">${metrics[key].label}${isTrainingEstimate(key,state.year) ? "（估算）" : ""}</div>
      <div class="kpi-main">${amount==null ? missing(missingReason(key,state.year)) : `<strong>${pretty(key,amount)}${unit==='%'?'%':''}</strong>${unit==='%'?'':`<span>${unit}</span>`}`}</div>
      <div class="kpi-compare">${amount==null ? `<span class="muted">${missingReason(key,state.year)}</span>` : deltaTag(change)}${change.result!=null ? `<span class="muted">较 ${state.base} 年</span>` : ''}</div>
    </article>`;
  }).join('')}</div>`;
}

function sectionTitle(title,info) {
  return `<div class="section-title"><h2>${title}</h2><p>${info}</p></div>`;
}

function sourceByKey(key) {
  const source=seriesSource(key,state.year) ?? reportingYears().slice().reverse().map(year=>seriesSource(key,year)).find(Boolean);
  return source ? link(...source) : '<a href="#sources">资料来源与口径</a>';
}

function axisSpec(key,mode) {
  const type=metrics[key].type;
  if(mode==='yoy') return metrics[key].type==='percent' ? {divisor:1,unit:'百分点'} : {divisor:1,unit:'%'};
  if(type==='money') return {divisor:100000,unit:'人民币亿元'};
  if(type==='count') return {divisor:key==='commercial'?1000:10000,unit:key==='commercial'?'千辆':'万辆'};
  if(type==='emissions') return {divisor:10000,unit:'万吨 CO₂e'};
  if(type==='people') return {divisor:10000,unit:'万人'};
  return {divisor:1,unit:metrics[key].unit};
}

function scaleTicks(low,high) {
  if (low===high) {
    const extra=Math.abs(low)*.13 || 1;
    low-=extra; high+=extra;
  }
  const expected=(high-low)/4;
  const magnitude=10**Math.floor(Math.log10(expected));
  const step=[1,2,2.5,5,10].map(factor=>factor*magnitude).find(size=>size>=expected);
  const first=Math.floor(low/step+1e-10), last=Math.ceil(high/step-1e-10);
  return Array.from({length:last-first+1},(_,index)=>Number(((first+index)*step).toPrecision(10)));
}

function tickLabel(number) {
  return new Intl.NumberFormat('zh-CN',{maximumFractionDigits:4, useGrouping:true}).format(number);
}

function chartMarker(x,y,label,readout,body) {
  return `<g class="plot-mark" tabindex="0" role="button" aria-label="${label}" data-readout="${readout}">
      <title>${label}</title><circle cx="${x}" cy="${y}" r="13" class="plot-focus"/>${body}</g>`;
}

function linearChart(key,mode) {
  const axis=axisSpec(key,mode);
  const labelTotals=key==='operational';
  const byYear=reportingYears().map(year=>{
    const change = mode==='yoy' ? comparison(key,year,years.includes(year-1)?year-1:null) : null;
    const original = change ? change.result : value(key,year);
    const estimate=isTrainingEstimate(key,year)?'（估算）':'';
    const readout=original==null?'':(change?signed(original,change.unit):withUnit(key,original))+estimate;
    const gap=change?.label==='统计口径不同'?'口径不同':labelTotals&&year===2026?'待补':'—';
    return {year,number:original==null?null:original/axis.divisor,readout,gap};
  });
  const valid=byYear.filter(point=>point.number!=null);
  if (!valid.length) {
    const emptyCopy=mode==='yoy' && key==='scope3' && state.year>=2025 ? '范畴三在 2025 年扩大盘查类别，暂停同比计算。' : mode==='yoy' && state.year===2021 ? '2021 年是本站收录的首个年度。' : '目前没有足够的已核对数值绘图。';
    return `<div class="chart-empty"><span data-symbol>${svg(icons.info)}</span><strong>${mode==='yoy'?'暂无可比同比':'待补资料'}</strong><p>${emptyCopy}</p></div>`;
  }
  const compact=window.innerWidth<=620;
  const width=compact?372:620, height=244, left=compact?49:58, right=width-14, top=labelTotals?28:18, bottom=200;
  const bar=mode==='yoy' || key==='scope3';
  const numbers=valid.map(p=>p.number);
  const ticks=scaleTicks(Math.min(0,...numbers),Math.max(0,...numbers));
  const low=ticks[0], high=ticks.at(-1);
  const x=index=>bar ? left+(right-left)*(index+.5)/byYear.length : byYear.length===1 ? (left+right)/2 : left+(right-left)*(.055+.89*index/(byYear.length-1));
  const y=number=>bottom-(number-low)*(bottom-top)/(high-low);
  const boundaryIndex=labelTotals ? byYear.findIndex(({year},index)=>index>0&&crossesComparisonBoundary(key,year,byYear[index-1].year)) : -1;
  const boundaryX=boundaryIndex>0 ? (x(boundaryIndex-1)+x(boundaryIndex))/2 : null;
  const pieces=[];
  let run=[];
  if(!bar) for(const [index,p] of byYear.entries()){
    const newPeriod=index>0 && crossesComparisonBoundary(key,p.year,byYear[index-1].year);
    if(run.length && (p.number==null || newPeriod)){pieces.push(run);run=[];}
    if(p.number!=null) run.push([x(index),y(p.number)]);
  }
  if(run.length) pieces.push(run);
  const bands=pieces.filter(piece=>piece.length>1).map(piece=>{
    const track=piece.map(coords=>coords.join(',')).join(' ');
    const early=labelTotals&&(boundaryX==null?state.year<2023:piece[0][0]<boundaryX);
    const area=early?'area-early':'area';
    return `<polygon points="${piece[0][0]},${bottom} ${track} ${piece.at(-1)[0]},${bottom}" fill="url(#${area})"/><polyline points="${track}" class="plot-line${early?' plot-period-early':''}"/>`;
  }).join('');
  const selected=byYear.at(-1);
  const selectedNote=selected.number!=null ? `${selected.year} 年 · ${selected.readout}` : `${state.year} 年｜${mode==='yoy'?comparison(key,state.year,state.year-1).label:missingReason(key,state.year)}`;
  const legend=labelTotals&&mode==='level'&&boundaryX!=null
    ? '<div class="chart-legends"><span><i class="fill-green"></i>2021–2022 年口径</span><span><i class="fill-blue"></i>2023 年起口径</span></div>'
    : '';
  return `<div class="chart-meta"><div class="chart-unit">${axis.unit}</div>${legend}</div>
    <svg class="chart" viewBox="0 0 ${width} ${height}" role="group" aria-label="${metrics[key].label}${mode==='yoy'?'同比':'年度趋势'}">
    <defs>
      <linearGradient id="area" x2="0%" y2="100%"><stop class="chart-area-color" stop-opacity=".23"/><stop offset="1" class="chart-area-color" stop-opacity=".025"/></linearGradient>
      <linearGradient id="area-early" x2="0%" y2="100%"><stop class="chart-area-early" stop-opacity=".25"/><stop offset="1" class="chart-area-early" stop-opacity=".025"/></linearGradient>
    </defs>
    ${ticks.map(tick=>`<line class="grid-line" x1="${left}" x2="${right}" y1="${y(tick)}" y2="${y(tick)}"/><text x="${left-10}" y="${y(tick)+4}" text-anchor="end">${tickLabel(tick)}</text>`).join('')}
    ${boundaryX==null?'':`<line class="chart-boundary" x1="${boundaryX}" x2="${boundaryX}" y1="${top}" y2="${bottom}"/>`}
    ${bands}
    ${byYear.map((p,index)=>{
      const px=x(index);
      const yearText=`<text class="${p.year===state.year?'year-current':''}" x="${px}" y="${bottom+24}" text-anchor="middle">${p.year}</text>`;
      if(p.number==null) return yearText+`<text class="chart-gap" x="${px}" y="${bottom+40}" text-anchor="middle">${p.gap}</text>`;
      const py=y(p.number), chosen=p.year===state.year;
      const barWidth=Math.min(59,(right-left)/byYear.length*.57);
      const barClass=p.number<0?' is-negative':chosen?' is-current':'';
      const dotClass=labelTotals&&p.year<2023?' plot-period-early':'';
      const body=bar ? `<rect x="${px-barWidth/2}" y="${Math.min(py,y(0))}" width="${barWidth}" height="${Math.max(1,Math.abs(py-y(0)))}" rx="4" class="chart-bar${barClass}"/>` : `<circle cx="${px}" cy="${py}" r="${chosen?6:4.3}" class="plot-dot${dotClass}"/>`;
      const valueText=labelTotals ? `<text class="point-value" x="${px}" y="${p.number<0?py+16:py-12}" text-anchor="middle" aria-hidden="true">${mode==='yoy'?signed(p.number,'%'):format(p.number)}</text>` : '';
      const readout=`${p.year} 年 · ${p.readout}`;
      return yearText + chartMarker(px,py,readout,readout,body+valueText);
    }).join('')}
    </svg><div class="chart-readout" aria-live="polite">${selectedNote}</div>
    ${boundaryX==null?'':`<p class="chart-boundary-note">${mode==='yoy'?'2023 年与 2022 年统计口径不同，未计算同比。':'虚线标示 2022 与 2023 年之间的统计口径变化。'}</p>`}`;
}

function annualTable(keys,title) {
  const breakdown=state.page==='auto';
  return `<section class="panel table-panel"><div class="panel-head"><div><h3>${title}</h3><p>${breakdown?'销量单位为辆，来源为各年产销快报。':'各指标的单位与计算口径见资料来源页。'}</p></div><a class="text-link" href="#sources">资料来源</a></div>
    <div class="table-scroll" tabindex="0" role="region" aria-label="${title}"><table>
    <thead><tr><th scope="col">年度</th>${keys.map(key=>`<th scope="col">${metrics[key].label} <span>${metrics[key].unit}</span></th>`).join('')}<th scope="col">原始资料</th></tr></thead>
    <tbody>${reportingYears().slice().reverse().map(year=>{
      const source=keys.map(key=>seriesSource(key,year)).find(Boolean);
      return `<tr class="${year===state.year?'selected-row':''}"><th scope="row">${year}</th>${keys.map(key=>{
        const amount=value(key,year);
        return `<td>${amount==null?missing(missingReason(key,year)):pretty(key,amount)+(isTrainingEstimate(key,year)?'（估算）':'')}</td>`;
      }).join('')}<td>${source?(state.page==='innovation' ? link('年度报告',source[1])+' · '+link('财务摘要',sources.financial[1]) : breakdown?link('产销快报',source[1]):link(...source)):'—'}</td></tr>`;
    }).join('')}</tbody></table></div></section>`;
}

function mix(year) {
  const total=value('sales',year);
  if(total==null) return null;
  return structure.map(segment=>({...segment,pct:100*value(segment.key,year)/total}));
}

function mixPanel() {
  const current=mix(state.year), baseline=mix(state.base);
  const strip=(year,items)=>`<div class="mix-row"><strong>${year}</strong>${items?`<div class="mix-bar" role="img" aria-label="${items.map(item=>item.label+' '+format(item.pct)+'%').join('、')}">${items.map(item=>`<span class="fill-${item.color}" style="width:${item.pct}%" title="${item.label} ${format(item.pct)}%">${item.pct>=15?format(item.pct,1)+'%':''}</span>`).join('')}</div>`:missing('2026 全年销量尚无完整资料。')}</div>`;
  return `<section class="panel mix-panel" aria-labelledby="mix-title"><div class="panel-head"><div><h3 id="mix-title">动力与车型结构</h3><p>各车型占新能源汽车总销量的比例</p></div><span class="mini-icon">${svg('<path d="M4 7h16v4H4zM4 15h16v4H4zM11 7v4m5 4v4"/>')}</span></div>
      <div class="mix-content">${strip(state.year,current)}${state.base==null?'':strip(state.base,baseline)}
      <div class="mix-key">${structure.map((item,index)=>{
        const a=current?.[index].pct,b=baseline?.[index].pct;
        return `<div><i class="fill-${item.color}"></i><span>${item.label}</span><strong>${a==null?'—':format(a)+'%'}</strong>${a==null||b==null?'':`<small title="较基准年度变动（百分点）">${signed(a-b,' 点')}</small>`}</div>`;
      }).join('')}</div></div>
      <div class="panel-foot">纯电与插混为乘用车分类。${state.base==null?'':'右栏为较基准年度变动的百分点。'}</div></section>`;
}

function renderAuto() {
  const key=state.autoKey,mode=state.autoMode;
  return sectionTitle('新能源汽车','检视年度销量、增速与动力结构变化。') + cards(autoKeys) +
    `<div class="primary-grid"><section class="panel trend-panel" aria-labelledby="sales-trend"><div class="panel-head"><div><h3 id="sales-trend">销量趋势</h3><p>${mode==='yoy'?'逐年对比上一完整年度':'历年累计销量'}</p></div>${modeSwitch(mode,'autoMode')}</div>
      <div class="plot-select">${labelSelect('销量指标','autoKey',opts(autoKeys,key))}</div>
      <div class="plot-area">${linearChart(key,mode)}</div><div class="panel-foot">${sourceByKey(key)}</div></section>
      ${mixPanel()}</div>` + annualTable(autoKeys,'年度销量明细');
}

function scatterPlot(points) {
  if(!points.length) return `<div class="chart-empty"><span data-symbol>${svg(icons.info)}</span><strong>待补资料</strong><p>目前没有可配对的完整年度。</p></div>`;
  const compact=window.innerWidth<=620, width=compact?372:620, left=46, right=width-28, top=22, bottom=202;
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
  const tx=scaleTicks(Math.min(...xs),Math.max(...xs)), ty=scaleTicks(Math.min(...ys),Math.max(...ys));
  const x=v=>left+(right-left)*(.055+.89*(v-tx[0])/(tx.at(-1)-tx[0]));
  const y=v=>bottom-(bottom-top)*(.065+.87*(v-ty[0])/(ty.at(-1)-ty[0]));
  return `<div class="chart-unit">${metrics[state.profitKey].label}（%）</div><svg class="chart" viewBox="0 0 ${width} 239" role="group" aria-label="研发与盈利能力散点图">
  ${ty.map(t=>`<line class="grid-line" x1="${left}" x2="${right}" y1="${y(t)}" y2="${y(t)}"/><text x="${left-8}" y="${y(t)+4}" text-anchor="end">${tickLabel(t)}</text>`).join('')}
  ${tx.map(t=>`<line class="grid-line vertical" x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${bottom}"/><text x="${x(t)}" y="${bottom+18}" text-anchor="middle">${tickLabel(t)}</text>`).join('')}
  <line class="grid-line" x1="${left}" x2="${right}" y1="${bottom}" y2="${bottom}"/>
  ${points.map(p=>{
    const px=x(p.x),py=y(p.y), readout=`${p.from} 年${metrics[state.rdKey].label} ${withUnit(state.rdKey,p.input)} · ${p.to} 年${metrics[state.profitKey].label} ${withUnit(state.profitKey,p.y)}`;
    return chartMarker(px,py,readout,readout,`<circle cx="${px}" cy="${py}" r="6.5" class="plot-dot ${p.to===state.year?'dot-selected':''}"/><text x="${px}" y="${py-12}" text-anchor="middle" class="point-year">${p.from}</text>`);
  }).join('')}</svg><div class="chart-x-label">${metrics[state.rdKey].label}（${state.rdKey==='rd'?'人民币亿元':'%'}）</div>`;
}

function renderInnovation() {
  const points=reportingYears().filter(year=>year+state.lag<=state.year).map(from=>{
    const input=value(state.rdKey,from),to=from+state.lag,y=value(state.profitKey,to);
    return {from,to,input,x:input==null?null:input/axisSpec(state.rdKey,'level').divisor,y};
  }).filter(p=>p.x!=null&&p.y!=null);
  const r=correlation(points), defaultReadout='将鼠标悬停在数据点上，或用键盘选中数据点，即可查看配对数值。';
  const pairsTable=`<div class="pairs"><h4>年度配对</h4>${points.length?`<div class="table-scroll" tabindex="0" role="region" aria-label="研发与盈利年度配对"><table class="pair-table"><thead><tr><th scope="col">研发年</th><th scope="col">盈利年</th><th scope="col">研发值</th><th scope="col">盈利值</th></tr></thead><tbody>${points.slice().reverse().map(p=>`<tr><th scope="row">${p.from}</th><td>${p.to}</td><td>${withUnit(state.rdKey,p.input)}</td><td>${withUnit(state.profitKey,p.y)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">待补资料</p>'}</div>`;
  return sectionTitle('创新与盈利','比较研发投入与盈利能力，观察同年或次年变动。')+cards(['rd','rdRate','grossMargin','margin'])+
    `<div class="primary-grid"><section class="panel trend-panel"><div class="panel-head"><div><h3>研发与盈利能力联动</h3><p>每个数据点代表一组年度配对</p></div></div>
    <div class="plot-select scatter-controls">
    ${labelSelect('研发指标','rdKey',opts(['rd','rdRate','capRate'],state.rdKey))}
    ${labelSelect('盈利指标','profitKey',opts(['margin','grossMargin'],state.profitKey))}
    ${labelSelect('配对方式','lag',opts([0,1],state.lag,k=>k===0?'同年':'滞后一年'))}
    </div><div class="plot-area">${scatterPlot(points)}${points.length?`<div class="chart-readout" aria-live="polite">${defaultReadout}</div>`:''}</div>
    <div class="panel-foot">${link(...sources.financial)} <span>·</span> <a href="#sources">各年研发资料</a></div></section>
    <section class="panel mix-panel"><div class="panel-head"><div><h3>线性相关与样本</h3><p>皮尔逊相关系数</p></div></div>
    <div class="correlation"><div><strong>${r==null?'—':format(r)}</strong><span>相关系数 r</span></div><div><strong>${points.length}</strong><span>年度配对数</span></div></div>
    <p class="callout">${r==null?'至少需三组有效配对，且两项指标都须有变异。':'年度样本较少。相关系数供探索使用，因果关系仍需其他证据。'}</p>
    ${pairsTable}</section></div>`+annualTable(innovationKeys,'年度财务与研发明细');
}

const interim = {
  sales:['2026 年 10 月产销快报','https://www1.hkexnews.hk/listedco/listconews/sehk/2026/1101/2026110100044_c.pdf'],
  finance:['2026 年第三季度报告','https://static.cninfo.com.cn/finalpage/2026-10-30/1225641442.PDF']
};

function renderEsg() {
  const key=state.esgKey,mode=state.esgMode, group=esgGroups.find(items=>items.keys.includes(key));
  const groups=esgGroups.map(items=>`<optgroup label="${items.title}">${opts(items.keys,key)}</optgroup>`).join('');
  const otherKeys=group.keys.filter(item=>item!==key).slice(0,3);
  const citedReports=key==='operational' ? [2021,2022].filter(year=>year<state.year).map(year=>link(...sources.csr[year])) : [];
  citedReports.push(sourceByKey(key));
  const notes={
    scope3:'2021–2023 年未查到范畴三排放总量。2025 年新增六类盘查项目，2024 年与 2025 年的同比暂停计算。',
    independent:'2021、2022 年年报均列出 6 位董事，其中 3 位为独立董事。2025 年采用可持续发展报告所列的董事会组成。2023、2024 年待核对。',
    environment:'2021–2022 年按深圳市核查指南披露二氧化碳排放。2023 年起采用可持续发展报告口径，范畴二按所在地法披露。图表在 2022 与 2023 年之间断开，并暂停跨口径比较。',
    social:'2021–2022 年人均培训时长由分组数据加权估算。2022 年另披露线上线下培训人均 48.19 课时，报告未说明课时的换算方式。估算小时数与 2024 年起的直接披露值暂停跨口径比较。'
  };
  const warning=notes[key] ?? (group.keys.includes('training')?notes.social:notes.environment);
  return sectionTitle('ESG 表现','按环境、社会和治理切换指标，核对披露值与统计范围。')+cards([key,...otherKeys])+
    `<div class="primary-grid"><section class="panel trend-panel"><div class="panel-head"><div><h3>ESG 年度趋势</h3><p>${metrics[key].label}</p></div>${modeSwitch(mode,'esgMode')}</div>
    <div class="plot-select">${labelSelect('ESG 指标','esgKey',groups)}</div><div class="plot-area">${linearChart(key,mode)}</div>
    <div class="panel-foot">${citedReports.join(' <span>·</span> ')}</div></section>
    <section class="panel mix-panel"><div class="panel-head"><div><h3>${group.title} · 披露与口径</h3><p>${metrics[key].label}</p></div><span class="mini-icon">${svg(icons.esg)}</span></div>
    <div class="esg-notes"><p class="callout">${warning}</p>
    ${group.keys.map(item=>{
      const v=value(item,state.year);
      return `<div class="esg-list"><span>${metrics[item].label}</span>${v==null?missing(missingReason(item,state.year)):`<strong>${withUnit(item,v)}${isTrainingEstimate(item,state.year)?'（估算）':''}</strong>`}</div>`;
    }).join('')}
    </div><div class="panel-foot">${state.year} 年数据 · <a href="#sources">查看缺口与计算方式</a></div></section></div>`+
    annualTable(group.keys,'ESG 年度明细');
}

function renderSources() {
  const coverage=[
    ['新能源汽车销量','2021–2025','全年累计销量结构以集团新能源汽车总销量为分母。2021 年从 2022 年快报的上年同期栏取值。'],
    ['财务与研发','2021–2025','营收、毛利和归母净利润统一采用比亚迪官网的财务摘要。摘要将 2021–2023 年列为重述值。团队电子表格的 2021、2022 年毛利与官网重述数字不同，网站采用官网数据计算毛利率。'],
    ['环境 E','2021–2025 部分指标','2021–2022 年取自各年社会责任报告，2023–2025 年取自 2025 年可持续发展报告。范畴三从 2024 年起有已核实的披露总量。'],
    ['社会 S','2021–2022、2024–2025','2021–2022 年员工人数和分组培训数据取自各年社会责任报告。2024–2025 年人数和人均培训时长取自 2025 年可持续发展报告。'],
    ['治理 G','2021–2022、2025','2021、2022 年按各年年报的董事名单计算，2025 年采用可持续发展报告所列的董事会组成。'],
    ['2026 年度资料','待补资料','部分月份的销量及部分季度的财务资料已发布。年度图表将在完整年度数据披露后补充。']
  ];
  const methods=[
    ['同比与基准比较','数值变动＝（本年值 ÷ 基准值 − 1）× 100%。比率以本年百分比减去基准百分比，单位为百分点。图表同比固定以上一个完整年度为基准。'],
    ['动力与车型结构','车型占比＝该类销量 ÷ 新能源汽车总销量。纯电与插混均限于新能源乘用车，商用车单独计入。'],
    ['研发与盈利','研发投入包含费用化与资本化部分。研发强度＝研发投入 ÷ 营业收入，资本化率＝资本化研发投入 ÷ 研发投入。归母净利率＝归母净利 ÷ 营业收入，毛利率＝毛利 ÷ 营业收入。'],
    ['同年与滞后一年','同年配对使用同一会计年度。滞后一年将第 t 年研发对应第 t＋1 年盈利。有效样本至少三组且两组数值有变异时才显示皮尔逊相关系数。'],
    ['排放的统计口径','运营排放＝范畴一＋范畴二。排放强度采用报告披露的每万元营收排放。2021–2022 年按深圳市核查指南披露二氧化碳，2023 年起采用可持续发展报告口径。2025 年范畴三盘查范围扩大，跨口径的年度暂停计算变动。'],
    ['早期人均培训时长','按报告披露的男性和女性员工人数加权计算各组平均培训小时数，两组培训覆盖率均为 100%。2021、2022 年为估算值。2022 年另披露人均 48.19 课时，原报告未说明每课时的时长。'],
    ['独立董事占比','独立董事占比＝独立董事人数 ÷ 董事总人数。董事名单来自各年所列官方报告。']
  ];
  return sectionTitle('资料来源与口径','追溯官方披露、确认年度覆盖并查看公式。')+
    `<div class="sources-grid"><section class="panel source-panel"><div class="panel-head"><div><h3>官方原始资料</h3><p>核对日期 · 2026 年 11 月 30 日</p></div></div>
    <div class="source-list"><div><strong>财务与可持续发展</strong>${link(...sources.financial)}${link(...sources.esg)}${link(...interim.finance)}${link(...interim.sales)}</div>
    <div><strong>2021–2022 年 ESG 原始披露</strong>${[2021,2022].map(year=>link(...sources.csr[year])+link(...sources.governance[year])).join('')}</div>
    <div><strong>各年度公告</strong><table><thead><tr><th scope="col">年度</th><th scope="col">销量</th><th scope="col">研发</th></tr></thead><tbody>
    ${years.slice(0,-1).map(year=>`<tr><th scope="row">${year}</th><td>${link(year===2021?'2022 快报对照栏':'产销快报',sources.sales[year])}</td><td>${link(year===2021?'2022 年报对照栏':'年度报告',sources.research[year])}</td></tr>`).join('')}
    </tbody></table></div></div></section>
    <section class="panel source-panel"><div class="panel-head"><div><h3>计算口径</h3><p>适用于图表与比较卡片</p></div></div><div class="methods">${methods.map(([title,body])=>`<div><h4>${title}</h4><p>${body}</p></div>`).join('')}</div></section></div>
    <section class="panel table-panel"><div class="panel-head"><div><h3>资料覆盖</h3><p>已核对年度与待补字段</p></div></div>
    <div class="table-scroll coverage" tabindex="0" role="region" aria-label="资料覆盖"><table><thead><tr><th scope="col">主题</th><th scope="col">收录年度</th><th scope="col">说明</th></tr></thead><tbody>
    ${coverage.map(([title,range,note])=>`<tr><th scope="row">${title}</th><td>${range==='待补资料'?missing():range}</td><td>${note}</td></tr>`).join('')}
    </tbody></table></div></section>`;
}

const renderers = {auto:renderAuto,innovation:renderInnovation,esg:renderEsg,sources:renderSources};

function updateYearControls() {
  $('#year').innerHTML=opts(years,state.year,yearLabel);
  const prior=years.filter(year=>year<state.year).reverse();
  $('#base').innerHTML=prior.length?opts(prior,state.base,key=>`${key} 年${key===state.year-1?'（上年）':''}`):'<option value="">无可用年度</option>';
  $('#base').disabled=!prior.length;
}

function render() {
  document.querySelectorAll('nav [data-page]').forEach(link=>{
    if(link.dataset.page===state.page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  $('#breadcrumb').textContent=pageNames[state.page];
  $('#controls').hidden=state.page==='sources';
  const pending=$('#pending');
  pending.hidden=state.page==='sources'||state.year!==2026;
  if(!pending.hidden){
    let detail='';
    if(state.page==='auto') detail=`<p>2026 年 1–10 月新能源汽车累计销量 <strong>3,621,744 辆</strong>，较上年同期 <strong>−2.16%</strong>。${link(...interim.sales)}</p>`;
    if(state.page==='innovation') detail=`<p>2026 年前三季度营收 <strong>5,663.04 亿元</strong>（同比 +0.01%），归母净利 <strong>223.45 亿元</strong>（同比 −4.24%）。${link(...interim.finance)}</p>`;
    pending.innerHTML=`<div class="pending-banner"><span>${svg(icons.info)}</span><div><strong>2026 全年待补资料</strong><p>${detail?'图表与年度样本使用完整年度。以下期中数据按各自披露期间列示。':'ESG 年度指标等待完整报告。'}</p>${detail}</div></div>`;
  }
  $('#view').innerHTML=renderers[state.page]();
}

function readPage(focus=false) {
  const candidate=location.hash.slice(1);
  if(candidate==='main') return;
  state.page=Object.hasOwn(pageNames,candidate)?candidate:'auto';
  render();
  if (focus) {
    window.scrollTo({top:0});
    $('#main').focus({preventScroll:true});
  }
}

function announce(message) {
  $('#announcement').textContent=message;
}

$('#year').addEventListener('change',event=>{
  state.year=Number(event.target.value);
  state.base=years.includes(state.year-1)?state.year-1:null;
  updateYearControls();
  render();
  announce(`已显示 ${state.year} 年分析。`);
});

$('#base').addEventListener('change',event=>{
  state.base=Number(event.target.value);
  render();
  announce(`比较基准已改为 ${state.base} 年。`);
});

const view=$('#view');
view.addEventListener('change',event=>{
  const id=event.target.id;
  if(!['autoKey','esgKey','rdKey','profitKey','lag'].includes(id)) return;
  state[id]=id==='lag'?Number(event.target.value):event.target.value;
  if (id==='esgKey') state.esgMode='level';
  render();
  $('#'+id).focus({preventScroll:true});
  announce('图表已更新。');
});

function inspectMark(mark) {
  if(!mark) return;
  mark.closest('.plot-area').querySelector('.chart-readout').textContent=mark.dataset.readout;
}

view.addEventListener('click',event=>{
  const button=event.target.closest('button[data-mode]');
  if(button) {
    const {mode,choice}=button.dataset;
    state[mode]=choice;
    render();
    view.querySelector(`[data-mode="${mode}"][data-choice="${choice}"]`).focus({preventScroll:true});
    announce(choice==='yoy'?'已切换为同比。':'已切换为年度数值。');
  }
  inspectMark(event.target.closest('.plot-mark'));
});

view.addEventListener('pointerover',event=>inspectMark(event.target.closest('.plot-mark')));
view.addEventListener('focusin',event=>inspectMark(event.target.closest('.plot-mark')));
view.addEventListener('keydown',event=>{
  const mark=event.target.closest('.plot-mark');
  if(mark&&['Enter',' '].includes(event.key)){
    event.preventDefault();
    inspectMark(mark);
  }
});

const compactMedia=window.matchMedia('(max-width: 620px)');
compactMedia.addEventListener('change',()=>render());
window.addEventListener('hashchange',()=>readPage(true));
updateYearControls();
readPage();
