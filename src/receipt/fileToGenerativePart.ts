export async function fileToGenerativePart(file: File) {
	//Converte un file in dati accorpabili alla richiesta al modello
	const data = new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result !== "string") {
				reject(new Error("Impossibile leggere il file come URL"));
				return;
			}
			const commaIndex = reader.result.indexOf(",");
			if (commaIndex === -1) {
				reject(new Error("Formato URL errato"));
				return;
			}

			resolve(reader.result.slice(commaIndex + 1));
		};
		reader.onerror = () => {
			reject(
				reader.error ?? new Error("Errore durante la lettura del file"),
			);
		};
		reader.readAsDataURL(file);
	});

	return {
		inlineData: { data: await data, mimeType: file.type },
	};
}
