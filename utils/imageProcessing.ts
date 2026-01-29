import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Image } from 'react-native';
import { Point } from "../types";

// Helper to get image size
const getImageSize = (uri: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    Image.getSize(uri, (width, height) => resolve({ width, height }), reject);
  });
};

// In React Native without native OpenCV modules, we perform a rectangular crop
// based on the bounding box of the selected corners.
export const performPerspectiveWarp = async (
    imageUri: string,
    corners: Point[] // Normalized coordinates (0-1) [tl, tr, br, bl]
): Promise<string> => {
    try {
        const { width, height } = await getImageSize(imageUri);
        
        // Calculate bounding box in pixels
        const xs = corners.map(p => p.x * width);
        const ys = corners.map(p => p.y * height);
        
        const minX = Math.max(0, Math.min(...xs));
        const maxX = Math.min(width, Math.max(...xs));
        const minY = Math.max(0, Math.min(...ys));
        const maxY = Math.min(height, Math.max(...ys));
        
        const cropWidth = maxX - minX;
        const cropHeight = maxY - minY;

        // Perform crop
        const result = await manipulateAsync(
            imageUri,
            [
                {
                    crop: {
                        originX: minX,
                        originY: minY,
                        width: cropWidth,
                        height: cropHeight
                    }
                }
            ],
            { compress: 0.9, format: SaveFormat.JPEG }
        );

        return result.uri;
    } catch (e) {
        console.error("Crop failed", e);
        throw e;
    }
};
