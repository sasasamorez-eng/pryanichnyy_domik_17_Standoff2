import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import { gunzipSync, strFromU8 } from "fflate";

type HouseAssets = {
  model: string;
  modelGzipBase64?: string;
  texture: string;
  hero: string;
  detail: string;
  night: string;
  winterFacade: string;
  winterDetail: string;
  frontFacade: string;
  frontFacadeThumb: string;
  backFacade: string;
  backFacadeThumb: string;
  leftFacade: string;
  leftFacadeThumb: string;
  rightFacade: string;
  rightFacadeThumb: string;
  siteTop: string;
  siteTopThumb: string;
  pointCloud: string;
  flightOrbit: string;
  flightOrbitPoster: string;
  flightOverview: string;
  flightOverviewPoster: string;
};

type GalleryItem = {
  src: string;
  title: string;
  caption: string;
  code: string;
  survey?: boolean;
  thumb?: string;
  marker?: string;
};

declare global {
  interface Window {
    __HOUSE_ASSETS__?: Partial<HouseAssets>;
  }
}

const ASSET_BASE = import.meta.env.BASE_URL;

const DEFAULT_ASSETS: HouseAssets = {
  model: `${ASSET_BASE}assets/model/house.obj`,
  texture: `${ASSET_BASE}assets/textures/house-texture.png`,
  hero: `${ASSET_BASE}assets/images/hero.webp`,
  detail: `${ASSET_BASE}assets/images/detail-carving.webp`,
  night: `${ASSET_BASE}assets/images/night.webp`,
  winterFacade: `${ASSET_BASE}assets/images/winter-facade.webp`,
  winterDetail: `${ASSET_BASE}assets/images/winter-detail.webp`,
  frontFacade: `${ASSET_BASE}assets/gallery/facade-front.webp`,
  frontFacadeThumb: `${ASSET_BASE}assets/gallery/facade-front-thumb.webp`,
  backFacade: `${ASSET_BASE}assets/gallery/facade-back.webp`,
  backFacadeThumb: `${ASSET_BASE}assets/gallery/facade-back-thumb.webp`,
  leftFacade: `${ASSET_BASE}assets/gallery/facade-left.webp`,
  leftFacadeThumb: `${ASSET_BASE}assets/gallery/facade-left-thumb.webp`,
  rightFacade: `${ASSET_BASE}assets/gallery/facade-right.webp`,
  rightFacadeThumb: `${ASSET_BASE}assets/gallery/facade-right-thumb.webp`,
  siteTop: `${ASSET_BASE}assets/gallery/site-top.webp`,
  siteTopThumb: `${ASSET_BASE}assets/gallery/site-top-thumb.webp`,
  pointCloud: `${ASSET_BASE}assets/pointcloud/house-cloud.ply`,
  flightOrbit: `${ASSET_BASE}assets/video/flight-orbit.mp4`,
  flightOrbitPoster: `${ASSET_BASE}assets/video/flight-orbit-poster.webp`,
  flightOverview: `${ASSET_BASE}assets/video/flight-overview.mp4`,
  flightOverviewPoster: `${ASSET_BASE}assets/video/flight-overview-poster.webp`,
};

const NAV_ITEMS = [
  { id: "object", number: "01", label: "Объект" },
  { id: "model", number: "02", label: "3D-модель" },
  { id: "cloud", number: "03", label: "Облако точек" },
  { id: "story", number: "04", label: "История" },
  { id: "details", number: "05", label: "Фотоальбом" },
  { id: "flight", number: "06", label: "Видеопролёты" },
  { id: "team", number: "07", label: "Команда" },
] as const;

const STORY_ITEMS = [
  {
    tag: "II половина XIX века",
    title: "Дом появляется в исторической застройке",
    text: "Одноэтажный деревянный объём на кирпичном полуподвале становится частью городской среды Нижнего Новгорода.",
  },
  {
    tag: "М. М. Миронова",
    title: "Первоначальная владелица",
    text: "История объекта связана с мещанкой М. М. Мироновой — её имя сохранилось в современном названии памятника.",
  },
  {
    tag: "М. А. Антонов",
    title: "Новый этап истории",
    text: "Позднее дом принадлежал почётному гражданину М. А. Антонову, чьё имя также закрепилось за объектом.",
  },
  {
    tag: "Сегодня",
    title: "Архитектура сохранена в цифре",
    text: "Фотограмметрия позволяет зафиксировать форму, фактуру дерева и ажурную резьбу, а затем изучать их прямо в браузере.",
  },
];

type IconName =
  | "home"
  | "cube"
  | "cloud"
  | "clock"
  | "image"
  | "scan"
  | "users"
  | "arrow"
  | "play"
  | "pause"
  | "wire"
  | "texture"
  | "reset"
  | "fullscreen"
  | "close"
  | "chevron"
  | "download"
  | "pin";

