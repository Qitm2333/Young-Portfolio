import AppKit
import AVFoundation
import CoreMedia
import VideoToolbox
import ImageIO
import Photos
import UniformTypeIdentifiers

// Local macOS exporter. No source files or personal photos leave this machine.
enum ExportError: Error, CustomStringConvertible {
    case message(String)
    var description: String { switch self { case .message(let text): return text } }
}

func require(_ condition: Bool, _ message: String) throws {
    if !condition { throw ExportError.message(message) }
}

func image(at url: URL) throws -> CGImage {
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        throw ExportError.message("Cannot decode image: \(url.path)")
    }
    return image
}

func metadata(_ identifier: AVMetadataIdentifier, _ value: String) -> AVMetadataItem {
    let item = AVMutableMetadataItem()
    item.identifier = identifier
    item.value = value as NSString
    item.dataType = kCMMetadataBaseDataType_UTF8 as String
    return item
}

func encode(frames: URL, stem: URL, fps: Int32, stillFrame: Int) async throws {
    let files = try FileManager.default.contentsOfDirectory(at: frames, includingPropertiesForKeys: nil)
        .filter { ["png", "jpg", "jpeg"].contains($0.pathExtension.lowercased()) }.sorted { $0.lastPathComponent < $1.lastPathComponent }
    try require(!files.isEmpty && files.indices.contains(stillFrame), "Missing frames or key frame")
    let cover = try image(at: files[stillFrame])
    let width = cover.width, height = cover.height
    let jpeg = stem.appendingPathExtension("JPG")
    let movie = stem.appendingPathExtension("MOV")
    try require(!FileManager.default.fileExists(atPath: jpeg.path) && !FileManager.default.fileExists(atPath: movie.path), "Output exists: \(stem.path)")
    let identifier = UUID().uuidString
    guard let destination = CGImageDestinationCreateWithURL(jpeg as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else {
        throw ExportError.message("Cannot create JPEG")
    }
    let photoProperties: [String: Any] = [
        kCGImageDestinationLossyCompressionQuality as String: 1.0,
        kCGImagePropertyOrientation as String: 1,
        kCGImagePropertyMakerAppleDictionary as String: ["17": identifier],
    ]
    let taggedCover = cover.copy(colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)!
    CGImageDestinationAddImage(destination, taggedCover, photoProperties as CFDictionary)
    try require(CGImageDestinationFinalize(destination), "JPEG write failed")

    let writer = try AVAssetWriter(outputURL: movie, fileType: .mov)
    writer.metadata = [metadata(.quickTimeMetadataContentIdentifier, identifier)]
    let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.hevc,
        AVVideoWidthKey: width,
        AVVideoHeightKey: height,
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 96_000_000,
            AVVideoExpectedSourceFrameRateKey: fps,
            AVVideoMaxKeyFrameIntervalKey: fps,
            AVVideoProfileLevelKey: kVTProfileLevel_HEVC_Main10_AutoLevel,
        ],
        AVVideoColorPropertiesKey: [
            AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
            AVVideoTransferFunctionKey: AVVideoTransferFunction_IEC_sRGB,
            AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
        ],
    ])
    video.expectsMediaDataInRealTime = false
    let buffers = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height,
        kCVPixelBufferCGImageCompatibilityKey as String: true,
        kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
    ])
    try require(writer.canAdd(video), "Video encoder unavailable")
    writer.add(video)

    let specification: [String: Any] = [
        kCMMetadataFormatDescriptionMetadataSpecificationKey_Identifier as String: "mdta/com.apple.quicktime.still-image-time",
        kCMMetadataFormatDescriptionMetadataSpecificationKey_DataType as String: "com.apple.metadata.datatype.int8",
    ]
    var format: CMFormatDescription?
    let status = CMMetadataFormatDescriptionCreateWithMetadataSpecifications(allocator: kCFAllocatorDefault, metadataType: kCMMetadataFormatType_Boxed, metadataSpecifications: [specification] as CFArray, formatDescriptionOut: &format)
    try require(status == noErr, "Cannot create still-image-time track")
    let timedInput = AVAssetWriterInput(mediaType: .metadata, outputSettings: nil, sourceFormatHint: format)
    let timed = AVAssetWriterInputMetadataAdaptor(assetWriterInput: timedInput)
    try require(writer.canAdd(timedInput), "Metadata track unavailable")
    writer.add(timedInput)
    try require(writer.startWriting(), "Writer failed: \(String(describing: writer.error))")
    writer.startSession(atSourceTime: .zero)

    let still = AVMutableMetadataItem()
    still.keySpace = .quickTimeMetadata
    still.key = "com.apple.quicktime.still-image-time" as NSString
    still.value = NSNumber(value: Int8(0))
    still.dataType = "com.apple.metadata.datatype.int8"
    let group = AVTimedMetadataGroup(items: [still], timeRange: CMTimeRange(start: CMTime(value: Int64(stillFrame), timescale: fps), duration: CMTime(value: 1, timescale: fps)))
    try require(timed.append(group), "Cannot write still-image-time")
    timedInput.markAsFinished()

    for (index, file) in files.enumerated() {
        while !video.isReadyForMoreMediaData {
            try require(writer.status == .writing, "Video writing failed: \(String(describing: writer.error))")
            try await Task.sleep(nanoseconds: 2_000_000)
        }
        try autoreleasepool {
            let frame = try image(at: file)
            try require(frame.width == width && frame.height == height, "Frame dimensions changed")
            var buffer: CVPixelBuffer?
            guard let pool = buffers.pixelBufferPool else { throw ExportError.message("No pixel buffer pool") }
            try require(CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, pool, &buffer) == kCVReturnSuccess, "Pixel buffer allocation failed")
            let pixel = buffer!
            CVPixelBufferLockBaseAddress(pixel, [])
            defer { CVPixelBufferUnlockBaseAddress(pixel, []) }
            guard let context = CGContext(data: CVPixelBufferGetBaseAddress(pixel), width: width, height: height, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pixel), space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue) else {
                throw ExportError.message("Cannot create pixel context")
            }
            context.draw(frame, in: CGRect(x: 0, y: 0, width: width, height: height))
            CVBufferSetAttachment(pixel, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate)
            CVBufferSetAttachment(pixel, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_sRGB, .shouldPropagate)
            CVBufferSetAttachment(pixel, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)
            try require(buffers.append(pixel, withPresentationTime: CMTime(value: Int64(index), timescale: fps)), "Frame append failed: \(String(describing: writer.error))")
        }
    }
    video.markAsFinished()
    writer.endSession(atSourceTime: CMTime(value: Int64(files.count), timescale: fps))
    await writer.finishWriting()
    try require(writer.status == .completed, "Encoding failed: \(String(describing: writer.error))")
    print("ENCODED \(stem.lastPathComponent): \(width)×\(height), \(files.count) frames at \(fps)fps, ID \(identifier)")
}

