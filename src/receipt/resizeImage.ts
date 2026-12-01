export async function resizeImage(file: File, maxSide = 1500): Promise<File> {
  //Ridimensiona l'immagine ad un massimo di 1500 px sul lato lungo

  const bitmap = await createImageBitmap(file);

  try {
    //Fattore con cui scalare l'immagine
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));

    if (scale === 1) return file;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Impossibile ridimensionare l'immagine");

    //Lo sfondo bianco evita aree nere nel passaggio a JPEG.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error("Impossibile convertire l'immagine")),
        "image/jpeg",
        0.9
      );
    });

    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}