type NavigationItem = (typeof NAV_ITEMS)[number];
type NavigateHandler = (event: React.MouseEvent<HTMLAnchorElement>, item: NavigationItem) => void;

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M9 20v-6h6v6" /></>,
    cube: <><path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 7 9 5 9-5" /><path d="M12 12v10" /><path d="m3 7v10l9 5 9-5V7" /></>,
    cloud: <><circle cx="8" cy="9" r="1" /><circle cx="15.5" cy="7" r="1" /><circle cx="12" cy="13" r="1" /><circle cx="5" cy="15.5" r="1" /><circle cx="18.5" cy="16" r="1" /><path d="m8.8 9.7 2.4 2.5M14.7 7.8l-2 4.2M6 15l5-1.6M13 13.4l4.5 2" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="m4 17 5-5 4 4 2-2 5 4" /></>,
    scan: <><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /><path d="M7 12h10" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
    arrow: <><path d="M5 12h14" /><path d="m14 7 5 5-5 5" /></>,
    play: <path d="m9 7 8 5-8 5V7Z" />,
    pause: <><path d="M9 8v8" /><path d="M15 8v8" /></>,
    wire: <><path d="m12 3 8 5-8 5-8-5 8-5Z" /><path d="m4 12 8 5 8-5" /><path d="m4 16 8 5 8-5" /></>,
    texture: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M9 3v18M15 3v18M3 15h18" /></>,
    reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v6h6" /></>,
    fullscreen: <><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" /></>,
    close: <><path d="m6 6 12 12" /><path d="M18 6 6 18" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function useHouseAssets() {
  return useMemo<HouseAssets>(() => {
    if (typeof window === "undefined") return DEFAULT_ASSETS;
    return { ...DEFAULT_ASSETS, ...window.__HOUSE_ASSETS__ };
  }, []);
}

