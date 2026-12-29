import { Asset } from 'expo-asset';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { loadArrayBufferAsync, Renderer } from 'expo-three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  PanResponder,
  Pressable,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { bodyGraphCopy as copy } from '../locales/en';
import abdomenOrganAsset from '../../assets/anatomy/organs-abdomen.hi.13933a38d3.glb';
import cutawayAsset from '../../assets/anatomy/body-explorer-cutaway.png';
import headOrganAsset from '../../assets/anatomy/organs-head.hi.ca227f66a7.glb';
import legOrganAsset from '../../assets/anatomy/organs-lower-limb.hi.0bec46f393.glb';
import neckOrganAsset from '../../assets/anatomy/organs-neck.hi.cf1722dadf.glb';
import pelvisOrganAsset from '../../assets/anatomy/organs-pelvis.hi.2735371e6c.glb';
import thoraxOrganAsset from '../../assets/anatomy/organs-thorax.hi.ee0a0563ef.glb';
import skinAsset from '../../assets/anatomy/skin.lo.617a473af0.glb';
import skeletonAsset from '../../assets/anatomy/skeletal.lo.b602e2c58d.glb';
import muscleAsset from '../../assets/anatomy/muscular.lo.1da11560a8.glb';
import nervousAsset from '../../assets/anatomy/nervous.lo.b84fc321b7.glb';
import vascularAsset from '../../assets/anatomy/vascular.lo.88057c03a7.glb';
import { anatomyNameMatches } from './anatomyModel';
import { organParts, type OrganPartId } from './organMap';

function spacedLabelPositions(
  anchors: Partial<Record<OrganPartId, { x: number; y: number }>>,
  height: number,
  cutaway = false,
) {
  const positions: Partial<Record<OrganPartId, number>> = {};
  for (const side of ['left', 'right'] as const) {
    const parts = organParts
      .filter((part) => (cutaway ? cutawaySides[part.id] : part.side) === side && anchors[part.id])
      .sort((a, b) => anchors[a.id]!.y - anchors[b.id]!.y);
    const gap = 46;
    const low = 28;
    const high = height - 28;
    const ys = parts.map((part) => Math.max(low, Math.min(high, anchors[part.id]!.y)));
    for (let index = 1; index < ys.length; index += 1) {
      ys[index] = Math.max(ys[index], ys[index - 1] + gap);
    }
    if (ys.length && ys[ys.length - 1] > high) {
      ys[ys.length - 1] = high;
      for (let index = ys.length - 2; index >= 0; index -= 1) {
        ys[index] = Math.min(ys[index], ys[index + 1] - gap);
      }
    }
    parts.forEach((part, index) => {
      positions[part.id] = ys[index];
    });
  }
  return positions;
}

const cutawayPoints: Record<OrganPartId, readonly [number, number]> = {
  brain: [0.5, 0.07],
  teeth: [0.5, 0.17],
  trachea: [0.5, 0.25],
  bronchi: [0.45, 0.33],
  lungs: [0.38, 0.35],
  heart: [0.56, 0.4],
  biceps: [0.24, 0.35],
  liver: [0.4, 0.5],
  stomach: [0.59, 0.51],
  gallbladder: [0.41, 0.54],
  smallIntestine: [0.49, 0.67],
  largeIntestine: [0.51, 0.62],
  femur: [0.59, 0.84],
  kneecap: [0.59, 0.92],
};
const cutawaySides: Record<OrganPartId, 'left' | 'right'> = {
  brain: 'right',
  teeth: 'right',
  trachea: 'right',
  bronchi: 'left',
  lungs: 'left',
  heart: 'right',
  biceps: 'left',
  liver: 'left',
  stomach: 'right',
  gallbladder: 'right',
  smallIntestine: 'left',
  largeIntestine: 'right',
  femur: 'left',
  kneecap: 'right',
};

function cutawayAnchors(width: number, height: number) {
  return Object.fromEntries(
    Object.entries(cutawayPoints).map(([partId, [x, y]]) => [
      partId,
      { x: width * (0.125 + x * 0.75), y: height * y },
    ]),
  ) as Record<OrganPartId, { x: number; y: number }>;
}
const anatomyLayers = [
  skinAsset,
  headOrganAsset,
  neckOrganAsset,
  thoraxOrganAsset,
  abdomenOrganAsset,
  pelvisOrganAsset,
  legOrganAsset,
  skeletonAsset,
  muscleAsset,
  nervousAsset,
  vascularAsset,
] as const;

