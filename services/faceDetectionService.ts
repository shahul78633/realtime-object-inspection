
import * as blazeface from '@tensorflow-models/blazeface';
import '@tensorflow/tfjs';
import { Detection } from '../types';

let model: blazeface.BlazeFaceModel | null = null;

export const loadFaceModel = async () => {
    if (!model) {
        model = await blazeface.load();
    }
    return model;
};

export const detectFacesLocal = async (
    element: HTMLVideoElement | HTMLImageElement
): Promise<Detection[]> => {
    const faceModel = await loadFaceModel();
    const returnTensors = false;
    const predictions = await faceModel.estimateFaces(element, returnTensors);

    const width = element instanceof HTMLVideoElement ? element.videoWidth : element.width;
    const height = element instanceof HTMLVideoElement ? element.videoHeight : element.height;

    return predictions.map((prediction: any, i: number) => {
        const start = prediction.topLeft as [number, number];
        const end = prediction.bottomRight as [number, number];

        // Normalize coordinates to 0-1000
        const xmin = (start[0] / width) * 1000;
        const ymin = (start[1] / height) * 1000;
        const xmax = (end[0] / width) * 1000;
        const ymax = (end[1] / height) * 1000;

        return {
            id: `face-${Date.now()}-${i}`,
            label: 'face',
            confidence: prediction.probability?.[0] || 0.9,
            box_2d: [ymin, xmin, ymax, xmax],
            timestamp: Date.now()
        };
    });
};