function decodeBase64(value: string) {
  const binary = window.atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function loadModelText(
  assets: HouseAssets,
  onProgress: (value: number) => void,
) {
  if (assets.modelGzipBase64) {
    onProgress(18);
    await new Promise((resolve) => window.setTimeout(resolve, 24));
    const unpacked = gunzipSync(decodeBase64(assets.modelGzipBase64));
    onProgress(58);
    return strFromU8(unpacked);
  }

  const response = await fetch(assets.model);
  if (!response.ok) throw new Error("Не удалось загрузить геометрию модели");
  const total = Number(response.headers.get("content-length")) || 0;

  if (!response.body || !total) {
    onProgress(52);
    return response.text();
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(Math.min(68, 8 + Math.round((received / total) * 60)));
  }

  const merged = new Uint8Array(received);
  let offset = 0;
  chunks.forEach((chunk) => {
    merged.set(chunk, offset);
    offset += chunk.length;
  });
  return new TextDecoder().decode(merged);
}

function ModelViewer({ assets }: { assets: HouseAssets }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    model?: THREE.Group;
    texture?: THREE.Texture;
    reset: () => void;
    screenshot: () => void;
  } | null>(null);
  const [progress, setProgress] = useState(4);
  const [phase, setPhase] = useState("Загружаем цифровой слепок");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [textured, setTextured] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let animationFrame = 0;
    let cancelled = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAutoRotate(!reduceMotion);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      window.queueMicrotask(() => {
        setError("В этом браузере недоступен WebGL — откройте файл в актуальном Chrome, Edge или Firefox.");
      });
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label", "Интерактивная 3D-модель дома");
    renderer.domElement.setAttribute("role", "img");
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090b0a, 0.026);

    const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.05, 200);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 6;
    controls.maxDistance = 30;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.72;

    const homeCameraPosition = new THREE.Vector3(9.6, 6.8, 11.8);
    const homeTarget = new THREE.Vector3(0, 2.35, 0);
    const reset = () => {
      camera.position.copy(homeCameraPosition);
      controls.target.copy(homeTarget);
      controls.update();
    };
    reset();

    const hemiLight = new THREE.HemisphereLight(0xdde5dc, 0x16120c, 2.6);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe2b2, 4.4);
    keyLight.position.set(12, 18, 11);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 70;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x82998d, 3.2);
    rimLight.position.set(-14, 10, -8);
    scene.add(rimLight);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(15, 96),
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.34 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.03;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(28, 28, 0x7e6748, 0x292823);
    const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMaterials.forEach((material) => {
      material.transparent = true;
      material.opacity = 0.16;
      material.depthWrite = false;
    });
    grid.position.y = 0.01;
    scene.add(grid);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(9.4, 9.46, 128),
      new THREE.MeshBasicMaterial({ color: 0xb78a4f, transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    scene.add(ring);

    const screenshot = () => {
      renderer.render(scene, camera);
      const link = document.createElement("a");
      link.download = "pryanichnyy-domik-17-3d.png";
      link.href = renderer.domElement.toDataURL("image/png");
      link.click();
    };

    viewerRef.current = { renderer, scene, camera, controls, reset, screenshot };

    const resizeObserver = new ResizeObserver(() => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });
    resizeObserver.observe(mount);

    const render = () => {
      animationFrame = window.requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    Promise.all([
      loadModelText(assets, setProgress),
      new THREE.TextureLoader().loadAsync(assets.texture),
    ])
      .then(([modelText, texture]) => {
        if (cancelled) {
          texture.dispose();
          return;
        }
        setPhase("Собираем поверхность");
        setProgress(76);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        const object = new OBJLoader().parse(modelText);
        const material = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.82,
          metalness: 0,
          side: THREE.DoubleSide,
        });

        object.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.material = material;
            child.castShadow = true;
            child.receiveShadow = true;
            child.geometry.computeVertexNormals();
          }
        });

        const sourceBounds = new THREE.Box3().setFromObject(object);
        const sourceSize = sourceBounds.getSize(new THREE.Vector3());
        object.scale.setScalar(16 / Math.max(sourceSize.x, sourceSize.y, sourceSize.z));
        object.rotation.y = -0.18;

        const fittedBounds = new THREE.Box3().setFromObject(object);
        object.position.y -= fittedBounds.min.y;
        scene.add(object);

        // The supplied Blender file stores the intended orbit pivot at the
        // vertex centroid. Keep that origin instead of re-centering the scan
        // by its asymmetric bounding box.
        homeTarget.set(0, object.position.y + 0.15, 0);
        reset();

        viewerRef.current = {
          renderer,
          scene,
          camera,
          controls,
          model: object,
          texture,
          reset,
          screenshot,
        };

        setProgress(100);
        setPhase("Модель готова");
        window.setTimeout(() => setReady(true), 360);
      })
      .catch((caught: unknown) => {
        const message = caught instanceof Error ? caught.message : "Неизвестная ошибка";
        setError(`Модель не загрузилась: ${message}`);
      });

    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === mount.closest(".model-stage"));
    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      controls.dispose();
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      viewerRef.current = null;
    };
  }, [assets]);

  const updateMaterials = (nextWireframe: boolean, nextTextured: boolean) => {
    const viewer = viewerRef.current;
    if (!viewer?.model) return;
    viewer.model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        if (material instanceof THREE.MeshStandardMaterial) {
          material.wireframe = nextWireframe;
          material.map = nextTextured ? viewer.texture ?? null : null;
          material.color.set(nextTextured ? 0xffffff : 0xc6a575);
          material.needsUpdate = true;
        }
      });
    });
  };

  const toggleAutoRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    if (viewerRef.current) viewerRef.current.controls.autoRotate = next;
  };

  const toggleWireframe = () => {
    const next = !wireframe;
    setWireframe(next);
    updateMaterials(next, textured);
  };

  const toggleTexture = () => {
    const next = !textured;
    setTextured(next);
    updateMaterials(wireframe, next);
  };

  const toggleFullscreen = async () => {
    const stage = mountRef.current?.closest(".model-stage") as HTMLElement | null;
    if (!stage) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  };

  return (
    <div className="model-stage reveal" data-cursor="view">
      <div className="model-stage__ambient" aria-hidden="true" />
      <div className="model-stage__corner model-stage__corner--tl" aria-hidden="true" />
      <div className="model-stage__corner model-stage__corner--br" aria-hidden="true" />
      <div className="cursor-dot cursor-dot--fullscreen" aria-hidden="true" />
      <div className="cursor-ring cursor-ring--fullscreen" aria-hidden="true"><span>360°</span></div>

      <div className="model-toolbar" aria-label="Управление 3D-моделью">
        <button type="button" onClick={toggleAutoRotate} className={autoRotate ? "is-active" : ""} disabled={!ready} title="Автоматическое вращение">
          <Icon name={autoRotate ? "pause" : "play"} />
          <span>{autoRotate ? "Пауза" : "Обзор"}</span>
        </button>
        <button type="button" onClick={toggleWireframe} className={wireframe ? "is-active" : ""} disabled={!ready} title="Каркасная сетка">
          <Icon name="wire" />
          <span>Сетка</span>
        </button>
        <button type="button" onClick={toggleTexture} className={!textured ? "is-active" : ""} disabled={!ready} title="Показать или скрыть текстуру">
          <Icon name="texture" />
          <span>Текстура</span>
        </button>
        <button type="button" onClick={() => viewerRef.current?.reset()} disabled={!ready} title="Вернуть исходный ракурс">
          <Icon name="reset" />
          <span>Сброс</span>
        </button>
        <button type="button" onClick={toggleFullscreen} disabled={!ready} title="Полноэкранный режим">
          <Icon name="fullscreen" />
          <span>{fullscreen ? "Свернуть" : "На весь экран"}</span>
        </button>
      </div>

      <div className="model-canvas" ref={mountRef} />

      {!ready && !error && (
        <div className="model-loader" aria-live="polite">
          <div className="model-loader__glyph" aria-hidden="true"><Icon name="cube" size={32} /></div>
          <span>Цифровая модель</span>
          <strong>{phase}</strong>
          <div className="model-loader__track"><i style={{ width: `${progress}%` }} /></div>
          <small>{progress}%</small>
        </div>
      )}

      {error && (
        <div className="model-error" role="alert">
          <Icon name="cube" size={30} />
          <strong>3D-просмотр недоступен</strong>
          <p>{error}</p>
        </div>
      )}

      <div className="model-instruction">
        <span className="model-instruction__mouse" aria-hidden="true" />
        <span><strong>Тяните</strong> для вращения · <strong>колесо</strong> для масштаба</span>
      </div>

      <div className="model-stage__readout" aria-hidden="true">
        <span>OBJ / UV MAP</span>
        <span>85 504 VTX</span>
        <span>170 066 POLY</span>
      </div>

      <button className="model-screenshot" type="button" onClick={() => viewerRef.current?.screenshot()} disabled={!ready} title="Сохранить текущий ракурс">
        <Icon name="download" />
        <span>Сохранить ракурс</span>
      </button>
    </div>
  );
}

