import './model/blender-orbit.js?v=ux-r451317r1';
import {meshSource, scenes} from './ground-models/scenes.js?v=ux-r451317r1';

// Native Blender camera routes, in survey metres [along, right, elevation].
// The first three retain the visitor guide's mapped tee and landing camera path.
// The green endpoint comes from the same scene definition as the Ground view.
const flights = {
  1: {
    tee: [-2.4, 19.700126772602754, 9.7], landing: [199, -0.39, 5.33],
    pinMesh: {firstVertex: 30837, vertices: 200, firstTriangle: 35578, triangles: 126}
  },
  2: {
    tee: [-12.1, 0.3000884821917672, 4.81], landing: [203.8, 0, 7.912],
    pinMesh: {firstVertex: 95744, vertices: 200, firstTriangle: 104200, triangles: 126}
  },
  3: {
    tee: [0, 0, 12.27], landing: [165, 2.46, 9.89],
    pinMesh: {firstVertex: 44759, vertices: 200, firstTriangle: 64149, triangles: 126}
  },
  4: {
    tee: [0, 0, 6.69], landing: [275, -24.9, 8.002],
    via: [
      [159, -21.8, 8.043], [229.9, -24.4, 8.15], [275, -24.9, 8.002],
      [322, -21, 7.885], [367, -14.1, 7.734], [414, -4.8, 7.354]
    ]
  },
  5: {
    tee: [0, 0, 6.85], landing: [216.6, 0, 11.233],
    via: [[228.7, 7.7, 11.226]]
  },
  6: {
    tee: [0, 0, 11.61], landing: [144.71, 0, 12.261], via: []
  },
  7: {
    tee: [0, 0, 11.69], landing: [244.7, 0, 10.05],
    via: [[204.2, 0.6, 10.128]]
  },
  8: {
    tee: [9.5, -7.79, 7.99], landing: [264.15, -12.27, 12.4],
    via: [[227.5, -21, 11.83]]
  },
  9: {
    tee: [0, 0, 10], landing: [96.2, 0, 5.29], via: []
  },
  10: {
    tee: [0, 0, 5.1], landing: [243.6, -8, 9.836],
    via: [
      [32, -3, 4.335], [90, -7, 4.165], [150, -8, 5.26],
      [196, -9, 7.825], [243.6, -8, 9.836], [291, -5, 11.41],
      [333, -1, 12.305], [372, 0.5, 12.91]
    ]
  },
  11: {
    tee: [0, 0, 14.1], landing: [299.71, 17.39, 7.41],
    via: [[225.8, 15.3, 10.81]]
  },
  12: {
    tee: [0, 0, 5.5], landing: [92.3, 0, 3.69], via: []
  },
  13: {
    tee: [0, 0, 4.62], landing: [215, -27, 10.185],
    via: [
      [55, -6, 4.295], [98, -12, 4.45], [165, -21, 7.705],
      [215, -27, 10.185], [242, -28, 11], [280, -24, 11.94],
      [322, -16, 12.53], [355, -11, 12.905], [380, -7, 13.13]
    ]
  },
  14: {
    tee: [0, 0, 13.57], landing: [220.5, 5.5, 10.27],
    via: [
      [60, 3, 13.25], [110, 5, 13.47], [160, 8, 12.65],
      [210, 7, 10.92], [220.5, 5.5, 10.27], [265, 4, 6.81],
      [310, 2, 4.3], [345, -1, 4.22]
    ]
  },
  15: {
    tee: [0, 0, 4.83], landing: [235, -22, 13.05],
    via: [
      [85, -8, 5.595], [150, -13, 7.86], [200, -18, 11.64],
      [235, -22, 13.05], [285, -23, 13.27], [324, -23, 13.57],
      [365, -21, 13.25], [400, -18, 12.95], [435, -10, 12.77],
      [455, -7, 12.79]
    ]
  },
  16: {
    tee: [0, 0, 12.15], landing: [122.586, 0, 11.903], via: []
  },
  17: {
    tee: [0, 0, 12.66], landing: [188.81, 31.62, 11.815],
    via: [
      [55.08, 9.91, 13.09], [97.98, 17.46, 13.165], [137.79, 32.97, 13.092],
      [188.81, 31.62, 11.815], [217.85, 28.99, 11.03], [268, 17.63, 8.968],
      [300.1, 10.04, 7.244]
    ]
  },
  18: {
    tee: [0, 0, 6.4], landing: [226.4, -25.9, 5.5]
  }
};

export function mountFlyover(host, {holeNumber = 1, onReady, onPlay, onError} = {}) {
  const hole = Number(holeNumber);
  let model;
  let ready = false;
  let playing = false;
  let destroyed = false;

  function status(message, phase) {
    if (destroyed) return;
    if (phase === 'ready' && !ready) {
      ready = true;
      onReady?.();
    } else if (phase === 'error' || phase === 'unavailable') {
      ready = false;
      onError?.(message || 'The flyover could not load. Please try again.');
    }
  }

  const flight = flights[hole];
  if (!flight) {
    status('Choose a hole from 1 to 18.', 'unavailable');
  } else {
    try {
      const {tee, landing, via = [landing], pinMesh} = flight;
      const {centre} = scenes[hole];
      model = window.BlenderOrbit.mount(host, {
        hole,
        scene: {tee, landing, centre, route: [tee, ...via, centre], pinMesh, mesh: meshSource(hole)},
        // The visitor flight has its own cameras and runs before or after any map tab.
        holeData: null,
        ranges: [],
        unit: 'yd',
        startPreset: 'hole',
        status,
        onTour(active) {
          if (destroyed) return;
          playing = active;
          onPlay?.(active);
        }
      });
    } catch {
      // Includes browsers unable to create the model viewer at all.
      status('The flyover could not open on this device.', 'error');
    }
  }

  return {
    play() {
      if (!ready || playing || destroyed || document.hidden) return;
      model.preset('hole');
      model.toggleTour();
    },
    stop() {
      if (!destroyed && playing) model.stopTour();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      model?.destroy();
    }
  };
}
