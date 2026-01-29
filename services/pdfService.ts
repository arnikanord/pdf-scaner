import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';

export const generatePDF = async (imageUri: string, title: string = "document"): Promise<string> => {
  try {
    // Read image as base64 to embed in HTML
    const base64 = await FileSystem.readAsStringAsync(imageUri, { encoding: 'base64' });
    const src = `data:image/jpeg;base64,${base64}`;

    // Get image dimensions (optional optimization, here we let CSS handle fit)
    // Create HTML template
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body {
              margin: 0;
              padding: 0;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              width: 100vw;
            }
            img {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
            }
          </style>
        </head>
        <body>
          <img src="${src}" />
        </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false
    });
    
    // Rename/Move file if needed, but returning the tmp uri is usually fine for sharing
    // To match web "File" object, we return the URI string here.
    return uri;

  } catch (error) {
    console.error("PDF Generation Error", error);
    throw error;
  }
};