export function AnatomyViewer3D({
  selectedPart,
  onSelect,
}: {
  selectedPart: OrganPartId;
  onSelect: (part: OrganPartId) => void;
}) {
  const [mode, setMode] = useState<'cutaway' | 'rotate'>('cutaway');
  const modeRef = useRef(mode);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [size, setSize] = useState({ width: 1, height: 450 });
  const [anchors, setAnchors] = useState<Partial<Record<OrganPartId, { x: number; y: number }>>>(
    {},
  );
  const viewportRef = useRef(size);
  const anchorPointsRef = useRef<Partial<Record<OrganPartId, THREE.Vector3>>>({});
  const rendererRef = useRef<Renderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const zoomRef = useRef(6.3);
  const lastPanRef = useRef({ x: 0, y: 0 });
  const pinchRef = useRef({ distance: 0, zoom: 6.3 });
  const visibleAnchors = mode === 'cutaway' ? cutawayAnchors(size.width, size.height) : anchors;
  const labelPositions = spacedLabelPositions(visibleAnchors, size.height, mode === 'cutaway');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event, gesture) => {
        lastPanRef.current = { x: gesture.dx, y: gesture.dy };
        if (event.nativeEvent.touches.length > 1) {
          const [first, second] = event.nativeEvent.touches;
          pinchRef.current = {
            distance: Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY),
            zoom: zoomRef.current,
          };
        }
      },
      onPanResponderStart: (event) => {
        if (event.nativeEvent.touches.length < 2) return;
        const [first, second] = event.nativeEvent.touches;
        pinchRef.current = {
          distance: Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY),
          zoom: zoomRef.current,
        };
      },
      onPanResponderMove: (event, gesture) => {
        const model = modelRef.current;
        if (!model) return;
        if (event.nativeEvent.touches.length > 1) {
          const [first, second] = event.nativeEvent.touches;
          const distance = Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY);
          if (pinchRef.current.distance > 0) {
            zoomRef.current = THREE.MathUtils.clamp(
              pinchRef.current.zoom * (pinchRef.current.distance / Math.max(distance, 1)),
              4.2,
              9.5,
            );
          }
          if (cameraRef.current) cameraRef.current.position.z = zoomRef.current;
          return;
        }
        const deltaX = gesture.dx - lastPanRef.current.x;
        const deltaY = gesture.dy - lastPanRef.current.y;
        lastPanRef.current = { x: gesture.dx, y: gesture.dy };
        model.rotation.y += deltaX * 0.009;
        model.rotation.x = THREE.MathUtils.clamp(model.rotation.x + deltaY * 0.008, -0.6, 0.6);
      },
    }),
  ).current;

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const nextSize = { width: Math.max(width, 1), height: Math.max(height, 1) };
    viewportRef.current = nextSize;
    setSize(nextSize);
  };

  const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
    setLoading(true);
    setError(false);
    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#F7FAF8');
      scene.add(new THREE.HemisphereLight('#FFFFFF', '#78998D', 2.2));
      const key = new THREE.DirectionalLight('#FFFFFF', 3);
      key.position.set(-3, 5, 4);
      scene.add(key);
      const fill = new THREE.DirectionalLight('#DDF5E8', 1.5);
      fill.position.set(3, 1, -4);
      scene.add(fill);

      const camera = new THREE.PerspectiveCamera(32, size.width / size.height, 0.1, 80);
      camera.position.set(0, 0, zoomRef.current);
      camera.lookAt(0, 0, 0);
      const renderer = new Renderer({
        gl,
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
      });
      renderer.setPixelRatio(1);
      renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight, false);
      renderer.shadowMap.enabled = false;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      const body = new THREE.Group();
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      await MeshoptDecoder.ready;

      for (const moduleId of anatomyLayers) {
        const asset = Asset.fromModule(moduleId);
        await asset.downloadAsync();
        if (!asset.localUri) throw new Error('Anatomy asset was not available locally.');
        const buffer = await loadArrayBufferAsync({
          uri: asset.localUri,
          onProgress: () => undefined,
        });
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          loader.parse(buffer, '', resolve, reject);
        });
        const layerName = asset.name;
        gltf.scene.name = layerName;
        if (layerName.startsWith('skin.')) {
          gltf.scene.traverse((node) => {
            if (node instanceof THREE.Mesh) {
              const materials = Array.isArray(node.material) ? node.material : [node.material];
              node.material = materials.map((material) => {
                const transparent = material.clone();
                transparent.transparent = true;
                transparent.opacity = 0.14;
                transparent.depthWrite = false;
                return transparent;
              });
            }
          });
        }
        body.add(gltf.scene);
      }

      const bounds = new THREE.Box3().setFromObject(body);
      const center = bounds.getCenter(new THREE.Vector3());
      const bodyHeight = Math.max(bounds.getSize(new THREE.Vector3()).y, 0.01);
      body.position.sub(center);
      body.scale.setScalar(3.1 / bodyHeight);
      body.position.y += 0.08;
      body.updateMatrixWorld(true);
      const partCenters: Partial<Record<OrganPartId, THREE.Vector3[]>> = {};
      for (const part of organParts) partCenters[part.id] = [];
      body.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        for (const part of organParts) {
          if (!anatomyNameMatches(part.id, node.name)) continue;
          const worldCenter = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
          partCenters[part.id]?.push(body.worldToLocal(worldCenter));
        }
      });
      anchorPointsRef.current = Object.fromEntries(
        Object.entries(partCenters).flatMap(([partId, points]) => {
          if (!points?.length) return [];
          const point = points.reduce((sum, next) => sum.add(next.clone()), new THREE.Vector3());
          return [[partId, point.multiplyScalar(1 / points.length)]];
        }),
      ) as Partial<Record<OrganPartId, THREE.Vector3>>;
      scene.add(body);
      modelRef.current = body;
      sceneRef.current = scene;
      cameraRef.current = camera;
      rendererRef.current = renderer;

      let frames = 0;
      const render = () => {
        const currentScene = sceneRef.current;
        const currentCamera = cameraRef.current;
        const currentRenderer = rendererRef.current;
        if (modeRef.current !== 'rotate' || !currentScene || !currentCamera || !currentRenderer)
          return;
        currentRenderer.render(currentScene, currentCamera);
        gl.endFrameEXP();
        frames += 1;
        if (frames % 6 === 0 && modelRef.current) {
          modelRef.current.updateMatrixWorld(true);
          const viewport = viewportRef.current;
          const nextAnchors: Partial<Record<OrganPartId, { x: number; y: number }>> = {};
          for (const [partId, localPoint] of Object.entries(anchorPointsRef.current)) {
            if (!localPoint) continue;
            const projected = localPoint
              .clone()
              .applyMatrix4(modelRef.current.matrixWorld)
              .project(currentCamera);
            const x = ((projected.x + 1) / 2) * viewport.width;
            const y = ((1 - projected.y) / 2) * viewport.height;
            if (projected.z >= -1 && projected.z <= 1 && x >= 0 && x <= viewport.width) {
              nextAnchors[partId as OrganPartId] = { x, y };
            }
          }
          setAnchors(nextAnchors);
        }
        requestAnimationFrame(render);
      };
      render();
      setLoading(false);
    } catch {
      setLoading(false);
      setError(true);
    }
  };

  useEffect(() => {
    const body = modelRef.current;
    if (!body) return;
    body.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const selected = anatomyNameMatches(selectedPart, node.name);
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => {
        if ('emissive' in material && material.emissive instanceof THREE.Color) {
          material.emissive.set(selected ? '#164B38' : '#000000');
          material.emissiveIntensity = selected ? 0.5 : 0;
        }
      });
    });
  }, [selectedPart, loading]);

  useEffect(
    () => () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      modelRef.current = null;
    },
    [],
  );

  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    rendererRef.current?.setSize(size.width, size.height, false);
  }, [size]);

  return (
    <View
      onLayout={onLayout}
      style={{
        height: 450,
        overflow: 'hidden',
        borderRadius: 24,
        backgroundColor: '#F7FAF8',
        borderColor: '#D9E5DF',
        borderWidth: 1,
      }}
    >
      {mode === 'cutaway' ? (
        <Image
          source={cutawayAsset}
          resizeMode="stretch"
          accessibilityRole="image"
          accessibilityLabel="Detailed anatomical cutaway illustration showing the brain, lungs, heart, digestive organs and skeleton through a translucent body."
          style={{ position: 'absolute', left: '12.5%', top: 0, width: '75%', height: '100%' }}
        />
      ) : (
        <GLView
          style={{ flex: 1 }}
          accessible
          accessibilityRole="image"
          accessibilityLabel="Interactive three-dimensional anatomy. Drag to rotate and pinch to zoom."
          onContextCreate={onContextCreate}
          {...panResponder.panHandlers}
        />
      )}
      <Svg
        pointerEvents="none"
        width={size.width}
        height={size.height}
        style={{ position: 'absolute', inset: 0 }}
      >
        {organParts.map((part) => {
          const point = visibleAnchors[part.id];
          const labelY = labelPositions[part.id];
          if (!point || labelY == null) return null;
          const side = mode === 'cutaway' ? cutawaySides[part.id] : part.side;
          const endX = side === 'left' ? 91 : size.width - 91;
          const elbowX =
            side === 'left'
              ? Math.min(point.x - 10, 123)
              : Math.max(point.x + 10, size.width - 123);
          const active = part.id === selectedPart;
          return (
            <Fragment key={part.id}>
              <Path
                d={`M${point.x},${point.y} L${elbowX},${labelY} L${endX},${labelY}`}
                fill="none"
                stroke={active ? '#0B5D45' : '#729589'}
                strokeWidth={active ? 2 : 1.2}
              />
              <Circle
                cx={point.x}
                cy={point.y}
                r={active ? 6 : 4}
                fill={active ? '#0B5D45' : '#FFFFFF'}
                stroke={active ? '#FFFFFF' : '#55766B'}
                strokeWidth={2}
              />
            </Fragment>
          );
        })}
      </Svg>
      {organParts.map((part) => {
        const point = visibleAnchors[part.id];
        const labelY = labelPositions[part.id];
        if (!point || labelY == null) return null;
        const side = mode === 'cutaway' ? cutawaySides[part.id] : part.side;
        const active = part.id === selectedPart;
        return (
          <Pressable
            key={`${part.id}-callout`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Select ${copy.parts[part.id].name}`}
            onPress={() => onSelect(part.id)}
            style={{
              position: 'absolute',
              left: side === 'left' ? 3 : size.width - 93,
              top: Math.max(4, Math.min(size.height - 46, labelY - 22)),
              width: 90,
              minHeight: 44,
              justifyContent: 'center',
              alignItems: side === 'left' ? 'flex-start' : 'flex-end',
              paddingHorizontal: 5,
              borderRadius: 12,
              backgroundColor: active ? '#0B5D45' : 'rgba(247,250,248,0.92)',
            }}
          >
            <Text
              numberOfLines={2}
              style={{
                color: active ? '#FFFFFF' : '#183C32',
                fontWeight: active ? '700' : '600',
                fontSize: 11,
                textAlign: side === 'left' ? 'left' : 'right',
              }}
            >
              {copy.parts[part.id].name}
            </Text>
          </Pressable>
        );
      })}
      {mode === 'rotate' && loading ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <ActivityIndicator color="#0B5D45" size="large" />
          <Text style={{ marginTop: 10, color: '#183C32', fontWeight: '600' }}>
            Loading 3D anatomy…
          </Text>
        </View>
      ) : null}
      {mode === 'rotate' && error ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <Text style={{ textAlign: 'center', color: '#183C32' }}>
            The 3D model could not be loaded. Select an organ from the list below to read its
            details.
          </Text>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          mode === 'cutaway' ? 'Open rotatable 3D anatomy' : 'Return to cutaway body'
        }
        onPress={() => {
          if (mode === 'cutaway') {
            setError(false);
            setLoading(true);
            setMode('rotate');
            return;
          }
          setMode('cutaway');
        }}
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          minHeight: 44,
          paddingHorizontal: 14,
          justifyContent: 'center',
          borderRadius: 22,
          backgroundColor: '#FFFFFF',
          borderColor: '#B5CBBF',
          borderWidth: 1,
        }}
      >
        <Text style={{ color: '#103D32', fontSize: 13, fontWeight: '600' }}>
          {mode === 'cutaway' ? 'Rotate in 3D' : 'Cutaway view'}
        </Text>
      </Pressable>
      {mode === 'rotate' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset 3D body rotation and zoom"
          onPress={() => {
            if (modelRef.current) modelRef.current.rotation.set(0, 0, 0);
            zoomRef.current = 6.3;
            if (cameraRef.current) cameraRef.current.position.z = 6.3;
          }}
          style={{
            position: 'absolute',
            top: 64,
            right: 12,
            minHeight: 44,
            paddingHorizontal: 14,
            justifyContent: 'center',
            borderRadius: 22,
            backgroundColor: '#FFFFFF',
            borderColor: '#B5CBBF',
            borderWidth: 1,
          }}
        >
          <Text style={{ color: '#103D32', fontSize: 13, fontWeight: '600' }}>Reset view</Text>
        </Pressable>
      ) : null}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 12, left: 12 }}>
        <Text style={{ color: '#46675A', fontSize: 12 }}>
          {mode === 'cutaway'
            ? 'Tap a callout to explore an organ'
            : 'Drag to rotate · pinch to zoom'}
        </Text>
      </View>
    </View>
  );
}
