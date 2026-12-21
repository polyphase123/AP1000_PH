/* Live P&ID. Builds one SVG used by the P&ID sheet and the DCS HMI. */
(function (root) {
'use strict';
const C = { rcsH: '#c2410c', rcsC: '#1d6fb8', stm: '#b7791f', fw: '#0f766e', pxs: '#6d3fc0', el: '#a3213f', cw: '#4b7fa8' };
let uid = 0;
function build(kind) {
  const id = 'pd' + (++uid), o = [];
  const t = (x, y, s, c, a, sz) => `<text x="${x}" y="${y}" class="${c || ''}" text-anchor="${a || 'middle'}"${sz ? ` font-size="${sz}"` : ''}>${s}</text>`;
  const b = (x, y, k, c, a) => `<text x="${x}" y="${y}" class="v ${c || ''}" text-anchor="${a || 'middle'}" data-bu="${k}">--</text>`;
  const pipe = (d, col, flow, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w || 7}" stroke-linejoin="round" class="pipe" data-pipe="${flow}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${(w || 7) * 0.34}" stroke-dasharray="9 13" class="flow" data-flow="${flow}"/>`;
  const sig = (d, trip) => `<path d="${d}" class="${trip ? 'trip' : 'sig'}" fill="none" marker-end="url(#${id}${trip ? 'r' : 's'})"/>`;
  const valve = (x, y, tag, k, eq, vert, left) => `<g class="eq" data-eq="${eq}" tabindex="0" role="button" aria-label="${tag}"><path data-valve="${k}" d="${vert ? `M${x - 9} ${y - 13}h18L${x - 9} ${y + 13}h18z` : `M${x - 13} ${y - 9}v18L${x + 13} ${y - 9}v18z`}" class="valve"/>${t(left ? x - 15 : vert ? x + 16 : x, vert ? y + 4 : y - 16, tag, 'tag', left ? 'end' : vert ? 'start' : 'middle')}</g>`;
  const bub = (x, y, a, n, k, eq, side) => `<g class="eq" data-eq="${eq}" tabindex="0" role="button" aria-label="${a}-${n}"><circle cx="${x}" cy="${y}" r="17" class="ins"/><path d="M${x - 17} ${y}h34" class="thin"/>${t(x, y - 4, a, 'insT')}${t(x, y + 11, n, 'insT')}${side === 'l' ? b(x - 23, y + 4, k, '', 'end') : side === 'b' ? b(x, y + 33, k) : side === 't' ? b(x, y - 23, k) : b(x + 23, y + 4, k, '', 'start')}</g>`;
  const eq = (key, inner, label) => `<g class="eq" data-eq="${key}" tabindex="0" role="button" aria-label="${label || key}">${inner}</g>`;
  const pump = (x, y, i, key) => `<g class="eq" data-eq="${key}" tabindex="0" role="button" aria-label="pump ${i}"><circle cx="${x}" cy="${y}" r="17" class="body" data-pump="${i}"/><path d="M${x - 8} ${y - 11}L${x + 13} ${y}L${x - 8} ${y + 11}z" class="pumpI"/></g>`;

  /* containment */
  o.push(`<path d="M60 940V300A340 150 0 0 1 740 300V940z" class="ctmt" data-ctmt/>`);
  o.push(eq('PCS', `<path d="M300 78h200v46H300z" class="body"/><rect data-lv="pcs" data-y="78" data-h="46" x="300" y="78" width="200" height="46" class="water"/>${t(400, 70, 'PCS water storage', 'tag')}${b(400, 107, 'pcs', 'on')}<path d="M330 126q-150 30-228 110M470 126q150 30 228 110" class="film" data-film/>`, 'Passive containment cooling'));
  o.push(t(118, 885, 'Containment', 'lbl', 'start'), b(118, 868, 'ctp', '', 'start'));
  /* steam lines */
  o.push(pipe('M190 382V225H900', C.stm, 'ws1'), pipe('M610 382V265H840V225', C.stm, 'ws2'));
  o.push(valve(792, 225, 'MSIV-1', 'msiv1', 'SG1'), `<g transform="translate(0,34)">${''}</g>`, valve(792, 265, 'MSIV-2', 'msiv2', 'SG2').replace(`y="249"`, `y="290"`));
  o.push(pipe('M900 225V330H925', C.stm, 'wt'), pipe('M840 265V523H985', C.stm, 'wd', 5), valve(840, 420, 'Bypass', 'dump', 'MSS', 1), valve(900, 278, 'GV', 'gv', 'HP', 1, 1), b(885, 298, 'gv', '', 'end'));
  /* feedwater */
  o.push(pipe('M1100 566V655H1010', C.fw, 'cd'), pipe('M930 655H800V640H690V498H656', C.fw, 'fw2'), pipe('M800 655V905H100V498H144', C.fw, 'fw1'));
  o.push(`<rect x="930" y="630" width="80" height="50" rx="4" class="body"/>`, t(970, 652, 'Feedwater', 'lbl'), t(970, 667, 'heaters', 'lbl'), b(970, 698, 'tfw'));
  o.push(pump(868, 655, 'fwp', 'FWP'), t(868, 690, 'FWS-P1 A/B/C', 'tag'), b(868, 706, 'fw'));
  /* IRWST, PRHR, ADS */
  o.push(eq('IRWST', `<path d="M250 250h190v88H250z" class="body"/><rect data-lv="irw" data-y="250" data-h="88" x="250" y="250" width="190" height="88" class="water"/>${t(396, 268, 'IRWST', 'tag')}${b(396, 285, 'irwt')}${b(396, 301, 'irwl')}`, 'IRWST'));
  o.push(pipe('M280 660V308h-0V275H330V322H250V712H192', C.pxs, 'prhr', 5), eq('PRHR', `<path d="M282 275h46M282 291h46M282 307h46" stroke="${C.pxs}" stroke-width="4"/>${t(243, 298, 'PRHR', 'tag', 'end')}${b(243, 314, 'prhr', '', 'end')}<rect x="268" y="262" width="74" height="60" fill="transparent"/>`, 'PRHR'));
  o.push(pipe('M480 382V322H440', C.pxs, 'ads', 5), valve(480, 350, 'ADS 1-3', 'ads1', 'ADS', 1), pipe('M548 660V592', C.pxs, 'ads4', 5), valve(548, 622, 'ADS 4', 'ads4', 'ADS', 1, 1), `<path d="M540 592l8-14 8 14" class="vent"/>`);
  /* CMT, ACC, DVI */
  o.push(pipe('M365 338V618H384', C.pxs, 'dvi', 5));
  o.push(eq('CMT', `<rect x="306" y="400" width="40" height="72" rx="14" class="body"/><rect data-lv="cmt" data-y="400" data-h="72" x="306" y="400" width="40" height="72" rx="14" class="water"/>${t(326, 394, 'CMT ×2', 'tag')}${b(326, 440, 'cmt')}<path d="M346 456h19" class="pl"/>`, 'Core makeup tanks'));
  o.push(eq('ACC', `<circle cx="326" cy="520" r="24" class="body"/>${t(326, 558, 'ACC ×2', 'tag')}${b(326, 524, 'acc')}<path d="M350 520h15" class="pl"/>`, 'Accumulators'));
  /* RCS */
  o.push(pipe('M350 660H205V702', C.rcsH, 'rc1', 11), pipe('M450 660H595V702', C.rcsH, 'rc2', 11), pipe('M175 702V763H310V700H350', C.rcsC, 'rc1', 11), pipe('M625 702V763H490V700H450', C.rcsC, 'rc2', 11));
  o.push(pipe('M480 520V655', C.rcsH, 'surge', 6));
  o.push(eq('RV', `<path d="M350 640q50-62 100 0v140q-50 58-100 0z" class="body"/><rect x="372" y="668" width="56" height="104" class="core" data-core/><g data-rods>${[380, 390, 400, 410, 420].map(x => `<path d="M${x} 556v112" class="rod"/>`).join('')}</g><path d="M376 556h48v-14h-48z" class="body"/>${t(400, 534, 'CRDM', 'tag')}${t(400, 838, 'Reactor vessel', 'lbl')}${b(400, 855, 'npw')}`, 'Reactor vessel'));
  o.push(eq('PZR', `<rect x="458" y="382" width="44" height="138" rx="20" class="body"/><rect data-lv="pzr" data-y="382" data-h="138" x="458" y="382" width="44" height="138" rx="20" class="water"/>${t(507, 408, 'PZR', 'tag', 'start')}${b(507, 424, 'pzp', 'sm', 'start')}${b(507, 440, 'pzl', 'sm', 'start')}`, 'Pressurizer'));
  const sg = (x, k, l, i) => eq(k, `<path d="M${x - 45} 420q45-76 90 0v76l-15 30v176q-30 26-60 0V526l-15-30z" class="body"/><rect data-lv="sg${i}" data-y="430" data-h="250" x="${x - 26}" y="430" width="52" height="250" class="water"/><path d="M${x - 14} 700V560q14-22 28 0V700" class="utube"/><path d="M${x - 14} 700V540q14-34 28 0" class="utube" opacity=".5"/>${t(x, 372 - 4, '', '')}${t(x + (i === 1 ? -8 : 8), 476, 'SG ' + i, 'tag')}${b(x + (i === 1 ? -8 : 8), 492, l)}`, 'Steam generator ' + i);
  o.push(sg(190, 'SG1', 'sg1l', 1), sg(610, 'SG2', 'sg2l', 2));
  o.push(pump(175, 763, 'rcp0', 'RCP'), pump(625, 763, 'rcp1', 'RCP'), t(175, 798, 'RCP 1A/1B', 'tag'), t(625, 798, 'RCP 2A/2B', 'tag'));
  o.push(bub(270, 612, 'TT', '101', 'thot', 'RV', 't'), bub(268, 818, 'TT', '121', 'tcold', 'RV', 'b'), `<path d="M270 629v28M268 801v-34" class="thin"/>`, bub(560, 818, 'FT', '101', 'flow', 'RCP', 'b'), `<path d="M560 801v-34" class="thin"/>`);
  o.push(`<g data-break style="display:none"><circle cx="330" cy="700" r="20" class="brk"/><path d="M318 688l24 24M342 688l-24 24" stroke="#fff" stroke-width="4"/>${b(330, 746, 'leak', 'red')}</g>`);
  /* CVS */
  o.push(eq('CVS', `<rect x="815" y="760" width="150" height="74" rx="4" class="body"/>${t(890, 782, 'CVS', 'ttl')}${t(890, 799, 'Boron', 'lbl')}${b(890, 818, 'boron')}`, 'CVS'), pipe('M815 797H706V726H631', C.cw, 'cvs', 4));
  /* turbine */
  o.push(`<path d="M900 330H1262" class="shaft"/>`);
  o.push(eq('HP', `<path d="M925 306l70-26v100l-70-26z" class="body"/>${blades(932, 990, 330, 24, 48)}<rect x="944" y="318" width="36" height="24" class="lab"/>${t(962, 335, 'HP', 'ttl')}`, 'HP turbine'));
  o.push(pipe('M984 278V200H1030', C.stm, 'wt', 6), pipe('M1090 200H1130V262', C.stm, 'wt', 6), eq('MSR', `<rect x="1022" y="178" width="76" height="44" rx="20" class="body"/>${t(1060, 205, 'MSR', 'ttl')}`, 'MSR'));
  o.push(eq('LP', `<path d="M1040 300l90-40 90 40v60l-90 40-90-40z" class="body"/>${blades(1048, 1212, 330, 30, 62, 1)}<rect x="1102" y="318" width="56" height="24" class="lab"/>${t(1130, 335, 'LP ×3', 'ttl')}`, 'LP turbines'), pipe('M1130 398V478', C.cw, 'wt', 9), t(1140, 440, 'Exhaust', 'lbl', 'start'));
  o.push(eq('COND', `<rect x="985" y="478" width="250" height="88" rx="40" class="body"/><path d="M1290 504H1050q-24 18 0 36H1290" class="cw"/>${t(1110, 528, 'Condenser', 'ttl')}${b(1110, 466 + 88, 'vac')}${t(1300, 508, 'CW', 'lbl', 'start')}`, 'Condenser'));
  o.push(bub(1252, 398, 'ST', '301', 'spd', 'HP', 'b'), `<path d="M1245 382v-48" class="thin"/>`, bub(858, 180, 'PT', '520', 'ph', 'MSS', 'l'), `<path d="M858 197v26" class="thin"/>`);
  /* generator and grid */
  o.push(eq('GEN', `<circle cx="1306" cy="330" r="44" class="body"/><circle cx="1306" cy="330" r="37" class="ring" data-spin/>${t(1306, 332, 'G', 'big')}<path d="M1293 345q6-9 13 0t13 0" class="wave"/>${t(1306, 276, 'Generator', 'lbl')}${b(1306, 262, 'mw', 'big2')}`, 'Generator'));
  const br = (x, k, tag, eqk) => eq(eqk, `<rect x="${x - 24}" y="298" width="48" height="50" fill="transparent"/><circle cx="${x - 14}" cy="330" r="4" class="cont"/><circle cx="${x + 14}" cy="330" r="4" class="cont"/><path data-brk="${k}" d="M${x - 14} 330L${x + 14} 330" class="blade"/>${t(x, 312, tag, 'tag')}${b(x, 358, k, 'sm')}`, tag);
  o.push(`<path d="M1350 330h20M1398 330h27M1489 330h21M1538 330h36" class="bus"/>`, br(1384, 'st52g', '52-G', 'B52G'), eq('GSU', `<circle cx="1445" cy="330" r="21" class="ring2"/><circle cx="1469" cy="330" r="21" class="ring2"/>${t(1457, 384, 'Step-up', 'lbl')}${t(1457, 399, 'transformer', 'lbl')}`, 'Transformer'), br(1524, 'st52u', '52-U', 'B52U'));
  o.push(`<path d="M1574 220l-16 110h32zM1550 250h48M1556 275h36M1566 275l16 55M1582 275l-16 55" class="tower"/>`, t(1574, 206, 'Grid', 'ttl'), b(1601, 376, 'net', '', 'end'), `<path d="M1412 330V440" class="bus"/><path d="M1398 440h28l-14 22z" class="body"/>`, t(1412, 480, 'House load', 'lbl'), b(1412, 497, 'house'));
  /* control boxes */
  const box = (x, y, w, h, a, c, inner, eqk) => eq(eqk, `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="box"/>${t(x + 12, y + 22, a, 'ttl', 'start')}${t(x + 12, y + 38, c, 'lbl', 'start')}${inner}`, a);
  o.push(box(560, 34, 250, 92, 'PMS protection', 'Two-of-four voting, divisions A to D', `${b(572, 98, 'rtb', '', 'start')}${t(572, 114, 'Reactor trip', 'lbl', 'start')}${b(690, 98, 'sst', '', 'start')}${t(690, 114, 'Safeguards', 'lbl', 'start')}`, 'RV'));
  o.push(box(850, 34, 240, 92, 'PLS rod and Tavg control', 'M banks follow Tref', `${b(862, 98, 'rmode', '', 'start')}${t(862, 114, 'Mode', 'lbl', 'start')}${b(930, 98, 'tavg', '', 'start')}${t(930, 114, 'Tavg', 'lbl', 'start')}${b(1012, 98, 'tref', '', 'start')}${t(1012, 114, 'Tref', 'lbl', 'start')}`, 'RV'));
  o.push(box(1130, 34, 220, 92, 'Turbine control', 'Speed and load governor', `${b(1142, 98, 'tstate', '', 'start')}${t(1142, 114, 'Mode', 'lbl', 'start')}${b(1236, 98, 'loadsp', '', 'start')}${t(1236, 114, 'Load reference', 'lbl', 'start')}`, 'HP'));
  o.push(box(1390, 34, 200, 92, 'AVR', 'Excitation', `${b(1402, 98, 'vt', '', 'start')}${t(1402, 114, 'Voltage', 'lbl', 'start')}${b(1490, 98, 'mvar', '', 'start')}${t(1490, 114, 'Reactive', 'lbl', 'start')}`, 'GEN'));
  o.push(sig('M1180 126V150H930V278H912'), sig('M1430 126V292H1334'), sig('M1252 381V150H1300V128'), sig('M850 80H826V146H446V546H428'), sig('M690 126V138H452V552H428', 1), sig('M780 126V146H888V270H892', 1));
  if (kind !== 'hmi') {
    /* sheet frame, line key, title block */
    let f = `<rect x="14" y="4" width="1612" height="1032" class="fr"/><rect x="34" y="22" width="1572" height="996" class="fr2"/>`;
    for (let i = 0; i < 8; i++) f += t(34 + 1572 / 16 * (2 * i + 1), 17, i + 1, 'zone') + (i ? `<path d="M${34 + 1572 / 8 * i} 4v18M${34 + 1572 / 8 * i} 1018v18" class="thin"/>` : '');
    'ABCDE'.split('').forEach((c, i) => { f += t(24, 22 + 996 / 10 * (2 * i + 1) + 4, c, 'zone') + t(1616, 22 + 996 / 10 * (2 * i + 1) + 4, c, 'zone') + (i ? `<path d="M14 ${22 + 996 / 5 * i}h20M1606 ${22 + 996 / 5 * i}h20" class="thin"/>` : ''); });
    const key = [['Hot leg', C.rcsH], ['Cold leg', C.rcsC], ['Steam', C.stm], ['Feedwater', C.fw], ['Passive core cooling', C.pxs]];
    f += t(1010, 880, 'Line key', 'ttl', 'start') + key.map((k, i) => `<path d="M1010 ${900 + i * 19}h40" stroke="${k[1]}" stroke-width="6"/>${t(1060, 904 + i * 19, k[0], 'lbl', 'start')}`).join('') + `<path d="M1010 995h40" class="sig"/>${t(1060, 999, 'Control signal', 'lbl', 'start')}`;
    f += `<g transform="translate(1290 878)"><rect width="300" height="126" class="box"/><path d="M0 40h300M0 84h300M150 84v42" class="thin"/>${t(12, 26, 'AP1000 plant simulator', 'ttl', 'start', 16)}${t(12, 60, 'Unit ' + (DATA.SITE.u + 1) + ', ' + DATA.SITE.name, 'lbl', 'start')}${t(12, 76, 'Reactor, passive cooling, steam and power', 'lbl', 'start')}${t(12, 102, 'Sheet 1 of 1', 'lbl', 'start')}${t(12, 118, 'Training use only', 'lbl', 'start')}${t(162, 102, 'Simplified, not to scale', 'lbl', 'start')}${t(162, 118, 'Not for construction', 'lbl', 'start')}</g>`;
    o.push(f);
  }
  const hm = kind === 'hmi';
  const st = `.pidsvg text{font-family:Plex,"IBM Plex Sans","Segoe UI",system-ui,sans-serif;font-size:12px;fill:#334155}.pidsvg .v{font-weight:650;fill:#0f4c81;font-size:12.5px}.pidsvg .tag{font-weight:650;fill:#1e293b;font-size:11.5px}.pidsvg .ttl{font-weight:700;fill:#0f172a;font-size:13.5px}.pidsvg .lbl{fill:#475569;font-size:11.5px}.pidsvg .big{font-size:26px;font-weight:700;fill:#0f172a}.pidsvg .big2{font-size:16px}.pidsvg .v.sm{font-size:10.5px}.pidsvg .red{fill:#b91c1c}.pidsvg .on{fill:#0f3d66}.pidsvg .zone,.pidsvg .insT{font-size:10.5px;font-weight:650}.pidsvg .body{fill:${hm ? '#cfd8e3' : '#fff'};stroke:#1e293b;stroke-width:1.8}.pidsvg .ctmt{fill:${hm ? '#c9d2de' : '#f7f9fb'};stroke:#64748b;stroke-width:4}.pidsvg .water{fill:#7db7e3;opacity:.55}.pidsvg .core{fill:#f59e0b;stroke:#7c2d12;stroke-width:1.2}.pidsvg .rod{stroke:#1e293b;stroke-width:3}.pidsvg .ins{fill:${hm ? '#e7ecf2' : '#fff'};stroke:#1e293b;stroke-width:1.5}.pidsvg .thin{stroke:#475569;stroke-width:1;fill:none}.pidsvg .pl{stroke:${C.pxs};stroke-width:4}.pidsvg .valve{stroke:#1e293b;stroke-width:1.6;fill:#fff}.pidsvg .valve.open{fill:#1f9d55}.pidsvg .utube{fill:none;stroke:#94651a;stroke-width:3}.pidsvg .shaft{stroke:#475569;stroke-width:8}.pidsvg .lab{fill:#fff;stroke:#1e293b}.pidsvg .bl{stroke:#8b97a6;stroke-width:2.4}.pidsvg .cw{fill:none;stroke:${C.cw};stroke-width:3}.pidsvg .ring{fill:none;stroke:#7c3aed;stroke-width:3;stroke-dasharray:60 18}.pidsvg .ring2{fill:none;stroke:#1e293b;stroke-width:2.4}.pidsvg .wave{fill:none;stroke:#0f172a;stroke-width:2.4}.pidsvg .cont{fill:#fff;stroke:#1e293b;stroke-width:1.6}.pidsvg .blade{stroke:#1e293b;stroke-width:3}.pidsvg .bus{stroke:#1e293b;stroke-width:4;fill:none}.pidsvg .tower{fill:none;stroke:#1e293b;stroke-width:2}.pidsvg .box{fill:${hm ? '#dde4ec' : '#f5f8fb'};stroke:#334155;stroke-width:1.6}.pidsvg .sig{stroke:#3b6ea5;stroke-width:1.5;stroke-dasharray:6 4;fill:none}.pidsvg .trip{stroke:#c0392b;stroke-width:1.5;stroke-dasharray:10 3 2 3;fill:none}.pidsvg .vent{fill:none;stroke:${C.pxs};stroke-width:3}.pidsvg .pumpI{fill:#1e293b}.pidsvg .body.run{fill:#a7dfbf}.pidsvg .fr{fill:none;stroke:#334155;stroke-width:1.4}.pidsvg .fr2{fill:none;stroke:#0f172a;stroke-width:2.6}.pidsvg .brk{fill:#dc2626}.pidsvg .film{fill:none;stroke:#3b9ae0;stroke-width:5;stroke-dasharray:4 9;opacity:0}.pidsvg .film.on{opacity:.9}.pidsvg .eq{cursor:pointer}.pidsvg .eq:focus{outline:none}.pidsvg .eq:hover>.body,.pidsvg .eq:hover>.box,.pidsvg .eq:hover>.ins,.pidsvg .eq:focus-visible>.body,.pidsvg .eq:focus-visible>.box,.pidsvg .eq:focus-visible>.ins,.pidsvg .hot>.body,.pidsvg .hot>.ins,.pidsvg .hot>.box{stroke:#1a62b0;stroke-width:3.4}.pidsvg .pipe.dead{opacity:.34}`;
  return `<svg class="pidsvg" xmlns="http://www.w3.org/2000/svg" viewBox="${hm ? '40 20 1590 940' : '0 0 1640 1040'}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Live piping and instrumentation diagram"><style>${st}</style><defs><marker id="${id}s" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#3b6ea5"/></marker><marker id="${id}r" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c0392b"/></marker></defs>${o.join('')}</svg>`;
}
function blades(x0, x1, y, a, bb, dbl) { let s = ''; const N = dbl ? 17 : 8; for (let i = 0; i < N; i++) { const f = i / (N - 1), x = x0 + (x1 - x0) * f, k = dbl ? 1 - Math.abs(2 * f - 1) : f, h = dbl ? a + (bb - a) * k : a * 0.7 + (bb - a) * k * 0.9; s += `<path d="M${x.toFixed(1)} ${(y - h).toFixed(1)}V${(y + h).toFixed(1)}" class="bl"/>`; } return s; }

/* bind(svg) returns update(plant, flowOn, dtMs) */
function bind(svg) {
  const q = s => [...svg.querySelectorAll(s)], bu = q('[data-bu]').map(e => [e, e.dataset.bu, '']), lv = q('[data-lv]'), fl = q('[data-flow]').map(e => ({ e, k: e.dataset.flow, off: 0 })), pp = q('[data-pipe]'), vv = q('[data-valve]'), pu = q('[data-pump]'), bk = q('[data-brk]'), spin = q('[data-spin]')[0], core = q('[data-core]')[0], rods = q('[data-rods]')[0], brk = q('[data-break]')[0], film = q('[data-film]')[0];
  let ang = 0, hits = false;
  const addHits = () => { const r0 = svg.getBoundingClientRect(); if (!r0.width) return; hits = true; q('.eq').forEach(g => { const b = g.getBBox(); if (!b.width || b.width > 300) return; const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('x', b.x); r.setAttribute('y', b.y); r.setAttribute('width', b.width); r.setAttribute('height', b.height); r.setAttribute('fill', 'transparent'); g.insertBefore(r, g.firstChild); }); }; // whole symbol and its label are clickable
  return function (p, flowOn, ms) {
    if (!hits) addHits();
    const s = p.s, o = p.out, m = p.pms;
    for (const b of bu) { const x = DATA.valu(p, b[1]); if (x !== b[2]) { b[0].textContent = x; b[2] = x; } }
    const L = { pcs: s.pcsM / 2860, irw: s.irwM / 2070, cmt: s.cmtL[0] / 100, pzr: o.lvl / 100, sg1: AP.clamp(s.Ms[0] / 125, 0, 1), sg2: AP.clamp(s.Ms[1] / 125, 0, 1) };
    lv.forEach(e => { const f = L[e.dataset.lv], y = +e.dataset.y, h = +e.dataset.h; e.setAttribute('y', (y + h * (1 - f)).toFixed(1)); e.setAttribute('height', Math.max(0, h * f).toFixed(1)); });
    const W = { ws1: o.Wst[0] / 943, ws2: o.Wst[1] / 943, wt: o.Wt / 1887, wd: o.Wd / 755, cd: (o.Wt + o.Wd) / 1887, fw1: s.Wfw[0] / 943, fw2: s.Wfw[1] / 943, prhr: s.prV || 0, ads: o.Wads / 100, ads4: o.Wads4 / 60, dvi: (o.Wcmt[0] + o.Wacc[0] + o.Wirw) / 60, rc1: (s.w[0] + s.w[1]) / 2 || 0, rc2: (s.w[2] + s.w[3]) / 2 || 0, surge: 0, cvs: Math.abs(o.cvs) / 6 + Math.abs(o.bor || 0) * 0.5 };
    if (W.rc1 < 0.05) W.rc1 = s.rcs / 100; if (W.rc2 < 0.05) W.rc2 = s.rcs / 100;
    fl.forEach(f => { const w = AP.clamp(W[f.k] || 0, 0, 1.3); f.off = (f.off - w * ms * 0.045) % 22; f.e.style.strokeDashoffset = f.off.toFixed(1); f.e.style.opacity = flowOn && w > 0.01 ? 1 : 0; });
    pp.forEach(e => e.classList.toggle('dead', e.dataset.pipe !== 'surge' && (W[e.dataset.pipe] || 0) < 0.01));
    const V = { msiv1: p.c.msiv[0] && !m.msi, msiv2: p.c.msiv[1] && !m.msi, dump: s.dump > 0.01, gv: s.gv > 0.01, ads1: m.ads[0], ads4: m.ads[3] }; vv.forEach(e => e.classList.toggle('open', !!V[e.dataset.valve]));
    const R = { rcp0: s.w[0] > 0.5 || s.w[1] > 0.5, rcp1: s.w[2] > 0.5 || s.w[3] > 0.5, fwp: s.Wfw[0] + s.Wfw[1] > 3 }; pu.forEach(e => e.classList.toggle('run', R[e.dataset.pump]));
    bk.forEach(e => { const c = e.dataset.brk === 'st52g' ? s.gbk : s.tie, d = e.getAttribute('d').match(/M([\d.]+)/)[1]; e.setAttribute('d', c ? `M${d} 330L${+d + 28} 330` : `M${d} 330L${+d + 24} 314`); });
    ang += s.spd / 1800 * ms * 0.09; if (spin) spin.setAttribute('transform', `rotate(${(ang % 360).toFixed(1)} 1306 330)`);
    const g = AP.clamp(o.pth, 0.02, 1.1); core.style.fill = `rgb(${Math.round(150 + 105 * g)},${Math.round(150 + 10 * g)},${Math.round(150 - 130 * g)})`;
    rods.setAttribute('transform', `translate(0 ${(-(s.rodM * 0.8 + s.rodSD * 0.2) * 96 + 96).toFixed(1)})`);
    const f = p.faults, A = f.sbloca || f.mbloca || f.lbloca; brk.style.display = A ? '' : 'none'; film.classList.toggle('on', m.pcs);
  };
}
root.PID = { build, bind };
})(self);
