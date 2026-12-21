export const AVATAR_SIZE = 512;
export const AVATAR_JPEG_QUALITY = 0.85;

export interface CropRenderParams {
  image: HTMLImageElement;
  viewportSize: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  outputSize?: number;
  quality?: number;
}

function loadImageElementFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem selecionado.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Formato de imagem inválido ou corrompido.'));
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Arquivo de imagem corrompido ou formato não suportado.'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function drawCenteredSquareToJpeg(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number
): string {
  if (!srcWidth || !srcHeight || srcWidth <= 0 || srcHeight <= 0) {
    throw new Error('Dimensões da imagem inválidas.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto gráfico indisponível neste navegador.');
  }

  // Fundo branco para imagens com transparência (PNG/WEBP) antes de exportar para JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);

  // Recorte quadrado centralizado equivalente a object-fit: cover
  const side = Math.min(srcWidth, srcHeight);
  const sx = Math.floor((srcWidth - side) / 2);
  const sy = Math.floor((srcHeight - side) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

  const dataUrl = canvas.toDataURL('image/jpeg', AVATAR_JPEG_QUALITY);
  if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) {
    throw new Error('Falha ao comprimir a imagem para JPEG.');
  }

  return dataUrl;
}

export function renderCroppedAvatarDataUrl({
  image,
  viewportSize,
  zoom,
  offsetX,
  offsetY,
  outputSize = AVATAR_SIZE,
  quality = AVATAR_JPEG_QUALITY,
}: CropRenderParams): string {
  const natW = image.naturalWidth || image.width;
  const natH = image.naturalHeight || image.height;
  if (!natW || !natH || viewportSize <= 0) {
    throw new Error('Dimensões inválidas para recorte da imagem.');
  }

  const safeZoom = Math.max(1, zoom);
  const baseScale = Math.max(viewportSize / natW, viewportSize / natH);
  const totalScale = baseScale * safeZoom;
  const dispW = natW * totalScale;
  const dispH = natH * totalScale;

  // Garante limites exatos para evitar qualquer borda vazia na área de recorte
  const maxOffsetX = Math.max(0, (dispW - viewportSize) / 2);
  const maxOffsetY = Math.max(0, (dispH - viewportSize) / 2);
  const clampedX = Math.min(maxOffsetX, Math.max(-maxOffsetX, offsetX));
  const clampedY = Math.min(maxOffsetY, Math.max(-maxOffsetY, offsetY));

  const imgLeft = (viewportSize - dispW) / 2 + clampedX;
  const imgTop = (viewportSize - dispH) / 2 + clampedY;

  const sSize = viewportSize / totalScale;
  const sx = Math.min(Math.max(0, -imgLeft / totalScale), Math.max(0, natW - sSize));
  const sy = Math.min(Math.max(0, -imgTop / totalScale), Math.max(0, natH - sSize));

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto gráfico indisponível neste navegador.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outputSize, outputSize);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, sSize, sSize, 0, 0, outputSize, outputSize);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) {
    throw new Error('Falha ao gerar a foto recortada em JPEG.');
  }

  return dataUrl;
}

export const BELONGINGS_MAX_SIDE = 1024;
export const BELONGINGS_JPEG_QUALITY = 0.8;

function drawProportionalToJpeg(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxSide: number,
  quality: number
): string {
  if (!srcWidth || !srcHeight || srcWidth <= 0 || srcHeight <= 0) {
    throw new Error('Dimensões da imagem inválidas.');
  }

  const longestSide = Math.max(srcWidth, srcHeight);
  const scale = longestSide > maxSide ? maxSide / longestSide : 1;
  const destWidth = Math.max(1, Math.round(srcWidth * scale));
  const destHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = destWidth;
  canvas.height = destHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto gráfico indisponível neste navegador.');
  }

  // Fundo branco para imagens com transparência antes da exportação em JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, destWidth, destHeight);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, srcWidth, srcHeight, 0, 0, destWidth, destHeight);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) {
    throw new Error('Falha ao comprimir a foto dos pertences para JPEG.');
  }

  return dataUrl;
}

export async function compressDogAvatar(file: File): Promise<string> {
  if (!file || (file.type && !file.type.startsWith('image/'))) {
    throw new Error('Formato inválido. Selecione um arquivo de imagem (JPG, PNG ou WEBP).');
  }

  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      return drawCenteredSquareToJpeg(bitmap, bitmap.width, bitmap.height);
    } catch {
      // Fallback para FileReader + Image quando createImageBitmap não suporta o codec
    } finally {
      bitmap?.close();
    }
  }

  const img = await loadImageElementFromFile(file);
  return drawCenteredSquareToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
}

export async function compressBelongingsPhoto(file: File): Promise<string> {
  if (!file || (file.type && !file.type.startsWith('image/'))) {
    throw new Error('Formato inválido. Selecione uma foto dos pertences (JPG, PNG ou WEBP).');
  }

  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      return drawProportionalToJpeg(
        bitmap,
        bitmap.width,
        bitmap.height,
        BELONGINGS_MAX_SIDE,
        BELONGINGS_JPEG_QUALITY
      );
    } catch {
      // Fallback para FileReader + Image quando createImageBitmap não suporta o codec
    } finally {
      bitmap?.close();
    }
  }

  const img = await loadImageElementFromFile(file);
  return drawProportionalToJpeg(
    img,
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    BELONGINGS_MAX_SIDE,
    BELONGINGS_JPEG_QUALITY
  );
}
