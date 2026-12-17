export const years = [2021, 2022, 2023, 2024, 2025, 2026];
export const sources = {
  financial: ['比亚迪投资者关系｜财务摘要', 'https://www.bydglobal.com/cn/investor-relations'],
  esg: ['比亚迪 2025 年可持续发展报告｜关键绩效指标', 'https://www.bydglobal.com/material/__CN/group-official-website/file/en/esg/report/2025-byd-sustainability-report-en.pdf'],
  csr: {
    2021: ['比亚迪 2021 年社会责任报告', 'https://www1.hkexnews.hk/listedco/listconews/sehk/2022/0329/2022032901676.pdf'],
    2022: ['比亚迪 2022 年社会责任报告', 'https://static.cninfo.com.cn/finalpage/2023-03-29/1216246595.PDF']
  },
  governance: {
    2021: ['比亚迪 2021 年年报｜公司治理', 'https://static.cninfo.com.cn/finalpage/2022-03-30/1212730520.PDF'],
    2022: ['比亚迪 2022 年年报｜公司治理', 'https://static.cninfo.com.cn/finalpage/2023-03-29/1216246589.PDF'],
    2025: ['比亚迪 2025 年可持续发展报告｜董事会组成', 'https://www.bydglobal.com/material/__CN/group-official-website/file/en/esg/report/2025-byd-sustainability-report-en.pdf']
  },
  sales: {
    2021: 'https://static.cninfo.com.cn/finalpage/2023-01-03/1215514227.PDF',
    2022: 'https://static.cninfo.com.cn/finalpage/2023-01-03/1215514227.PDF',
    2023: 'https://static.cninfo.com.cn/finalpage/2024-01-02/1218785061.PDF',
    2024: 'https://disc.static.szse.cn/disc/disk03/finalpage/2025-01-02/6207acb3-f29f-48ea-b54a-0cc2950d9b4d.pdf',
    2025: 'https://static.cninfo.com.cn/finalpage/2026-01-05/1224917258.pdf'
  },
  research: {
    2021: 'https://static.cninfo.com.cn/finalpage/2023-03-29/1216246589.PDF',
    2022: 'https://static.cninfo.com.cn/finalpage/2023-03-29/1216246589.PDF',
    2023: 'https://static.cninfo.com.cn/finalpage/2024-03-27/1219412018.PDF',
    2024: 'https://static.cninfo.com.cn/finalpage/2025-03-25/1222881496.PDF',
    2025: 'https://static.cninfo.com.cn/finalpage/2026-03-27/1225046995.PDF'
  }
};

// Annual sales in vehicles. Financial statements are in RMB thousands.
const annual = {
  2021: {sales:603783, bev:320810, phev:272935, commercial:10038, revenue:216142395, gross:26916097, profit:3045188, rd:10626587, capitalized:2635613, scope1:315610.31, scope2:4903502.49, intensity:.24147, employees:288186, independent:50},
  2022: {sales:1863494, bev:911140, phev:946239, commercial:6115, revenue:424060635, gross:65731123, profit:16622448, rd:20223242, capitalized:1568789, scope1:550932, scope2:7511038, intensity:.19011, employees:570060, independent:50},
  2023: {sales:3024417, bev:1574822, phev:1438084, commercial:11511, revenue:602315354, gross:111916409, profit:30040811, rd:39917743, capitalized:342798, scope1:931916, scope2:11409539, intensity:.2049},
  2024: {sales:4272145, bev:1764992, phev:2485378, commercial:21775, revenue:777102455, gross:151055839, profit:40254346, rd:54160964, capitalized:966219, scope1:1539251.46, scope2:8562574.74, intensity:.1300, scope3:3326312.49, employees:968872, training:55.35},
  2025: {sales:4602436, bev:2256714, phev:2288709, commercial:57013, revenue:803964958, gross:142659797, profit:32619022, rd:63441379, capitalized:5463274, scope1:1542304.99, scope2:10721916.24, intensity:.1525, scope3:140014002.65, employees:869622, training:53.68, independent:50}
};

// Each group had 100% training coverage in the CSR reports.
const csrTraining = {
  2021: [{employees:193983, hours:48.54}, {employees:94203, hours:57.09}],
  2022: [{employees:396376, hours:67.57}, {employees:173684, hours:59.80}]
};

const ratio = (a,b) => 100 * a / b;
const metric = (label, unit, type, digits=2) => ({label,unit,type,digits});

