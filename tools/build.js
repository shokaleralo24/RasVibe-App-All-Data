// Turns every inline <script> of a page into old-browser JavaScript (ES5) and adds the polyfills it needs.
const fs = require('fs'), babel = require('@babel/core'), builder = require('core-js-builder'), {minify} = require('terser');
const [,, inFile, outFile] = process.argv;
(async () => {
  let html = fs.readFileSync(inFile, 'utf8');
  const mods = new Set();
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
  const parts = []; let last = 0, m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    if (/\ssrc=/i.test(attrs) || /type=["'](?!text\/javascript)/i.test(attrs)) continue;
    const r = babel.transformSync(m[2], {
      sourceType: 'script', babelrc: false, configFile: false, compact: false, comments: true,
      presets: [['@babel/preset-env', { targets: { chrome: '37' }, useBuiltIns: 'usage', corejs: '3.38', modules: false }]],
      plugins: [['babel-plugin-transform-async-to-promises', { inlineHelpers: true }]],
    });
    let code = r.code.replace(/^\s*(?:import\s+["']([^"']+)["'];|require\(["']([^"']+)["']\);)\s*$/gm, (x, a, b) => { mods.add((a || b).replace(/^core-js\/modules\//, '').replace(/\.js$/, '')); return ''; });
    if (/\bregeneratorRuntime\b/.test(code)) throw new Error('regenerator needed');
    code = code.replace(/<\/script/gi, '<\\/script');
    parts.push([m.index, m.index + m[0].length, '<script' + attrs + '>\n' + code + '\n</script>']);
  }
  let out = ''; for (const [a, b, s] of parts) { out += html.slice(last, a) + s; last = b; } out += html.slice(last); html = out;
  const list = [...mods].filter(x => /^(es|web)\./.test(x));
  ['es.promise', 'es.array.from', 'es.array.includes', 'es.string.includes', 'es.string.starts-with', 'es.object.assign', 'es.set', 'es.map', 'es.symbol', 'es.array.iterator', 'es.string.iterator', 'web.dom-collections.iterator', 'web.dom-collections.for-each', 'web.url'].forEach(x => list.includes(x) || list.push(x));
  const core = await builder({ modules: list, targets: { chrome: '37' }, summary: { console: { size: false, modules: false } } });
  const nm = __dirname + '/node_modules/';
  const extra = [
    fs.readFileSync(nm + 'whatwg-fetch/dist/fetch.umd.js', 'utf8'),
    fs.readFileSync(nm + 'abortcontroller-polyfill/dist/abortcontroller-polyfill-only.js', 'utf8'),
    'if(!("IntersectionObserver" in window)){' + fs.readFileSync(nm + 'intersection-observer/intersection-observer.js', 'utf8') + '}',
    `(function(){var E=window.Element&&Element.prototype;if(E){if(!E.matches)E.matches=E.webkitMatchesSelector||E.msMatchesSelector;
if(!E.closest)E.closest=function(s){var n=this;while(n&&n.nodeType===1){if(n.matches(s))return n;n=n.parentElement;}return null;};
if(!E.remove)E.remove=function(){if(this.parentNode)this.parentNode.removeChild(this);};}
if(window.NodeList&&!NodeList.prototype.forEach)NodeList.prototype.forEach=Array.prototype.forEach;
if(!window.CSS)window.CSS={};if(!CSS.escape)CSS.escape=function(v){return String(v).replace(/[^a-zA-Z0-9_\\u00A0-\\uFFFF-]/g,function(c){return"\\\\"+c;});};
if(!window.requestAnimationFrame)window.requestAnimationFrame=function(f){return setTimeout(function(){f(Date.now());},16);};
try{var d=document.createElement("div");d.focus({preventScroll:true});}catch(e){var F=HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(){return F.call(this);};}
try{var g=document.createElement("div");g.style.cssText="display:flex;flex-direction:column;row-gap:1px";g.appendChild(document.createElement("div"));g.appendChild(document.createElement("div"));document.documentElement.appendChild(g);var ok=g.scrollHeight===1;g.parentNode.removeChild(g);if(!ok)document.documentElement.className+=" no-flexgap";}catch(e){}
if(!(window.CSS&&CSS.supports&&CSS.supports("aspect-ratio","1/1")))document.documentElement.className+=" no-aspect";if(!(window.CSS&&CSS.supports&&CSS.supports("display","grid")))document.documentElement.className+=" no-grid";})();`
  ];
  const poly = (await minify(core + ';\n' + extra.join(';\n'), { compress: false, mangle: true, ecma: 5, output: { ascii_only: true } })).code.replace(/<\/script/gi, '<\\/script');
  const tag = '<script id="rasCompat">/* RasVibe compatibility layer: lets the page run on older Android TV / phone browsers */\n' + poly + '\n</script>';
  html = html.replace(/<head(\s[^>]*)?>/i, x => x + '\n' + tag);
  fs.writeFileSync(outFile, html);
  console.log('polyfill modules', list.length, 'compat KB', Math.round(tag.length / 1024), 'out KB', Math.round(html.length / 1024));
})().catch(e => { console.error(e); process.exit(1); });
