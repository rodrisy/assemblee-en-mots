import Foundation
import Vision
import ImageIO
let dir = CommandLine.arguments[1]
for f in try! FileManager.default.contentsOfDirectory(atPath: dir).sorted() where !f.hasPrefix("p-") && !f.hasPrefix(".") {
  autoreleasepool {
    let u = URL(fileURLWithPath: dir + "/" + f)
    guard let s = CGImageSourceCreateWithURL(u as CFURL, nil), let i = CGImageSourceCreateImageAtIndex(s, 0, nil) else { print(f, "unreadable"); return }
    let r = VNDetectFaceRectanglesRequest()
    try? VNImageRequestHandler(cgImage: i).perform([r])
    let b = (r.results ?? []).map { $0.boundingBox }.sorted { $0.width * $0.height > $1.width * $1.height }
    let t = b.map { String(format: "%.4f,%.4f,%.4f,%.4f", $0.minX, 1 - $0.maxY, $0.width, $0.height) }.joined(separator: " ")
    print("\(f)\t\(i.width)\t\(i.height)\t\(t)")
  }
}