function PointCloudViewer({ assets }: { assets: HouseAssets }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    points?: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
    reset: () => void;
  } | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [progress, setProgress] = useState(2);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [autoRotate, setAutoRotate] = useState(true);
  const [colored, setColored] = useState(true);
  const [pointSizeIndex, setPointSizeIndex] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, { rootMargin: "500px 0px" });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !shouldLoad) return;

    let animationFrame = 0;
    let cancelled = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAutoRotate(!reduceMotion);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      window.queueMicrotask(() => setError("В этом браузере недоступен WebGL."));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-label", "Интерактивное облако точек дома");
    renderer.domElement.setAttribute("role", "img");
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070908, 0.028);
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.03, 180);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 5;
    controls.maxDistance = 42;
    controls.minPolarAngle = Math.PI * 0.08;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.55;

    const homeCameraPosition = new THREE.Vector3(12.8, 8.7, 14.5);
    const homeTarget = new THREE.Vector3(0, 3.2, 0);
    const reset = () => {
      camera.position.copy(homeCameraPosition);
      controls.target.copy(homeTarget);
      controls.update();
    };
    reset();

    const grid = new THREE.GridHelper(26, 26, 0xa98358, 0x252a26);
    const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMaterials.forEach((material) => {
      material.transparent = true;
      material.opacity = 0.18;
      material.depthWrite = false;
    });
    scene.add(grid);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(8.7, 8.74, 128),
      new THREE.MeshBasicMaterial({ color: 0xd2a66d, transparent: true, opacity: 0.19, side: THREE.DoubleSide }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.015;
    scene.add(halo);

    viewerRef.current = { renderer, scene, camera, controls, reset };
    const resizeObserver = new ResizeObserver(() => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });
    resizeObserver.observe(mount);

    const render = () => {
      animationFrame = window.requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    const loader = new PLYLoader();
    loader.load(
      assets.pointCloud,
      (geometry) => {
        if (cancelled) {
          geometry.dispose();
          return;
        }
        geometry.computeBoundingBox();
        const bounds = geometry.boundingBox;
        if (!bounds) throw new Error("Не удалось определить границы облака точек");
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        geometry.translate(-center.x, -bounds.min.y, -center.z);

        const material = new THREE.PointsMaterial({
          size: 0.06,
          sizeAttenuation: true,
          vertexColors: geometry.hasAttribute("color"),
          color: 0xe7c89b,
          transparent: true,
          opacity: 0.96,
        });
        const points = new THREE.Points(geometry, material);
        const scale = 18 / Math.max(size.x, size.y, size.z);
        points.scale.setScalar(scale);
        points.rotation.y = -0.16;
        scene.add(points);

        homeTarget.set(0, Math.max(2.3, size.y * scale * 0.42), 0);
        reset();
        viewerRef.current = { renderer, scene, camera, controls, points, reset };
        setProgress(100);
        window.setTimeout(() => setReady(true), 260);
      },
      (event) => {
        if (event.lengthComputable && event.total > 0) {
          setProgress(Math.min(96, Math.round((event.loaded / event.total) * 96)));
        } else {
          setProgress((value) => Math.min(88, value + 4));
        }
      },
      (caught) => {
        const message = caught instanceof Error ? caught.message : "неизвестная ошибка";
        setError(`Облако точек не загрузилось: ${message}`);
      },
    );

    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      controls.dispose();
      scene.traverse((child) => {
        if (child instanceof THREE.Points || child instanceof THREE.Mesh) {
          child.geometry.dispose();
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      viewerRef.current = null;
    };
  }, [assets.pointCloud, shouldLoad]);

  const toggleAutoRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    if (viewerRef.current) viewerRef.current.controls.autoRotate = next;
  };

  const toggleColor = () => {
    const next = !colored;
    setColored(next);
    const material = viewerRef.current?.points?.material;
    if (!material) return;
    material.vertexColors = next;
    material.color.set(next ? 0xffffff : 0xe7c89b);
    material.needsUpdate = true;
  };

  const cyclePointSize = () => {
    const sizes = [0.035, 0.06, 0.095];
    const next = (pointSizeIndex + 1) % sizes.length;
    setPointSizeIndex(next);
    const material = viewerRef.current?.points?.material;
    if (material) material.size = sizes[next];
  };

  const toggleFullscreen = async () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  };

  return (
    <div ref={stageRef} className="model-stage cloud-stage reveal" data-cursor="view">
      <div className="model-stage__ambient" aria-hidden="true" />
      <div className="model-stage__corner model-stage__corner--tl" aria-hidden="true" />
      <div className="model-stage__corner model-stage__corner--br" aria-hidden="true" />
      <div className="cursor-dot cursor-dot--fullscreen" aria-hidden="true" />
      <div className="cursor-ring cursor-ring--fullscreen" aria-hidden="true"><span>360°</span></div>

      <div className="model-toolbar" aria-label="Управление облаком точек">
        <button type="button" onClick={toggleAutoRotate} className={autoRotate ? "is-active" : ""} disabled={!ready} title="Автоматическое вращение">
          <Icon name={autoRotate ? "pause" : "play"} /><span>{autoRotate ? "Пауза" : "Обзор"}</span>
        </button>
        <button type="button" onClick={toggleColor} className={!colored ? "is-active" : ""} disabled={!ready} title="Переключить цвет точек">
          <Icon name="texture" /><span>Цвет</span>
        </button>
        <button type="button" onClick={cyclePointSize} disabled={!ready} title="Изменить размер точек">
          <Icon name="cloud" /><span>Размер</span>
        </button>
        <button type="button" onClick={() => viewerRef.current?.reset()} disabled={!ready} title="Вернуть исходный ракурс">
          <Icon name="reset" /><span>Сброс</span>
        </button>
        <button type="button" onClick={toggleFullscreen} disabled={!ready} title="Полноэкранный режим">
          <Icon name="fullscreen" /><span>{fullscreen ? "Свернуть" : "На весь экран"}</span>
        </button>
      </div>

      <div className="model-canvas cloud-canvas" ref={mountRef} />

      {!ready && !error && (
        <div className="model-loader" aria-live="polite">
          <div className="model-loader__glyph" aria-hidden="true"><Icon name="cloud" size={32} /></div>
          <span>Photogrammetry cloud</span>
          <strong>{shouldLoad ? "Загружаем точки" : "Ожидаем просмотра"}</strong>
          <div className="model-loader__track"><i style={{ width: `${progress}%` }} /></div>
          <small>{progress}%</small>
        </div>
      )}

      {error && (
        <div className="model-error" role="alert">
          <Icon name="cloud" size={30} />
          <strong>Облако точек недоступно</strong>
          <p>{error}</p>
        </div>
      )}

      <div className="model-instruction">
        <span className="model-instruction__mouse" aria-hidden="true" />
        <span><strong>Тяните</strong> для вращения · <strong>колесо</strong> для масштаба</span>
      </div>
      <div className="model-stage__readout" aria-hidden="true">
        <span>BINARY PLY</span><span>675 918 PTS</span><span>WEB SAMPLE</span>
      </div>
    </div>
  );
}

