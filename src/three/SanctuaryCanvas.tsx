import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SPECIES_LIST } from '../data/species';
import { buildSanctuaryAnimals } from './animals';
import { createProceduralTextureSet } from './proceduralTextures';
import { createSkyAndLighting } from './skyAndLighting';
import { buildSanctuaryEnvironment, getGroundHeight } from './terrain';

export interface SanctuaryCanvasHandle {
  captureScreenshot: () => string | null;
  focusOverview: () => void;
  nudgeCamera: (panX: number, panZ: number, zoomDelta: number) => void;
}

interface SanctuaryCanvasProps {
  selectedSpeciesId: string | null;
  hoveredSpeciesId: string | null;
  timeOfDay: number;
  targetFov: number;
  reducedMotion: boolean;
  onSelectSpecies: (id: string) => void;
  onHoverSpecies: (id: string | null) => void;
}

const OVERVIEW_POS = new THREE.Vector3(0, 30, 68);
const OVERVIEW_TARGET = new THREE.Vector3(0, 2, -4);

// Pre-allocated scratch math objects (zero GC inside animation loop)
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const SanctuaryCanvas = forwardRef<SanctuaryCanvasHandle, SanctuaryCanvasProps>(
  function SanctuaryCanvas(
    {
      selectedSpeciesId,
      hoveredSpeciesId,
      timeOfDay,
      targetFov,
      reducedMotion,
      onSelectSpecies,
      onHoverSpecies,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglError, setWebglError] = useState<string | null>(null);

    // Mutable refs so React UI updates never re-initialize the WebGL scene
    const stateRef = useRef({
      selectedSpeciesId,
      hoveredSpeciesId,
      timeOfDay,
      targetFov,
      reducedMotion,
      onSelectSpecies,
      onHoverSpecies,
    });
    stateRef.current = {
      selectedSpeciesId,
      hoveredSpeciesId,
      timeOfDay,
      targetFov,
      reducedMotion,
      onSelectSpecies,
      onHoverSpecies,
    };

    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const glideRef = useRef({
      active: false,
      targetPos: OVERVIEW_POS.clone(),
      targetLookAt: OVERVIEW_TARGET.clone(),
    });

    const triggerGlideToSpecies = (speciesId: string | null) => {
      if (!speciesId) {
        glideRef.current.targetPos.copy(OVERVIEW_POS);
        glideRef.current.targetLookAt.copy(OVERVIEW_TARGET);
        glideRef.current.active = true;
        return;
      }
      const sp = SPECIES_LIST.find((s) => s.id === speciesId);
      if (!sp) return;
      const [wx, wz] = sp.position;
      const gy = getGroundHeight(wx, wz);
      const baseY = sp.id === 'lion' ? gy + 0.55 : gy;
      glideRef.current.targetLookAt.set(wx, baseY + sp.lookAtHeight, wz);
      glideRef.current.targetPos.set(
        wx + sp.cameraOffset[0],
        baseY + sp.cameraOffset[1],
        wz + sp.cameraOffset[2]
      );
      glideRef.current.active = true;
    };

    useEffect(() => {
      triggerGlideToSpecies(selectedSpeciesId);
    }, [selectedSpeciesId]);

    useImperativeHandle(ref, () => ({
      captureScreenshot: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        if (!renderer || !scene || !camera) return null;
        // Render synchronously immediately before reading the drawing buffer
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      focusOverview: () => {
        triggerGlideToSpecies(null);
      },
      nudgeCamera: (panX: number, panZ: number, zoomDelta: number) => {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!camera || !controls) return;
        glideRef.current.active = false;

        camera.getWorldDirection(_fwd);
        _fwd.y = 0;
        if (_fwd.lengthSq() > 0.0001) _fwd.normalize();
        _right.crossVectors(_fwd, camera.up).normalize();

        if (panX !== 0 || panZ !== 0) {
          camera.position.addScaledVector(_right, panX);
          controls.target.addScaledVector(_right, panX);
          camera.position.addScaledVector(_fwd, panZ);
          controls.target.addScaledVector(_fwd, panZ);
        }
        if (zoomDelta !== 0) {
          _desiredCamPos.copy(camera.position).sub(controls.target);
          const currentDist = _desiredCamPos.length();
          const nextDist = THREE.MathUtils.clamp(currentDist + zoomDelta, 5, 115);
          _desiredCamPos.setLength(nextDist);
          camera.position.copy(controls.target).add(_desiredCamPos);
        }
        controls.update();
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglError('WebGL2 rendering is unavailable in this browser.');
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const initW = container.clientWidth || window.innerWidth;
      const initH = container.clientHeight || window.innerHeight;
      renderer.setSize(initW, initH);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.setAttribute(
        'aria-label',
        'Interactive 3D Acacia Valley Wildlife Sanctuary viewport. Drag to orbit, scroll to zoom, or select a species from the navigation sidebar.'
      );
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.25, 420);
      camera.position.copy(OVERVIEW_POS);
      cameraRef.current = camera;

      // Studio-grade environment reflection via PMREMGenerator + RoomEnvironment
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmremGenerator.dispose();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(OVERVIEW_TARGET);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI / 2 - 0.04;
      controls.minPolarAngle = 0.12;
      controls.minDistance = 4.2;
      controls.maxDistance = 120;
      controls.panSpeed = 0.85;
      controlsRef.current = controls;

      // Cancel scripted glide immediately if the user takes manual control
      const onControlStart = () => {
        glideRef.current.active = false;
      };
      controls.addEventListener('start', onControlStart);

      // Build procedural textures, terrain, animals, and day-night sky
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures = createProceduralTextureSet(maxAniso);
      const environment = buildSanctuaryEnvironment(textures, isSoftwareGl);
      scene.add(environment.group);

      const animals = buildSanctuaryAnimals(textures);
      scene.add(animals.group);

      const skyAndLighting = createSkyAndLighting(scene, isSoftwareGl);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting on dedicated layer 1 (hit proxies only)
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointer = new THREE.Vector2();
      let pointerDownX = 0;
      let pointerDownY = 0;
      let lastHoverCheck = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (ev: PointerEvent) => {
        pointerDownX = ev.clientX;
        pointerDownY = ev.clientY;
      };

      const onPointerUp = (ev: PointerEvent) => {
        // Ignore drags (orbiting) vs crisp clicks
        if (Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY) > 6) return;
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(animals.hitProxies, false);
        if (hits.length > 0) {
          const speciesId = hits[0].object.userData.speciesId as string | undefined;
          if (speciesId) {
            stateRef.current.onSelectSpecies(speciesId);
          }
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverCheck < 50) return;
        lastHoverCheck = now;

        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(animals.hitProxies, false);
        if (hits.length > 0) {
          const id = hits[0].object.userData.speciesId as string;
          renderer.domElement.style.cursor = 'pointer';
          if (stateRef.current.hoveredSpeciesId !== id) {
            stateRef.current.onHoverSpecies(id);
          }
        } else {
          renderer.domElement.style.cursor = 'grab';
          if (stateRef.current.hoveredSpeciesId !== null) {
            stateRef.current.onHoverSpecies(null);
          }
        }
      };

      const onContextLost = (ev: Event) => {
        ev.preventDefault();
        setWebglError('3D graphics context was interrupted. Attempting recovery…');
      };
      const onContextRestored = () => {
        setWebglError(null);
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // Responsive ResizeObserver
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width <= 0 || height <= 0) continue;
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      });
      resizeObserver.observe(container);

      // Continuous simulation loop with Software-WebGL afterDraw pacing
      let frameId = 0;
      let disposed = false;
      const clock = new THREE.Clock();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function tick() {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.getElapsedTime();
        const {
          timeOfDay: tod,
          targetFov: fovTarget,
          reducedMotion: reduce,
          selectedSpeciesId: selId,
          hoveredSpeciesId: hovId,
        } = stateRef.current;

        // Smooth camera preset glide via exponential damping
        if (glideRef.current.active) {
          const lambda = reduce ? 16 : 4.6;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            glideRef.current.targetPos.x,
            lambda,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            glideRef.current.targetPos.y,
            lambda,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            glideRef.current.targetPos.z,
            lambda,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            glideRef.current.targetLookAt.x,
            lambda,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            glideRef.current.targetLookAt.y,
            lambda,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            glideRef.current.targetLookAt.z,
            lambda,
            dt
          );

          if (
            camera.position.distanceToSquared(glideRef.current.targetPos) < 0.015 &&
            controls.target.distanceToSquared(glideRef.current.targetLookAt) < 0.015
          ) {
            glideRef.current.active = false;
          }
        }

        // Smooth focal length (FOV) damping for Photo Mode zoom
        if (Math.abs(camera.fov - fovTarget) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, fovTarget, 8, dt);
          camera.updateProjectionMatrix();
        }

        // Clamp camera above ground so user never clips beneath terrain
        const minCamY = getGroundHeight(camera.position.x, camera.position.z) + 1.1;
        if (camera.position.y < minCamY) {
          camera.position.y = minCamY;
        }

        controls.update();
        skyAndLighting.update(
          tod,
          elapsed,
          environment.lanternLights,
          environment.lanternBulbs
        );
        environment.updateWater(reduce ? 0 : elapsed);
        animals.setHighlighted(selId, hovId);
        animals.animate(elapsed, tod, reduce);

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      }

      if (isSoftwareGl) {
        renderer.render(scene, camera);
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', onControlStart);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

        controls.dispose();
        skyAndLighting.dispose();
        animals.dispose();
        environment.dispose();
        textures.dispose();
        envTarget.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div className="relative w-full h-full bg-[#0e1311]">
        <div ref={mountRef} className="w-full h-full" />
        {webglError && (
          <div
            role="alert"
            className="absolute inset-0 flex items-center justify-center bg-[#0e1311]/95 p-8 text-center"
          >
            <div className="max-w-md rounded-xl border border-white/15 bg-[#151c19] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f4f7f5]">
                3D Sanctuary Viewport Notice
              </h2>
              <p className="mt-2 text-sm text-[#b9c7bf]">{webglError}</p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