export const metrics = {
  sales: metric('新能源汽车总销量','辆','count',0),
  bev: metric('纯电动乘用车','辆','count',0),
  phev: metric('插电式混合动力乘用车','辆','count',0),
  commercial: metric('新能源商用车','辆','count',0),
  rd: metric('研发投入','亿元','money'),
  rdRate: metric('研发投入强度','%','percent'),
  capRate: metric('研发资本化率','%','percent'),
  revenue: metric('营业收入','亿元','money'),
  profit: metric('归母净利润','亿元','money'),
  margin: metric('归母净利率','%','percent'),
  grossMargin: metric('毛利率','%','percent'),
  operational: metric('范畴一＋二排放合计','吨 CO₂e','emissions'),
  scope1: metric('范畴一排放','吨 CO₂e','emissions'),
  scope2: metric('范畴二排放','吨 CO₂e','emissions'),
  intensity: metric('范畴一＋二排放强度','吨 CO₂e／万元营收','intensity',5),
  scope3: metric('范畴三排放','吨 CO₂e','emissions'),
  employees: metric('全球员工人数','人','people',0),
  training: metric('人均培训时长','小时','hours'),
  independent: metric('独立董事占比','%','percent')
};

export const esgGroups = [
  {title:'环境 E', keys:['operational','scope1','scope2','intensity','scope3']},
  {title:'社会 S', keys:['employees','training']},
  {title:'治理 G', keys:['independent']}
];

export function isTrainingEstimate(key,year) {
  return key==='training' && Object.hasOwn(csrTraining,year);
}

export function crossesComparisonBoundary(key,year,base) {
  if (base == null) return false;
  if (key==='scope3') return (year<2025) !== (base<2025);
  const requiresMatchingPeriod=['operational','scope1','scope2','intensity','training'].includes(key);
  return requiresMatchingPeriod && (year<2023) !== (base<2023);
}

export function value(key,year) {
  const row=annual[year];
  if (!row) return null;
  switch (key) {
    case 'rdRate': return ratio(row.rd,row.revenue);
    case 'capRate': return ratio(row.capitalized,row.rd);
    case 'margin': return ratio(row.profit,row.revenue);
    case 'grossMargin': return ratio(row.gross,row.revenue);
    case 'operational': return row.scope1 == null || row.scope2 == null ? null : row.scope1 + row.scope2;
    case 'training': {
      const groups=csrTraining[year];
      return groups ? groups.reduce((sum,group)=>sum+group.employees*group.hours,0)/row.employees : row.training ?? null;
    }
    default: return row[key] ?? null;
  }
}

export function missingReason(key,year) {
  if (year === 2026) return '2026 全年尚无完整资料。';
  if (key === 'scope3' && year <= 2023) return '已核对的官方报告未披露该年度的范畴三排放总量。';
  if (key === 'independent') return '本站尚未核对该年度年末董事会人数。';
  return '本站采用的可持续发展报告并未列示此年度数值。';
}

export function comparison(key,year,base) {
  const now=value(key,year), before=value(key,base);
  if (base == null) return {result:null,label:'无基准年度'};
  if (now == null || before == null) return {result:null,label:'待补资料'};
  if (crossesComparisonBoundary(key,year,base)) return {result:null,label:'统计口径不同'};
  if (metrics[key].type === 'percent') return {result:now-before,unit:' 个百分点'};
  if (before === 0) return {result:null,label:'基准值为零'};
  return {result:100*(now-before)/before,unit:'%'};
}

export function seriesSource(key,year) {
  if (value(key,year) == null) return null;
  if (['sales','bev','phev','commercial'].includes(key)) return [year===2021?'2022 产销快报（上年同期栏）':year+' 产销快报',sources.sales[year]];
  if (['rd','rdRate','capRate'].includes(key)) return [year===2021?'2022 年报（上年对照栏）':year+' 年报',sources.research[year]];
  if (key==='independent') return sources.governance[year];
  if (esgGroups.some(group=>group.keys.includes(key))) return sources.csr[year] ?? sources.esg;
  return sources.financial;
}

export function correlation(points) {
  if (points.length < 3) return null;
  const mean = axis => points.reduce((sum,p)=>sum+p[axis],0)/points.length;
  const xMean=mean('x'), yMean=mean('y');
  const sums=points.reduce((acc,p)=>{
    const x=p.x-xMean, y=p.y-yMean;
    return [acc[0]+x*y,acc[1]+x*x,acc[2]+y*y];
  },[0,0,0]);
  const denominator=Math.sqrt(sums[1]*sums[2]);
  return denominator ? Math.max(-1,Math.min(1,sums[0]/denominator)) : null;
}
