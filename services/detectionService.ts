
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';
import { Detection } from '../types';

let model: cocoSsd.ObjectDetection | null = null;

export const loadModel = async () => {
    if (!model) {
        model = await cocoSsd.load();
    }
    return model;
};

export const detectObjectsLocal = async (
    element: HTMLVideoElement | HTMLImageElement
): Promise<Detection[]> => {
    const model = await loadModel();
    const predictions = await model.detect(element);

    const width = element instanceof HTMLVideoElement ? element.videoWidth : element.width;
    const height = element instanceof HTMLVideoElement ? element.videoHeight : element.height;

    return predictions.map((prediction, i) => {
        // Normalize coordinates to 0-1000 for the SVG viewBox
        const xmin = (prediction.bbox[0] / width) * 1000;
        const ymin = (prediction.bbox[1] / height) * 1000;
        const xmax = ((prediction.bbox[0] + prediction.bbox[2]) / width) * 1000;
        const ymax = ((prediction.bbox[1] + prediction.bbox[3]) / height) * 1000;

        return {
            id: `det-${Date.now()}-${i}`,
            label: prediction.class,
            confidence: prediction.score,
            box_2d: [ymin, xmin, ymax, xmax],
            timestamp: Date.now()
        };
    });
};
