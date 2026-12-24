const fs = require('fs')
const path = require('path')

const root = __dirname
const sourceDir = path.join(root, 'src')
const outputDir = path.join(root, 'dist')
const parts = ['shell', 'core', 'widgets', 'pages', 'extras', 'art']
let app = parts.map(part => fs.readFileSync(path.join(sourceDir, part), 'utf8').trim()).join('\n')

function replaceOnce(needle, replacement) {
  if (!app.includes(needle)) throw new Error(`Build marker not found: ${needle}`)
  app = app.replace(needle, replacement)
}

replaceOnce('</style>', `
.introGlow{position:absolute;inset:0;pointer-events:none;overflow:hidden}.introGlow span{position:absolute;font:italic 18px Georgia;animation:fadeOut 1.4s both;max-width:160px;overflow:hidden;opacity:0}@keyframes fadeOut{0%{opacity:0;transform:translateY(20px)}42%{opacity:1}100%{opacity:0;transform:translateY(-45px)}}.introGlow+.center .wheel{animation-duration:1.45s}#remind{padding:12px;background:var(--accent);color:var(--bg);border-radius:12px;margin-bottom:12px}#remind button{background:none}#guide button{margin:3px}#sky .bar{background:#ffffff60}.duck{line-height:0}.glass{background:linear-gradient(97deg,#86d6ff42,transparent 38%,#c1eeff4f)}.glass:before{content:'';position:absolute;left:7px;top:9px;height:68%;border-left:3px solid #ffffff82;border-radius:30%}#sky h1{overflow-wrap:anywhere}#sky{background:linear-gradient(145deg,#07193690,transparent 55%)}#side .logo{cursor:pointer}.shelf button:not(.book){color:#fff}.habit{animation:enter .27s}.week .primary{box-shadow:0 6px 14px #0001}
@media(max-width:620px){#sky h1{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#sky p{font-size:11px}.mobilehide{display:none}}
@media print{#toast,dialog,aside,main{display:none!important}body{background:white;color:black;font:16px/1.7 Georgia}}
</style>`)
replaceOnce('<div id="page">', '<div id="remind" hidden><span id="remindText"></span> <button onclick="this.parentNode.hidden=true">Dismiss</button></div><div id="page">')
replaceOnce('if(!valid(x))', 'if(!valid(x)||!extraValid(x))')
replaceOnce('if(!valid(d))', 'if(!valid(d)||!extraValid(d))')
replaceOnce('<b class="logo">✧ Glow</b>', '<b class="logo" onclick="go(\'Index\')">✧ Glow</b>${btn(\'⌕　Search\',\'findAll()\')}')
replaceOnce('✧ ${xp(date)} XP', '${stats()}')
replaceOnce("title('My planner')", "title('My planner',btn('Guided setup','setup()'))")
replaceOnce("case 'Index':return wheel()", "case 'Index':return intro()+wheel()\ncase 'Dreams':return title('Vision board',btn('＋ Dream',\"edit('Dreams')\"))+gallery()")
replaceOnce("case 'Daily plan':return weekstrip()+grid(timeline()+taskCard()+carry()+eventCard()+card('Meals',onDate('Meals'))+card('Workouts',onDate('Workouts')))", "case 'Daily plan':return weekstrip()+grid(timeline()+taskCard()+carry()+eventCard()+card('Meals',onDate('Meals'))+card('Workouts',onDate('Workouts'))+fullTasks())")
replaceOnce("title('Daily journal',btn('Download PDF'", "title('Daily journal',btn('Print / Save PDF'")
replaceOnce("day.water>=db.water?'🍋':'🐥'", "day.water>=db.water?'🍋':duck()")
replaceOnce("if(a){a.parentElement.outerHTML=habits();startArt()}", "if(a){a.parentElement.outerHTML=habits();$('art').parentElement.outerHTML=hero();startArt()}")
replaceOnce('if(db.launch)view=', 'reminders();if(db.launch)view=')
replaceOnce('let t=moving?(now-start)/1000+1:3;', 'let t=moving?now/1000+1:3;')
replaceOnce('Math.min(1,(t-1)*2+.1)', 'moving?Math.min(1,(now-start)/520+.1):1')
replaceOnce("if(m>=3){for(let i=0;i<9;i++)", "if(m>=3){if(night)rect(0,0,W,310,'#03042d36');if(sunset)rect(0,0,W,310,'#ec88622b');for(let i=0;i<9;i++)")
replaceOnce("star(a,151,11,'#fff9bc')", "star(a,151,num(date)===hs.length?17+sin(t*4)*3:9,'#fff9bc')")
replaceOnce('c=el.getContext(\'2d\')', "if(m===0){for(let X of [W*.21,W*.49])at(X,275,.78,()=>{circle(0,-13,13,'#885a42',6);circle(11,-21,4,'#865239',10,-.5);circle(16,-28,6,'#94634b',4);for(let j of [-9,-5,6,10])line(j,-11,j-2,0,'#674535',2);line(14,-29,10,-39,'#69402a',2);line(12,-33,7,-35,'#69402a');circle(18,-29,1,'#231d25')})}\nc=el.getContext('2d')")

new Function(app.split('<script>')[1].split('</script>')[0])
fs.mkdirSync(outputDir, { recursive: true })
fs.writeFileSync(path.join(outputDir, 'Glow-Planner.html'), app)
console.log(`Built ${path.join(outputDir, 'Glow-Planner.html')}`)
