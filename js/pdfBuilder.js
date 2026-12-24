/**
 * Pure-JS Zero-Dependency PDF 1.4 Builder
 * ---------------------------------------
 * Assembles a standards-compliant, full-bleed multi-page PDF directly in the
 * browser from HTMLCanvasElement pages (JPEG /DCTDecode streams) with zero
 * external CDN libraries or network requests.
 */

const textEncoder = new TextEncoder();

function encodeAscii(str) {
  return textEncoder.encode(str);
}

async function canvasToJpegBytes(canvas, quality = 0.92) {
  if (typeof canvas.toBlob === "function") {
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas JPEG encode returned empty blob"))),
        "image/jpeg",
        quality
      );
    });
    return new Uint8Array(await blob.arrayBuffer());
  }

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) throw new Error("Invalid canvas data URL");
  const binary = atob(dataUrl.slice(commaIdx + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Builds a multi-page PDF Blob from JPEG page descriptors.
 * Each page: { jpegBytes: Uint8Array, widthPx: number, heightPx: number }
 */
export function buildPdfBlobFromJpegs(jpegPages, pageW = 512, pageH = 690) {
  if (!Array.isArray(jpegPages) || jpegPages.length === 0) {
    throw new Error("No pages to export");
  }

  const chunks = [];
  const offsets = [0]; // Object 0 (free) placeholder
  let byteLen = 0;

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    byteLen += bytes.length;
  };
  const pushStr = (str) => pushBytes(encodeAscii(str));

  // PDF 1.4 header + binary marker bytes
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xff, 0xff, 0xff, 0xff, 0x0a]));

  // Object numbering:
  // 1 = Catalog
  // 2 = Pages tree
  // For each page i (0..n-1):
  //   pageObj = 3 + i * 3
  //   contentObj = 4 + i * 3
  //   imageObj = 5 + i * 3
  const kidsRefs = jpegPages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");

  const startObj = (objNum) => {
    offsets[objNum] = byteLen;
    pushStr(`${objNum} 0 obj\n`);
  };

  // 1: Catalog
  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  startObj(2);
  pushStr(`<< /Type /Pages /Kids [ ${kidsRefs} ] /Count ${jpegPages.length} >>\nendobj\n`);

  // Pages, content streams, and JPEG image XObjects
  jpegPages.forEach((pg, i) => {
    const pageObj = 3 + i * 3;
    const contentObj = 4 + i * 3;
    const imageObj = 5 + i * 3;
    const imgName = `Im${i + 1}`;

    const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/${imgName} Do\nQ\n`;
    const contentBytes = encodeAscii(contentStream);

    // Page object
    startObj(pageObj);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
        `/Resources << /XObject << /${imgName} ${imageObj} 0 R >> >> ` +
        `/Contents ${contentObj} 0 R >>\nendobj\n`
    );

    // Content stream object
    startObj(contentObj);
    pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr("\nendstream\nendobj\n");

    // Image XObject (raw JPEG /DCTDecode)
    startObj(imageObj);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${pg.widthPx} /Height ${pg.heightPx} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode ` +
        `/Length ${pg.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(pg.jpegBytes);
    pushStr("\nendstream\nendobj\n");
  });

  // Cross-reference table
  const xrefOffset = byteLen;
  const totalObjects = offsets.length;
  pushStr(`xref\n0 ${totalObjects}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < totalObjects; i++) {
    const offStr = String(offsets[i]).padStart(10, "0");
    pushStr(`${offStr} 00000 n \n`);
  }

  // Trailer
  pushStr(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`
  );

  return new Blob(chunks, { type: "application/pdf" });
}

/**
 * Encodes an array of HTMLCanvasElements into a full-bleed PDF Blob in real time,
 * reporting progress via optional callback `(done, total) => void`.
 */
export async function buildPdfFromCanvases(
  canvases,
  { pageW = 512, pageH = 690, quality = 0.92, onProgress = null } = {}
) {
  const jpegPages = [];
  for (let i = 0; i < canvases.length; i++) {
    const entry = canvases[i];
    const canvas = entry && entry.src ? entry.src : entry;
    const jpegBytes = await canvasToJpegBytes(canvas, quality);
    jpegPages.push({
      jpegBytes,
      widthPx: canvas.width,
      heightPx: canvas.height,
    });
    if (typeof onProgress === "function") {
      onProgress(i + 1, canvases.length);
    }
    // Yield a frame so the 3D scene & progress label stay smooth
    await new Promise((r) => requestAnimationFrame(r));
  }
  return buildPdfBlobFromJpegs(jpegPages, pageW, pageH);
}

/**
 * Triggers a native browser download for a Blob.
 */
export function downloadBlob(blob, fileName) {
  // Use octet-stream so browsers force a file download instead of opening the PDF inline
  const downloadTarget =
    blob && blob.type === "application/pdf"
      ? new Blob([blob], { type: "application/octet-stream" })
      : blob;
  const url = URL.createObjectURL(downloadTarget);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
