// From the repository root, run swift branding/render.swift followed by iconutil.
import AppKit

let base = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let folder = base.appendingPathComponent("Explore.iconset")
try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
let source = base.appendingPathComponent("branding/Yuantan-glass.png")
guard let image = NSImage(contentsOf: source), image.size.width == image.size.height else {
    fatalError("Expected a square PNG at " + source.path)
}
for size in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let pixels = size * scale
        let name = "icon_\(size)x\(size)" + (scale == 2 ? "@2x" : "") + ".png"
        let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
                                      bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                                      isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0,
                                      bitsPerPixel: 0)!
        // The original includes a transparent margin. Fit its glass face to the Dock grid.
        let side = CGFloat(pixels)
        let inset = (side * 0.066).rounded()
        let canvas = NSRect(x: 0, y: 0, width: side, height: side)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
        NSGraphicsContext.current?.imageInterpolation = .high
        NSColor.clear.setFill()
        canvas.fill(using: .copy)
        image.draw(in: canvas.insetBy(dx: inset, dy: inset))
        NSGraphicsContext.restoreGraphicsState()
        try bitmap.representation(using: .png, properties: [:])!.write(to: folder.appendingPathComponent(name))
    }
}