function FlightVideoCard({
  number,
  title,
  description,
  src,
  poster,
}: {
  number: string;
  title: string;
  description: string;
  src: string;
  poster: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) await video.play();
    else video.pause();
  };

  return (
    <article className={`flight-card reveal${playing ? " is-playing" : ""}`} data-cursor="view">
      <div className="flight-card__media">
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          controls
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          aria-label={`${title}. ${description}`}
        />
        <div className="flight-card__topline" aria-hidden="true"><span>FLIGHT / {number}</span><span>00:20 · 30 FPS</span></div>
        {!playing && (
          <button className="flight-card__play" type="button" onClick={togglePlayback} aria-label={`Воспроизвести: ${title}`}>
            <Icon name="play" size={24} />
          </button>
        )}
      </div>
      <div className="flight-card__copy">
        <span>{number}</span>
        <div><h3>{title}</h3><p>{description}</p></div>
        <button type="button" onClick={togglePlayback} aria-label={playing ? `Поставить на паузу: ${title}` : `Воспроизвести: ${title}`}>
          <Icon name={playing ? "pause" : "play"} />
        </button>
      </div>
    </article>
  );
}

function SideNavigation({ active, onNavigate }: { active: string; onNavigate: NavigateHandler }) {
  const icons: IconName[] = ["home", "cube", "cloud", "clock", "image", "play", "users"];
  return (
    <aside className="side-nav glass-panel" aria-label="Разделы проекта">
      <nav>
        {NAV_ITEMS.map((item, index) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={active === item.id ? "is-active" : ""}
            aria-current={active === item.id ? "location" : undefined}
            aria-label={`${item.number} — ${item.label}`}
            onClick={(event) => onNavigate(event, item)}
          >
            <span className="side-nav__icon"><Icon name={icons[index]} size={19} /></span>
            <span className="side-nav__tooltip" aria-hidden="true">
              <small>{item.number}</small>
              <strong>{item.label}</strong>
            </span>
          </a>
        ))}
      </nav>
    </aside>
  );
}

function MobileNavigation({ active, onNavigate }: { active: string; onNavigate: NavigateHandler }) {
  const icons: IconName[] = ["home", "cube", "cloud", "clock", "image", "play", "users"];
  return (
    <nav className="mobile-nav glass-panel" aria-label="Разделы проекта">
      {NAV_ITEMS.map((item, index) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={active === item.id ? "is-active" : ""}
          aria-label={item.label}
          onClick={(event) => onNavigate(event, item)}
        >
          <Icon name={icons[index]} size={18} />
          <span>{item.number}</span>
        </a>
      ))}
    </nav>
  );
}

