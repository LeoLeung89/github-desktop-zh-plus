const boardRules={
 'ESP32-S3-BOX':/esp[-_ ]?(?:32[-_ ]?)?(?:s3[-_ ]?)?box|s3[-_ ]box/i,
 'ESP32-S3-EYE':/s3[-_ ]eye/i,
 'ESP32-S3-Korvo-2':/korvo[-_ ]?2/i,
 'ESP32-P4 Function EV':/p4[-_ ]function/i,
 'ESP32-CAM':/esp32[-_ ]?cam\b/i,
 'T-CameraPlus-S3':/t[-_ ]?camera[-_ ]?plus/i,
 'T-Watch':/t[-_ ]?watch/i,
 'T-Deck':/t[-_ ]?deck/i,
 'M5Stack':/m5stack|m5core|m5stick|atoms3/i,
 '小黄屏 CYD':/cheap.yellow.display|\bcyd\b|2432s028/i,
 'XIAO ESP32':/xiao[-_ ]?esp32/i,
 'DevKit':/dev[-_ ]?kit/i
}
const classes=[
 ['相机视觉',/camera|cam\b|mjpeg|vision|video|face.recognition|摄像|视觉/i],
 ['语音音频',/audio|voice|music|speaker|radio|sound|speech|i2s|xiaozhi|语音|音频/i],
 ['屏幕交互',/display|screen|lvgl|oled|epaper|tft|e-paper|屏幕|触摸/i],
 ['智能家居',/home.assistant|esphome|mqtt|smart.home|automation|wled|智能家居/i],
 ['运动控制',/robot|motor|servo|drone|cnc|机器[人臂]/i],
 ['传感监测',/sensor|weather|monitor|temperature|环境|传感/i]
]
function chips(s){return [...new Set(Array.from(s.matchAll(/(?:esp[-_ ]?32[-_ ]?|\b)(s31|s[23]|c[2356]|h2|p4)\b/ig),m=>m[1].toUpperCase()))]}
function boards(s){return Object.keys(boardRules).filter(k=>boardRules[k].test(s))}
function enrich(r){
 const s=[r.id,r.desc,r.note,...(r.topics||[])].join(' ')
 const gs=classes.filter(([,re])=>re.test(s)).map(([k])=>k)
 const group=r.group||gs[0]||'综合开发'
 return {...r,scope:'esp',groups:[...new Set([group,...gs])],group,boards:boards(s),chips:r.chips||chips(s),stage:r.stage||(/firmware|固件/i.test(s)?'固件线索':/library|driver|sdk\b/i.test(s)?'开发库线索':'源码项目')}
}
function isBoard(r){return r.scope==='esp'||/esp[-_ ]?32/i.test([r.id,r.desc,...(r.topics||[])].join(' '))}
const partsRules=[
 ['主控板',/esp32[-_ ]?(?:s31|s3|s2|c3|c6|p4|cam|devkit)|m5stack|lilygo|开发板/i],
 ['摄像头',/ov[0-9]{4}|gc[0-9]{4}|camera module|摄像头/i],
 ['显示与触控',/st77\d\d|ili9\d{3}|ssd1306|gt911|ft6\d{3}|oled|tft|lcd|触摸屏|显示屏/i],
 ['拾音',/inmp441|ics-43434|microphone|麦克风/i],
 ['音频输出',/max98357|es8311|pcm5102|speaker|扬声器|喇叭/i],
 ['存储',/psram|micro.?sd|sd.card|sd卡/i],
 ['供电',/battery|power supply|电池|电源/i],
 ['传感器',/bme\d{3}|dht\d{2}|mpu\d{4}|sensor module|传感器/i],
 ['驱动与灯带',/ws2812|sk6812|servo motor|motor driver|灯带|舵机/i]
]
function parts(text){
 const lines=text.slice(0,250000).split('\n').map(l=>l.replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/https?:\/\/\S+|<[^>]+>|[#*`|]/g,' ').replace(/\s+/g,' ').trim())
 return partsRules.flatMap(([k,re])=>{
 const hits=lines.filter(l=>re.test(l)&&l.length<350).slice(0,3)
 return hits.length?[[k,hits.join(' · ').slice(0,230)]]:[]
 })
}
function otherChip(name){return /esp(?:8266|8285|0[12]|[._-]?(?:12[ef]?|07))|rp2040|nrf52|stm32|esp32[-_]?c[24]0/i.test(name)}
function firmwareZip(name,id){return !otherChip(name)&&/\.zip$/i.test(name)&&!/source|symbols|linux|windows|macos|debug|example/i.test(name)&&(id==='78/xiaozhi-esp32'||/firmware|factory|flash|esp32/i.test(name))}
function binary(name){return !otherChip(name)&& /\.(bin|uf2|hex)$/i.test(name)&&!/(partition|bootloader|ota_data|boot_app|littlefs|spiffs|filesystem|storage\.bin)/i.test(name)}
function fit(name,board,chip){
 if(board==='ESP32-S3-BOX'&&/alientek|chd-|doit-/i.test(name))return false
 if(board==='ESP32-S3-EYE'&&/chd-/i.test(name))return false
 if(board&&!boardRules[board]?.test(name))return false
 const variants=chips(name.replaceAll('_','-'))
 if(chip==='ESP32')return !variants.length&&/esp32/i.test(name)
 return !chip||chip==='通用库'||variants.includes(chip)
}
function assess(r,a,text,board="",chip=""){
 const hw=isBoard(r),app=a?.assets?.some(f=>hw?(binary(f.name)&&fit(f.name,board,chip)):f.rank)
 const zip=hw&&!app&&a?.assets?.some(f=>firmwareZip(f.name,r.id)&&fit(f.name,board,chip))
 const recent=Date.now()-Date.parse(r.date)<365*86400000
 const license=!!r.license&&!['NOASSERTION','Other'].includes(r.license)
 const guide=/install|build|flash|getting started|quick start|安装|烧录|编译|使用指南/i.test(text||'')
 const facts=[[recent,20,'年内维护'],[license,15,'许可明确'],[guide,20,'使用文档'],[!!a?.tag,15,'正式版'],[app||zip,30,hw?(zip?'待核 ZIP':'独立固件'):'Mac 包']]
 return {score:facts.reduce((v,[yes,n])=>v+(yes?(zip&&n===30?15:n):0),0),why:facts.map(([yes,n,k])=>k+' '+(yes?(zip&&n===30?15:n):0)+'/'+n).join(' · '),difficulty:app?'较低 · 先核对版本':zip?'待核对 · 仅发现压缩包':guide?'中等 · 需配置或编译':'待研究 · 查原文'}
}
if(typeof module!=='undefined')module.exports={enrich,parts,assess,binary,firmwareZip,fit,boards,chips}
