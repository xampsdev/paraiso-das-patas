const AVATAR_SIZE = 200;
const AVATAR_JPEG_QUALITY = 0.65;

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

export async function compressDogAvatar(file: File): Promise<string> {
  if (!file || !file.type || !file.type.startsWith('image/')) {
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
