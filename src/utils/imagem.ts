/**
 * Comprime uma imagem selecionada/capturada para largura/altura máxima de 1280 px
 * em formato JPEG, reduzindo consumo de armazenamento offline.
 */
export async function comprimirImagemCampo(
  arquivo: File,
  ladoMaximo = 1280,
  qualidade = 0.78,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo não é uma imagem válida.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > ladoMaximo || height > ladoMaximo) {
          if (width >= height) {
            height = Math.round((height * ladoMaximo) / width);
            width = ladoMaximo;
          } else {
            width = Math.round((width * ladoMaximo) / height);
            height = ladoMaximo;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Contexto 2D indisponível para compressão.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', qualidade));
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}
