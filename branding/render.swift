// Run from the repository root with swift branding/render.swift
import AppKit
let base=URL(fileURLWithPath:FileManager.default.currentDirectoryPath)
let folder=base.appendingPathComponent("Explore.iconset")
try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
let regular=try String(contentsOf:base.appendingPathComponent("branding/Yuantan.svg"),encoding:.utf8)
for size in [16,32,128,256,512] {
 for scale in [1,2] {
  let pixels=size*scale
  let name="icon_\(size)x\(size)"+(scale==2 ? "@2x" : "")+".png"
  let svg = pixels <= 32 ? try String(contentsOf:base.appendingPathComponent("branding/Yuantan-small.svg"),encoding:.utf8) : regular
  let image=NSImage(data:Data(svg.utf8))!
  let b=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:pixels,pixelsHigh:pixels,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:b)
  NSGraphicsContext.current?.imageInterpolation = .high
  image.draw(in:NSRect(x:0,y:0,width:pixels,height:pixels))
  NSGraphicsContext.restoreGraphicsState()
  try b.representation(using:.png,properties:[:])!.write(to:folder.appendingPathComponent(name))
 }
}