export default function HouseExperience() {
  const assets = useHouseAssets();
  const [activeSection, setActiveSection] = useState("object");
  const [sectionTransition, setSectionTransition] = useState<NavigationItem | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const gallery = useMemo<GalleryItem[]>(() => [
    { src: assets.detail, title: "Резной фриз", caption: "Ажурная композиция главного фасада", code: "DET / 01" },
    { src: assets.night, title: "Вечерний облик", caption: "Подсветка подчёркивает силуэт и ритм резьбы", code: "DET / 02" },
    { src: assets.winterFacade, title: "Зимний фасад", caption: "Контраст тёплого дерева и белых наличников", code: "DET / 03" },
    { src: assets.winterDetail, title: "Деревянный декор", caption: "Фрагмент кровли в зимнем городском пейзаже", code: "DET / 04" },
    { src: assets.frontFacade, thumb: assets.frontFacadeThumb, title: "Главный фасад", caption: "Ортофотография · 7 594 × 8 780 px", code: "ELEV / 01", marker: "ГЛАВНЫЙ ФАСАД", survey: true },
    { src: assets.backFacade, thumb: assets.backFacadeThumb, title: "Задний фасад", caption: "Ортофотография · 8 003 × 8 603 px", code: "ELEV / 02", marker: "ЗАДНИЙ ФАСАД", survey: true },
    { src: assets.leftFacade, thumb: assets.leftFacadeThumb, title: "Левый фасад", caption: "Ортофотография · 12 583 × 7 199 px", code: "ELEV / 03", marker: "ЛЕВЫЙ ФАСАД", survey: true },
    { src: assets.rightFacade, thumb: assets.rightFacadeThumb, title: "Правый фасад", caption: "Ортофотография · 12 628 × 8 765 px", code: "ELEV / 04", marker: "ПРАВЫЙ ФАСАД", survey: true },
    { src: assets.siteTop, thumb: assets.siteTopThumb, title: "Вид сверху", caption: "Ортофотография кровли и контура объекта · 7 863 × 12 600 px", code: "PLAN / 01", marker: "ПЛАН · ВИД СВЕРХУ", survey: true },
  ], [assets]);
  const detailGallery = gallery.filter((item) => !item.survey);
  const surveyGallery = gallery.filter((item) => item.survey);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible?.target.id) setActiveSection(visible.target.id);
    }, { rootMargin: "-28% 0px -58% 0px", threshold: [0.01, 0.2, 0.45] });
    sections.forEach((section) => observer.observe(section));

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

    const setProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const value = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      document.documentElement.style.setProperty("--scroll-progress", String(value));
    };
    setProgress();
    window.addEventListener("scroll", setProgress, { passive: true });

    return () => {
      observer.disconnect();
      revealObserver.disconnect();
      window.removeEventListener("scroll", setProgress);
    };
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer || reduceMotion) return;

    const dots = Array.from(document.querySelectorAll<HTMLElement>(".cursor-dot"));
    const rings = Array.from(document.querySelectorAll<HTMLElement>(".cursor-ring"));
    if (!dots.length || !rings.length) return;

    document.documentElement.classList.add("has-custom-cursor");
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let frame = 0;

    const move = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      dots.forEach((dot) => {
        dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      });
      const target = event.target as HTMLElement | null;
      const interactive = Boolean(target?.closest("a, button"));
      const nativeVideo = Boolean(target?.closest("video"));
      const viewer = Boolean(target?.closest("[data-cursor='view']")) && !interactive;
      dots.forEach((dot) => dot.classList.toggle("is-hidden", nativeVideo));
      rings.forEach((ring) => {
        ring.classList.toggle("is-hidden", nativeVideo);
        ring.classList.toggle("is-active", !nativeVideo && (interactive || viewer));
        ring.classList.toggle("is-view", !nativeVideo && viewer);
      });
    };

    const press = () => rings.forEach((ring) => ring.classList.add("is-pressed"));
    const release = () => rings.forEach((ring) => ring.classList.remove("is-pressed"));

    const animate = () => {
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      rings.forEach((ring) => {
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      });
      frame = window.requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    animate();
    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!sectionTransition) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const scrollTimer = window.setTimeout(() => {
      document.getElementById(sectionTransition.id)?.scrollIntoView({ behavior: "auto", block: "start" });
      window.history.pushState(null, "", `#${sectionTransition.id}`);
      setActiveSection(sectionTransition.id);
    }, 430);
    const finishTimer = window.setTimeout(() => setSectionTransition(null), 1100);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(finishTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [sectionTransition]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowRight") setLightboxIndex((current) => current === null ? 0 : (current + 1) % gallery.length);
      if (event.key === "ArrowLeft") setLightboxIndex((current) => current === null ? 0 : (current - 1 + gallery.length) % gallery.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, gallery.length]);

  const handleHeroPointer = (event: React.PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--hero-x", `${x * 18}px`);
    event.currentTarget.style.setProperty("--hero-y", `${y * 14}px`);
  };

  const handleNavigate: NavigateHandler = (event, item) => {
    event.preventDefault();
    if (sectionTransition) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.getElementById(item.id)?.scrollIntoView({ behavior: "auto", block: "start" });
      window.history.pushState(null, "", `#${item.id}`);
      setActiveSection(item.id);
      return;
    }
    setSectionTransition(item);
  };

  return (
    <div className="site-shell">
      <div className="noise" aria-hidden="true" />
      <div className="scroll-progress" aria-hidden="true"><i /></div>
      <div className="cursor-dot" aria-hidden="true" />
      <div className="cursor-ring" aria-hidden="true"><span>360°</span></div>
      <SideNavigation active={activeSection} onNavigate={handleNavigate} />
      <MobileNavigation active={activeSection} onNavigate={handleNavigate} />

      {sectionTransition && (
        <div className="section-transition" role="status" aria-live="polite" aria-label={`Переход к разделу ${sectionTransition.label}`}>
          <div className="section-transition__content">
            <span>{sectionTransition.number}</span>
            <i aria-hidden="true" />
            <strong>{sectionTransition.label}</strong>
            <small>Переходим к разделу</small>
          </div>
        </div>
      )}

      <main>
        <section id="object" className="hero-section" data-section onPointerMove={handleHeroPointer}>
          <div className="hero-section__media" aria-hidden="true">
            <img src={assets.hero} alt="" />
            <div className="hero-section__veil" />
          </div>

          <div className="hero-topline">
            <span>56 · NIZHNY NOVGOROD</span>
            <span className="hero-topline__status"><i /> 3D ARCHIVE / ONLINE</span>
          </div>

          <div className="hero-content">
            <div className="hero-eyebrow"><span>Объект культурного наследия</span><i /></div>
            <h1>Дом мещан<br />Мироновых <em>—</em><br /><span>М. А. Антонова</span></h1>
            <p>Цифровой двойник памятника деревянного зодчества в историческом центре Нижнего Новгорода.</p>
            <div className="hero-actions">
              <a href="#model" className="button button--primary" data-magnetic>
                <span>Исследовать в 3D</span><Icon name="arrow" />
              </a>
              <a href="#story" className="button button--glass"><span>История объекта</span></a>
            </div>
          </div>

          <div className="hero-facts glass-panel">
            <div><small>Период</small><strong>II половина XIX века</strong></div>
            <div><small>Адрес</small><strong>ул. Короленко, 30А</strong></div>
            <div><small>Тип</small><strong>Деревянное зодчество</strong></div>
          </div>

          <a className="hero-scroll" href="#model" aria-label="Перейти к 3D-модели">
            <span>Листайте, чтобы исследовать</span><i><Icon name="chevron" size={14} /></i>
          </a>
        </section>

        <section id="model" className="content-section model-section" data-section>
          <div className="section-heading reveal">
            <div className="section-kicker"><span>02</span><i /> Digital twin</div>
            <h2>Архитектура<br /><em>в 360°.</em></h2>
            <p>Модель собрана методом фотограмметрии. Вращайте объект, приближайте резьбу и переключайте режим отображения.</p>
          </div>
          <ModelViewer assets={assets} />
        </section>

        <section id="cloud" className="content-section cloud-section" data-section>
          <div className="section-heading section-heading--wide reveal">
            <div className="section-kicker"><span>03</span><i /> Point cloud</div>
            <h2>До поверхности —<br /><em>миллионы точек.</em></h2>
            <p>Исследуйте исходную структуру фотограмметрии. Для браузера подготовлена равномерная выборка из 675 918 цветных точек — достаточно плотная для деталей и лёгкая для интерактивного просмотра.</p>
          </div>
          <PointCloudViewer assets={assets} />
        </section>

        <section id="story" className="content-section story-section" data-section>
          <div className="section-heading section-heading--wide reveal">
            <div className="section-kicker"><span>04</span><i /> Контекст</div>
            <h2>Дом как свидетель<br /><em>городской истории.</em></h2>
            <p>Его ценность — не только в возрасте. Резной фасад хранит язык деревянного Нижнего Новгорода, который почти исчез из современной городской среды.</p>
          </div>

          <div className="story-layout">
            <div className="story-sticky reveal">
              <div className="story-quote">
                <span aria-hidden="true">“</span>
                <p>Цифровая фиксация не заменяет сохранение памятника — но помогает увидеть, изучить и передать его детали дальше.</p>
              </div>
              <div className="story-address glass-panel"><Icon name="pin" /><div><small>Нижний Новгород</small><strong>улица Короленко, 30А</strong></div></div>
            </div>
            <div className="timeline">
              {STORY_ITEMS.map((item, index) => (
                <article className="timeline-item reveal" key={item.tag}>
                  <span className="timeline-item__index">0{index + 1}</span>
                  <div><small>{item.tag}</small><h3>{item.title}</h3><p>{item.text}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="details" className="content-section details-section" data-section>
          <div className="section-heading reveal">
            <div className="section-kicker"><span>05</span><i /> Архив</div>
            <h2>Детали,<br /><em>создающие образ.</em></h2>
            <p>Сначала — художественные ракурсы и детали. Ниже — отдельный измерительный атлас четырёх фасадов и вида сверху. Любой кадр открывается в полном размере.</p>
          </div>

          <div className="gallery-grid">
            {detailGallery.map((item, index) => (
              <button className={`gallery-card gallery-card--${index + 1}${item.survey ? " gallery-card--survey" : ""} reveal`} type="button" key={item.code} onClick={() => setLightboxIndex(index)} data-cursor="view">
                <img src={item.thumb ?? item.src} alt={`${item.title}. ${item.caption}`} />
                <span className="gallery-card__shade" />
                <span className="gallery-card__code">{item.code}</span>
                <span className="gallery-card__copy"><strong>{item.title}</strong><small>{item.caption}</small></span>
                <span className="gallery-card__open">+</span>
              </button>
            ))}
          </div>

          <div className="survey-atlas reveal">
            <div className="survey-atlas__heading">
              <span>Фасадный атлас · 2026</span>
              <h3>Четыре стороны<br /><em>одного объекта.</em></h3>
              <p>Ортофотографии приведены к единой архивной подаче: без технической UV‑текстуры, с сохранением полного поля каждого фасада.</p>
            </div>
            <div className="survey-atlas__grid">
              {surveyGallery.slice(0, 4).map((item, index) => (
                <button className="survey-card" type="button" key={item.code} onClick={() => setLightboxIndex(detailGallery.length + index)} data-cursor="view">
                  <span className="survey-card__code">{item.code}</span>
                  <span className="survey-card__marker">{item.marker}</span>
                  <img src={item.thumb ?? item.src} alt={`${item.title}. ${item.caption}`} />
                  <span className="survey-card__rule" aria-hidden="true" />
                  <span className="survey-card__copy"><strong>{item.title}</strong><small>{item.caption}</small></span>
                  <span className="survey-card__open">↗</span>
                </button>
              ))}
            </div>
            {surveyGallery[4] && (
              <button className="survey-card survey-card--top" type="button" onClick={() => setLightboxIndex(detailGallery.length + 4)} data-cursor="view">
                <span className="survey-card__code">{surveyGallery[4].code}</span>
                <span className="survey-card__marker">{surveyGallery[4].marker}</span>
                <img src={surveyGallery[4].thumb ?? surveyGallery[4].src} alt={`${surveyGallery[4].title}. ${surveyGallery[4].caption}`} />
                <span className="survey-card__rule" aria-hidden="true" />
                <span className="survey-card__copy"><strong>{surveyGallery[4].title}</strong><small>{surveyGallery[4].caption}</small></span>
                <span className="survey-card__open">↗</span>
              </button>
            )}
          </div>
        </section>

        <section id="flight" className="content-section flight-section" data-section>
          <div className="section-heading section-heading--wide reveal">
            <div className="section-kicker"><span>06</span><i /> Motion study</div>
            <h2>Два пролёта.<br /><em>Два масштаба.</em></h2>
            <p>Два 20‑секундных обхода цифровой модели: общий круг для чтения объёма и более близкая траектория для фасадов и кровли.</p>
          </div>

          <div className="flight-grid">
            <FlightVideoCard
              number="01"
              title="Круговой осмотр"
              description="Плавный обход цифровой модели с сохранением общего силуэта дома."
              src={assets.flightOrbit}
              poster={assets.flightOrbitPoster}
            />
            <FlightVideoCard
              number="02"
              title="Фасад и кровля"
              description="Более близкая траектория для сравнения протяжённого фасада и скатов кровли."
              src={assets.flightOverview}
              poster={assets.flightOverviewPoster}
            />
          </div>
        </section>

        <section id="team" className="content-section team-section" data-section>
          <div className="team-intro reveal">
            <div className="section-kicker"><span>07</span><i /> Участники</div>
            <h2>Сделано командой<br /><em>Standoff 2.</em></h2>
            <p>Учебный проект о том, как цифровые инструменты помогают внимательнее смотреть на архитектурное наследие.</p>
          </div>

          <div className="team-list">
            {[
              ["АК", "Коваленко Александр", "Программист"],
              ["РК", "Котов Роман", "Менеджер проекта"],
              ["ВП", "Пащенко Владимир", "Дизайнер"],
            ].map(([initials, name, role], index) => (
              <article className="team-member reveal" key={name}>
                <span className="team-member__index">0{index + 1}</span>
                <div className="team-member__avatar">{initials}</div>
                <div><h3>{name}</h3><p>{role}</p></div>
                <Icon name="arrow" />
              </article>
            ))}
          </div>

          <footer className="site-footer">
            <a href="#object" className="site-footer__mark">ТИМ</a>
            <p>Дом мещан Мироновых — М. А. Антонова<br />Цифровой объект · 2026</p>
            <a href="#object" className="site-footer__top">Наверх <span>↑</span></a>
          </footer>
        </section>
      </main>

      {lightboxIndex !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={gallery[lightboxIndex].title} onMouseDown={(event) => {
          if (event.currentTarget === event.target) setLightboxIndex(null);
        }}>
          <button className="lightbox__close" type="button" onClick={() => setLightboxIndex(null)} aria-label="Закрыть"><Icon name="close" size={22} /></button>
          <button className="lightbox__arrow lightbox__arrow--left" type="button" onClick={() => setLightboxIndex((lightboxIndex - 1 + gallery.length) % gallery.length)} aria-label="Предыдущий снимок"><Icon name="chevron" size={22} /></button>
          <figure>
            <img src={gallery[lightboxIndex].src} alt={gallery[lightboxIndex].title} />
            <figcaption><span>{gallery[lightboxIndex].code}</span><strong>{gallery[lightboxIndex].title}</strong><small>{gallery[lightboxIndex].caption}</small></figcaption>
          </figure>
          <button className="lightbox__arrow lightbox__arrow--right" type="button" onClick={() => setLightboxIndex((lightboxIndex + 1) % gallery.length)} aria-label="Следующий снимок"><Icon name="chevron" size={22} /></button>
        </div>
      )}
    </div>
  );
}
