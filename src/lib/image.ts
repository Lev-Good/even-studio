const MAX_SIDE = 1600;
const MAX_INPUT_BYTES = 12 * 1024 * 1024;
const QUALITY = 0.86;

/**
 * Validate an uploaded photo and turn it into a reasonably sized JPEG, so the
 * store keeps small files and the grid stays fast.
 */
export async function prepareImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("אפשר להעלות רק תמונות");
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("התמונה גדולה מדי — עד 12MB");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("התמונה לא נפתחה. נסו קובץ אחר.");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("הדפדפן לא אפשר לעבד את התמונה");
  }

  context.fillStyle = "#f7f5f0";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );

  if (!blob) throw new Error("לא הצלחנו להכין את התמונה להעלאה");
  return blob;
}