@MainActor
func verify(stem: URL) async throws {
    let jpeg = stem.appendingPathExtension("JPG"), movie = stem.appendingPathExtension("MOV")
    guard let source = CGImageSourceCreateWithURL(jpeg as CFURL, nil),
          let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [String: Any],
          let maker = properties[kCGImagePropertyMakerAppleDictionary as String] as? [String: Any],
          let identifier = maker["17"] as? String else {
        throw ExportError.message("JPEG pairing identifier missing")
    }
    let asset = AVURLAsset(url: movie)
    let movieMetadata = try await asset.load(.metadata)
    let content = movieMetadata.first { $0.identifier == .quickTimeMetadataContentIdentifier }
    let movieIdentifier = try await content?.load(.stringValue)
    try require(movieIdentifier == identifier, "JPEG/MOV identifiers differ")
    let tracks = try await asset.loadTracks(withMediaType: .metadata)
    try require(!tracks.isEmpty, "Timed metadata track missing")
    let duration = try await asset.load(.duration)
    let video = try await asset.loadTracks(withMediaType: .video).first!
    let dimensions = try await video.load(.naturalSize)
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderTrackOutput(track: tracks[0], outputSettings: nil)
    reader.add(output)
    let timedReader = AVAssetReaderOutputMetadataAdaptor(assetReaderTrackOutput: output)
    try require(reader.startReading(), "Cannot read timed metadata")
    guard let group = timedReader.nextTimedMetadataGroup() else {
        throw ExportError.message("Still-image-time sample missing")
    }
    try require(group.items.contains { $0.identifier?.rawValue == "mdta/com.apple.quicktime.still-image-time" }, "Still-image-time marker missing")
    reader.cancelReading()
    let validated: (Bool, String) = await withCheckedContinuation { continuation in
        PHLivePhoto.request(withResourceFileURLs: [jpeg, movie], placeholderImage: nil, targetSize: .zero, contentMode: .aspectFit) { live, info in
            if (info[PHLivePhotoInfoIsDegradedKey] as? Bool) == true { return }
            continuation.resume(returning: (live != nil, String(describing: info[PHLivePhotoInfoErrorKey])))
        }
    }
    try require(validated.0, "macOS rejected Live Photo: \(validated.1)")
    print("VERIFIED \(stem.lastPathComponent): macOS PHLivePhoto accepted, \(Int(dimensions.width))×\(Int(dimensions.height)), \(CMTimeGetSeconds(duration))s, key \(CMTimeGetSeconds(group.timeRange.start))s")
}

@main
struct LivePhotoTool {
    @MainActor static func main() async {
        do {
            let args = CommandLine.arguments
            guard args.count >= 3 else { throw ExportError.message("Usage: LivePhoto encode <frames> <output-stem> [fps] [still-frame] | verify <stem>") }
            if args[1] == "encode" {
                guard args.count >= 4 else { throw ExportError.message("Missing output stem") }
                try await encode(frames: URL(fileURLWithPath: args[2]), stem: URL(fileURLWithPath: args[3]), fps: Int32(args.count > 4 ? args[4] : "30")!, stillFrame: Int(args.count > 5 ? args[5] : "63")!)
            } else if args[1] == "verify" {
                try await verify(stem: URL(fileURLWithPath: args[2]))
            } else { throw ExportError.message("Unknown command: \(args[1])") }
        } catch {
            fputs("ERROR: \(error)\n", stderr)
            exit(1)
        }
    }
}
