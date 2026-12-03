// Scontorna un viso da una foto con Vision (tutto in locale) e lo salva centrato in un PNG trasparente.
// Uso: npm run visi (tutta la famiglia) oppure swift tools/scontorna.swift <foto> <uscita.png> [indice del viso da sinistra, default 0]
import CoreImage
import CoreImage.CIFilterBuiltins
import Foundation
import Vision

func fail(_ message: String) -> Never {
  FileHandle.standardError.write(("✖ " + message + "\n").data(using: .utf8)!)
  exit(1)
}

let args = CommandLine.arguments
guard args.count >= 3 else { fail("uso: scontorna <foto> <uscita.png> [indice viso da sinistra]") }
let input = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2])
let faceIndex = args.count > 3 ? Int(args[3]) ?? 0 : 0
let outputSide: CGFloat = 640

let context = CIContext()
guard let oriented = CIImage(contentsOf: input, options: [.applyOrientationProperty: true]),
      let cgImage = context.createCGImage(oriented, from: oriented.extent) else { fail("foto illeggibile: \(input.path)") }
let image = CIImage(cgImage: cgImage)
let width = CGFloat(cgImage.width)
let height = CGFloat(cgImage.height)

let handler = VNImageRequestHandler(cgImage: cgImage)
let faceRequest = VNDetectFaceRectanglesRequest()
let maskRequest = VNGenerateForegroundInstanceMaskRequest()
do { try handler.perform([faceRequest, maskRequest]) } catch { fail("Vision: \(error)") }

// Solo i visi in primo piano (almeno il 40% del più grande), ordinati da sinistra.
let allFaces = faceRequest.results ?? []
let biggest = allFaces.map { $0.boundingBox.height }.max() ?? 0
let faces = allFaces
  .filter { $0.boundingBox.height >= biggest * 0.4 }
  .sorted { $0.boundingBox.midX < $1.boundingBox.midX }
print("visi in primo piano: \(faces.count)")
guard faceIndex < faces.count else { fail("indice \(faceIndex) fuori dai \(faces.count) visi") }
let box = faces[faceIndex].boundingBox

guard let observation = maskRequest.results?.first else { fail("nessun soggetto trovato") }

// L'istanza (persona) sotto il centro del viso; 0 = sfondo, allora tutte le istanze.
let labels = observation.instanceMask
CVPixelBufferLockBaseAddress(labels, .readOnly)
let maskWidth = CVPixelBufferGetWidth(labels)
let maskHeight = CVPixelBufferGetHeight(labels)
let bytesPerRow = CVPixelBufferGetBytesPerRow(labels)
let base = CVPixelBufferGetBaseAddress(labels)!.assumingMemoryBound(to: UInt8.self)
let labelX = min(maskWidth - 1, Int(box.midX * CGFloat(maskWidth)))
let labelY = min(maskHeight - 1, Int((1 - box.midY) * CGFloat(maskHeight)))
let label = Int(base[labelY * bytesPerRow + labelX])
CVPixelBufferUnlockBaseAddress(labels, .readOnly)
let instances = label == 0 ? observation.allInstances : IndexSet(integer: label)
print("persona scelta: \(label == 0 ? "tutte" : String(label))")

let maskBuffer: CVPixelBuffer
do { maskBuffer = try observation.generateScaledMaskForImage(forInstances: instances, from: handler) } catch { fail("maschera: \(error)") }
let faceHeight = box.height * height

// Ovale morbido attorno alla testa: taglia spalle e chi sta abbracciato nelle foto di gruppo.
let headRadius = faceHeight * 1.05
let gradient = CIFilter.radialGradient()
gradient.center = .zero
gradient.radius0 = Float(headRadius * 0.9)
gradient.radius1 = Float(headRadius)
gradient.color0 = .white
gradient.color1 = .black
guard let headShape = gradient.outputImage?
  .transformed(by: CGAffineTransform(scaleX: 0.85, y: 1))
  .transformed(by: CGAffineTransform(translationX: box.midX * width, y: box.midY * height + faceHeight * 0.2))
  .cropped(to: image.extent) else { fail("ovale non riuscito") }
let multiply = CIFilter.multiplyCompositing()
multiply.inputImage = CIImage(cvPixelBuffer: maskBuffer)
multiply.backgroundImage = headShape

let blend = CIFilter.blendWithMask()
blend.inputImage = image
blend.backgroundImage = CIImage.empty()
blend.maskImage = multiply.outputImage
guard let cut = blend.outputImage else { fail("scontorno non riuscito") }

// Quadrato centrato sul viso, un po' più in alto per i capelli. Coordinate CI: origine in basso.
let side = faceHeight * 2.2
let centerX = box.midX * width
let centerY = box.midY * height + faceHeight * 0.12
let crop = CGRect(x: centerX - side / 2, y: centerY - side / 2, width: side, height: side)
let scale = outputSide / side
let result = cut.cropped(to: crop)
  .transformed(by: CGAffineTransform(translationX: -crop.minX, y: -crop.minY))
  .transformed(by: CGAffineTransform(scaleX: scale, y: scale))
  .cropped(to: CGRect(x: 0, y: 0, width: outputSide, height: outputSide))

do {
  try context.writePNGRepresentation(of: result, to: output, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
} catch { fail("scrittura: \(error)") }
print("ok: \(output.path)")
