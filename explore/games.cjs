'use strict'
// Match the publisher's Mac package family. Unknown or renamed builds stay off the download menu.
const catalog=require('./games.json')
const patterns={
 'supertux/supertux':/^SuperTux-v[\d.]+-Darwin-arm64\.dmg$/i,
 'widelands/widelands':/^Widelands-[\d.]+-macOS[\d.]+_arm64\.dmg$/i,
 'luanti-org/luanti':/^luanti_[\d.]+_macos[\d.]+_arm64\.zip$/i,
 'ppy/osu':/^osu\.app\.Apple\.Silicon\.zip$/i,
 'warzone2100/warzone2100':/^warzone2100_macOS_universal(?:_novideos)?\.zip$/i,
 'the-powder-toy/the-powder-toy':/^powder-v[\d.]+-aarch64-darwin-macos\.dmg$/i,
 'taisei-project/taisei':/^Taisei-[\d.]+-universal\.dmg$/i,
 'cleverraven/cataclysm-dda':/^cdda-osx-with-graphics-universal-[\d-]+\.dmg$/i
}
const records=new Map(catalog.map(r=>[r.id.toLowerCase(),r]))
function rank(id,name,arch){
 const key=id.toLowerCase(),record=records.get(key)
 if(!record)return null
 if(arch!=='arm64'||!patterns[key]?.test(name))return 0
 return record.stage==='ARM64'?40:/_novideos/i.test(name)?30:31
}
module.exports={rank,catalog}
