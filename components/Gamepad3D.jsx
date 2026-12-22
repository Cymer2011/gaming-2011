"use client";

import * as THREE from "three";
import { useEffect, useRef, useState } from "react";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function getCameraTopYAtDepth(camera, depth) {
  camera.updateMatrixWorld(true);
  const topRayPoint = new THREE.Vector3(0, 1, 0.5).unproject(camera);
  const rayDirection = topRayPoint.sub(camera.position).normalize();
  const distance = (depth - camera.position.z) / rayDirection.z;
  return camera.position.y + rayDirection.y * distance;
}

function ControllerFallback() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 520 420" aria-hidden="true">
      <defs>
        <linearGradient id="controller-shell" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#f2f3f2" />
          <stop offset="1" stopColor="#cfd1d2" />
        </linearGradient>
        <linearGradient id="controller-cable" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#cfd1d2" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d7d8d7" />
        </linearGradient>
        <filter id="controller-shadow" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#000000" floodOpacity="0.5" />
        </filter>
      </defs>
      <path d="M260 152 C261 113 249 91 255 61 C259 39 279 25 278 -18" fill="none" stroke="#73777a" strokeOpacity="0.45" strokeWidth="15" strokeLinecap="round" />
      <path d="M260 152 C261 113 249 91 255 61 C259 39 279 25 278 -18" fill="none" stroke="url(#controller-cable)" strokeWidth="10" strokeLinecap="round" />
      <g filter="url(#controller-shadow)">
        <path d="M86 185 C92 148 127 135 165 143 L218 154 C245 160 275 160 302 154 L355 143 C393 135 428 148 434 185 L451 267 C457 299 445 335 425 345 C405 355 383 339 365 314 L342 280 C328 261 308 253 286 257 C269 260 251 260 234 257 C212 253 192 261 178 280 L155 314 C137 339 115 355 95 345 C75 335 63 299 69 267 Z" fill="url(#controller-shell)" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="3" />
        <rect x="221" y="169" width="78" height="20" rx="10" fill="#d9dbdc" />
        <path d="M137 216 H158 V239 H181 V260 H158 V283 H137 V260 H114 V239 H137 Z" fill="#858a8e" />
        <circle cx="205" cy="263" r="34" fill="#d2d4d5" />
        <circle cx="205" cy="263" r="25" fill="#70767a" />
        <circle cx="205" cy="258" r="18" fill="#92989b" />
        <circle cx="315" cy="263" r="34" fill="#d2d4d5" />
        <circle cx="315" cy="263" r="25" fill="#70767a" />
        <circle cx="315" cy="258" r="18" fill="#92989b" />
        <circle cx="370" cy="200" r="13" fill="#8f9598" />
        <circle cx="394" cy="224" r="13" fill="#2fb39c" />
        <circle cx="370" cy="248" r="13" fill="#4e7be8" />
        <circle cx="346" cy="224" r="13" fill="#fa9021" />
        <path d="M103 192 C111 164 133 154 159 158 M361 158 C389 154 410 164 418 192" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function Gamepad3D({ className = "" }) {
  const hostRef = useRef(null);
  const mountRef = useRef(null);
  const inputRef = useRef({
    x: 0,
    y: 0,
    active: false,
    dragging: false,
    previousX: 0,
    previousY: 0,
    impulseX: 0,
    impulseY: 0,
    scrollImpulseX: 0,
    scrollImpulseZ: 0,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount) return undefined;

    let disposed = false;
    let frame = 0;
    let renderer;
    let resizeObserver;
    let onScroll;
    let onResize;
    let visibilityObserver;
    let canvas;
    let contextLost = false;
    let isVisible = false;
    let model;
    let pivot;
    let scene;
    let camera;

    const initialize = () => {
      try {
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        camera.position.set(0, 0, 7);
        camera.lookAt(0, 0, 0);

        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: "default",
          failIfMajorPerformanceCaveat: false,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.domElement.setAttribute("aria-hidden", "true");
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.pointerEvents = "none";
        mount.appendChild(renderer.domElement);
        canvas = renderer.domElement;

        scene.add(new THREE.HemisphereLight(0xfff5e9, 0x222631, 2.1));
        const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
        keyLight.position.set(-3, 5, 6);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0xa9c4ff, 1.4);
        rimLight.position.set(4, 1, -3);
        scene.add(rimLight);
        const amberLight = new THREE.PointLight(0xfa9021, 9, 9, 2);
        amberLight.position.set(3, 1.5, 3);
        scene.add(amberLight);

        pivot = new THREE.Group();
        pivot.position.set(0, 2.35, 0);
        scene.add(pivot);

        model = new THREE.Group();
        model.position.set(0, -2.7, 0);
        pivot.add(model);

        const shellMaterial = new THREE.MeshPhysicalMaterial({
          color: 0xf1f2f0,
          roughness: 0.29,
          metalness: 0.04,
          clearcoat: 0.75,
          clearcoatRoughness: 0.24,
        });
        const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xc4c8ca, roughness: 0.42, metalness: 0.12 });
        const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x555c61, roughness: 0.46, metalness: 0.08 });
        const stickMaterial = new THREE.MeshStandardMaterial({ color: 0x767d81, roughness: 0.38, metalness: 0.08 });

        const body = new THREE.Shape();
        body.moveTo(-1.82, 0.58);
        body.bezierCurveTo(-1.84, 1.0, -1.51, 1.17, -1.12, 1.13);
        body.bezierCurveTo(-0.72, 1.08, -0.38, 0.96, -0.15, 0.9);
        body.bezierCurveTo(-0.05, 0.87, 0.05, 0.87, 0.15, 0.9);
        body.bezierCurveTo(0.38, 0.96, 0.72, 1.08, 1.12, 1.13);
        body.bezierCurveTo(1.51, 1.17, 1.84, 1.0, 1.82, 0.58);
        body.bezierCurveTo(1.8, 0.18, 1.72, -0.3, 1.58, -0.72);
        body.bezierCurveTo(1.48, -1.04, 1.3, -1.18, 1.12, -1.17);
        body.bezierCurveTo(0.9, -1.16, 0.72, -0.88, 0.52, -0.72);
        body.bezierCurveTo(0.32, -0.56, 0.15, -0.53, 0, -0.53);
        body.bezierCurveTo(-0.15, -0.53, -0.32, -0.56, -0.52, -0.72);
        body.bezierCurveTo(-0.72, -0.88, -0.9, -1.16, -1.12, -1.17);
        body.bezierCurveTo(-1.3, -1.18, -1.48, -1.04, -1.58, -0.72);
        body.bezierCurveTo(-1.72, -0.3, -1.8, 0.18, -1.82, 0.58);
        body.closePath();

        const bodyGeometry = new THREE.ExtrudeGeometry(body, {
          depth: 0.34,
          bevelEnabled: true,
          bevelSegments: 5,
          steps: 1,
          bevelSize: 0.085,
          bevelThickness: 0.08,
          curveSegments: 14,
        });
        bodyGeometry.translate(0, 0, -0.17);
        model.add(new THREE.Mesh(bodyGeometry, shellMaterial));

        const makeRoundedPlate = (width, height, radius, depth, material, x, y, z) => {
          const shape = new THREE.Shape();
          const left = -width / 2;
          const right = width / 2;
          const bottom = -height / 2;
          const top = height / 2;
          const r = Math.min(radius, width / 2, height / 2);
          shape.moveTo(left + r, bottom);
          shape.lineTo(right - r, bottom);
          shape.quadraticCurveTo(right, bottom, right, bottom + r);
          shape.lineTo(right, top - r);
          shape.quadraticCurveTo(right, top, right - r, top);
          shape.lineTo(left + r, top);
          shape.quadraticCurveTo(left, top, left, top - r);
          shape.lineTo(left, bottom + r);
          shape.quadraticCurveTo(left, bottom, left + r, bottom);
          const geometry = new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: true,
            bevelSegments: 3,
            bevelSize: Math.min(0.025, depth * 0.3),
            bevelThickness: Math.min(0.025, depth * 0.3),
            curveSegments: 5,
          });
          geometry.translate(0, 0, -depth / 2);
          const mesh = new THREE.Mesh(geometry, material);
          mesh.position.set(x, y, z);
          model.add(mesh);
          return mesh;
        };

        makeRoundedPlate(0.72, 0.2, 0.08, 0.055, trimMaterial, 0, 0.64, 0.195);
        makeRoundedPlate(0.16, 0.09, 0.035, 0.045, darkMaterial, -0.2, 0.82, 0.19);
        makeRoundedPlate(0.16, 0.09, 0.035, 0.045, darkMaterial, 0.2, 0.82, 0.19);

        const dpadShape = new THREE.Shape();
        const cross = [
          [-0.12, 0.42], [0.12, 0.42], [0.12, 0.12], [0.42, 0.12],
          [0.42, -0.12], [0.12, -0.12], [0.12, -0.42], [-0.12, -0.42],
          [-0.12, -0.12], [-0.42, -0.12], [-0.42, 0.12], [-0.12, 0.12],
        ];
        dpadShape.moveTo(cross[0][0], cross[0][1]);
        for (let index = 1; index < cross.length; index += 1) dpadShape.lineTo(cross[index][0], cross[index][1]);
        dpadShape.closePath();
        const dpadGeometry = new THREE.ExtrudeGeometry(dpadShape, {
          depth: 0.095,
          bevelEnabled: true,
          bevelSegments: 3,
          bevelSize: 0.025,
          bevelThickness: 0.025,
        });
        dpadGeometry.translate(0, 0, -0.047);
        const dpad = new THREE.Mesh(dpadGeometry, darkMaterial);
        dpad.position.set(-1.23, 0.24, 0.22);
        model.add(dpad);

        const addCircle = (x, y, radius, z, material) => {
          const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), material);
          mesh.position.set(x, y, z);
          model.add(mesh);
          return mesh;
        };

        const addStick = (x, y) => {
          addCircle(x, y, 0.29, 0.19, trimMaterial);
          addCircle(x, y, 0.235, 0.205, darkMaterial);
          const stemGeometry = new THREE.CylinderGeometry(0.14, 0.17, 0.11, 32);
          stemGeometry.rotateX(Math.PI / 2);
          const stem = new THREE.Mesh(stemGeometry, trimMaterial);
          stem.position.set(x, y, 0.265);
          model.add(stem);
          const capGeometry = new THREE.CylinderGeometry(0.21, 0.23, 0.09, 32);
          capGeometry.rotateX(Math.PI / 2);
          const cap = new THREE.Mesh(capGeometry, stickMaterial);
          cap.position.set(x, y, 0.35);
          model.add(cap);
          addCircle(x, y, 0.17, 0.4, new THREE.MeshStandardMaterial({ color: 0x858b8f, roughness: 0.35 }));
        };
        addStick(-0.57, -0.31);
        addStick(0.53, -0.31);

        const addFaceButton = (x, y, color) => {
          addCircle(x, y, 0.17, 0.185, trimMaterial);
          const buttonGeometry = new THREE.CylinderGeometry(0.125, 0.145, 0.1, 32);
          buttonGeometry.rotateX(Math.PI / 2);
          const button = new THREE.Mesh(
            buttonGeometry,
            new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.04, clearcoat: 0.65 })
          );
          button.position.set(x, y, 0.29);
          model.add(button);
        };
        addFaceButton(1.2, 0.48, 0x9da2a4);
        addFaceButton(1.49, 0.19, 0x2fb39c);
        addFaceButton(1.2, -0.1, 0x4e7be8);
        addFaceButton(0.91, 0.19, 0xfa9021);

        const cableCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.96, 0.02),
          new THREE.Vector3(-0.02, 1.25, 0.02),
          new THREE.Vector3(-0.08, 1.55, 0.015),
          new THREE.Vector3(-0.04, 1.82, 0.01),
          new THREE.Vector3(0.08, 2.04, 0.005),
          new THREE.Vector3(0.08, 2.32, 0.002),
          new THREE.Vector3(0.05, 2.52, 0.001),
          new THREE.Vector3(0, 2.7, 0),
        ]);
        const cable = new THREE.Mesh(
          new THREE.TubeGeometry(cableCurve, 64, 0.035, 10, false),
          new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            emissive: 0x292929,
            emissiveIntensity: 0.5,
            roughness: 0.24,
            clearcoat: 0.75,
          })
        );
        model.add(cable);
        const cableCore = new THREE.Mesh(
          new THREE.TubeGeometry(cableCurve, 64, 0.012, 8, false),
          new THREE.MeshBasicMaterial({
            color: 0xfffcf5,
            transparent: true,
            opacity: 0.88,
            depthTest: false,
            depthWrite: false,
            toneMapped: false,
          })
        );
        cableCore.renderOrder = 10;
        model.add(cableCore);

        const updateCableAnchor = (anchorY, bodyCenterY) => {
          const cableTopLocalY = Math.max(1.02, anchorY - bodyCenterY);
          const cableLength = cableTopLocalY - 0.96;
          const curvedLength = Math.min(1.35, cableLength);
          const points = [
            new THREE.Vector3(0, 0.96, 0.02),
            new THREE.Vector3(-0.02, 0.96 + curvedLength * 0.18, 0.02),
            new THREE.Vector3(-0.08, 0.96 + curvedLength * 0.4, 0.015),
            new THREE.Vector3(-0.04, 0.96 + curvedLength * 0.62, 0.01),
            new THREE.Vector3(0.08, 0.96 + curvedLength * 0.82, 0.005),
            new THREE.Vector3(0, 0.96 + curvedLength, 0),
          ];
          const straightStartY = 0.96 + curvedLength;
          for (let y = straightStartY + 1.4; y < cableTopLocalY - 0.1; y += 1.4) {
            points.push(new THREE.Vector3(0, y, 0));
          }
          if (cableTopLocalY - straightStartY > 0.001) {
            points.push(new THREE.Vector3(0, cableTopLocalY, 0));
          }

          const nextGeometry = new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(points),
            Math.max(96, Math.ceil(cableTopLocalY * 18)),
            0.035,
            10,
            false
          );
          const nextCoreGeometry = new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(points),
            Math.max(96, Math.ceil(cableTopLocalY * 18)),
            0.012,
            8,
            false
          );
          const previousGeometry = cable.geometry;
          const previousCoreGeometry = cableCore.geometry;
          cable.geometry = nextGeometry;
          cableCore.geometry = nextCoreGeometry;
          previousGeometry.dispose();
          previousCoreGeometry.dispose();
        };

        const highlightCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.48, 0.76, 0.19),
          new THREE.Vector3(-0.92, 0.96, 0.19),
          new THREE.Vector3(-0.45, 0.82, 0.19),
          new THREE.Vector3(0, 0.78, 0.19),
          new THREE.Vector3(0.45, 0.82, 0.19),
          new THREE.Vector3(0.92, 0.96, 0.19),
          new THREE.Vector3(1.48, 0.76, 0.19),
        ]);
        model.add(new THREE.Mesh(
          new THREE.TubeGeometry(highlightCurve, 36, 0.012, 6, false),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52 })
        ));

        let pixelsPerUnit = 90;
        let sceneWidth = mount.clientWidth;
        let sceneHeight = mount.clientHeight;
        const resize = () => {
          if (!renderer || !camera) return;
          sceneWidth = Math.max(1, mount.clientWidth);
          sceneHeight = Math.max(1, mount.clientHeight);
          const bodyCenterScreenY = sceneHeight * 0.54;
          const safeHalfWidth = Math.max(1, (sceneWidth - 32) / 2);
          const horizontalSwingPixels = bodyCenterScreenY * Math.sin(0.2);
          const horizontalScaleLimit = (safeHalfWidth - horizontalSwingPixels) / 2.25;
          const verticalScaleLimit = (sceneHeight * 0.46 - 20) / 1.65;
          pixelsPerUnit = Math.max(10, Math.min(84, horizontalScaleLimit, verticalScaleLimit));
          const cameraDistance = sceneHeight /
            (2 * pixelsPerUnit * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
          renderer.setSize(sceneWidth, sceneHeight, false);
          camera.aspect = sceneWidth / sceneHeight;
          camera.position.set(0, 0, cameraDistance);
          camera.lookAt(0, 0, 0);
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld(true);
          const anchorY = getCameraTopYAtDepth(camera, 0);
          const bodyCenterY = anchorY - (sceneHeight * 0.54) / pixelsPerUnit;
          pivot.position.set(0, anchorY, 0);
          model.position.set(0, bodyCenterY - anchorY, 0);
          updateCableAnchor(anchorY, bodyCenterY);
        };
        resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
        resizeObserver?.observe(host);
        onResize = resize;
        window.addEventListener("resize", resize, { passive: true });
        resize();

        let lastScrollPosition = window.scrollY;
        let lastScrollSource = window;
        let lastScrollTime = performance.now();
        onScroll = (event) => {
          if (!isVisible) return;
          const target = event.target;
          const source =
            target instanceof HTMLElement &&
            target !== document.body &&
            target !== document.documentElement &&
            target.scrollHeight > target.clientHeight + 1
              ? target
              : window;
          const position = source === window ? window.scrollY : source.scrollTop;
          const now = performance.now();
          const elapsed = Math.max(12, now - lastScrollTime);
          const speed = source === lastScrollSource ? (position - lastScrollPosition) / elapsed : 0;
          inputRef.current.scrollImpulseZ = clamp(inputRef.current.scrollImpulseZ + speed * 0.035, -0.24, 0.24);
          inputRef.current.scrollImpulseX = clamp(inputRef.current.scrollImpulseX - speed * 0.012, -0.12, 0.12);
          lastScrollPosition = position;
          lastScrollSource = source;
          lastScrollTime = now;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("scroll", onScroll, { passive: true, capture: true });

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let swingX = 0;
        let swingZ = 0;
        let velocityX = 0;
        let velocityZ = 0;
        const clock = new THREE.Clock();
        let previousTime = 0;

        const animate = () => {
          frame = 0;
          if (disposed || contextLost) return;
          if (!isVisible) return;
          const elapsed = clock.getElapsedTime();
          const deltaTime = Math.min(0.04, Math.max(0.001, elapsed - previousTime || 1 / 60));
          previousTime = elapsed;
          const pointer = inputRef.current;

          velocityZ += pointer.impulseX * 0.0035 + pointer.scrollImpulseZ;
          velocityX -= pointer.impulseY * 0.0025;
          velocityX += pointer.scrollImpulseX;
          pointer.impulseX = 0;
          pointer.impulseY = 0;
          pointer.scrollImpulseX *= 0.86;
          pointer.scrollImpulseZ *= 0.86;

          const idleAngle = reducedMotion ? 0 : Math.sin(elapsed * 0.82) * 0.024;
          const targetX = pointer.active ? -pointer.y * 0.075 : 0;
          const targetZ = idleAngle + (pointer.active ? pointer.x * 0.085 : 0);
          velocityX += (-4.2 * (swingX - targetX) - 1.45 * velocityX) * deltaTime;
          velocityZ += (-4.0 * (swingZ - targetZ) - 1.35 * velocityZ) * deltaTime;
          swingX = clamp(swingX + velocityX * deltaTime, -0.2, 0.2);
          swingZ = clamp(swingZ + velocityZ * deltaTime, -0.2, 0.2);
          pivot.rotation.x = swingX;
          pivot.rotation.z = swingZ;

          renderer.render(scene, camera);
          frame = window.requestAnimationFrame(animate);
        };

        if (typeof IntersectionObserver !== "undefined") {
          visibilityObserver = new IntersectionObserver(([entry]) => {
            isVisible = entry.isIntersecting;
            if (!isVisible) {
              inputRef.current.scrollImpulseX = 0;
              inputRef.current.scrollImpulseZ = 0;
              if (frame) window.cancelAnimationFrame(frame);
              frame = 0;
            } else if (!frame && !disposed && !contextLost) {
              frame = window.requestAnimationFrame(animate);
            }
          });
          visibilityObserver.observe(host);
        } else {
          isVisible = true;
          frame = window.requestAnimationFrame(animate);
        }

        canvas.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          contextLost = true;
          if (frame) window.cancelAnimationFrame(frame);
          canvas.style.display = "none";
          setReady(false);
        });
        setReady(true);
      } catch (error) {
        console.warn("3D controller unavailable; showing the illustrated fallback.", error);
        if (canvas) canvas.remove();
        renderer?.dispose();
        if (!disposed) setReady(false);
      }
    };

    initialize();

    return () => {
      disposed = true;
      if (frame) window.cancelAnimationFrame(frame);
      visibilityObserver?.disconnect();
      resizeObserver?.disconnect();
      if (onScroll) window.removeEventListener("scroll", onScroll);
      if (onScroll) document.removeEventListener("scroll", onScroll, true);
      if (onResize) window.removeEventListener("resize", onResize);
      if (canvas) canvas.remove();
      if (renderer) {
        scene?.traverse((object) => {
          if (!object.isMesh) return;
          object.geometry?.dispose();
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material?.dispose();
        });
        renderer.dispose();
      }
    };
  }, []);

  const updatePointer = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const pointer = inputRef.current;
    const nextX = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
    const nextY = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);

    if (pointer.active) {
      pointer.impulseX = clamp(pointer.impulseX + event.clientX - pointer.previousX, -30, 30);
      pointer.impulseY = clamp(pointer.impulseY + event.clientY - pointer.previousY, -30, 30);
    }

    pointer.x = nextX;
    pointer.y = nextY;
    pointer.active = true;
    pointer.previousX = event.clientX;
    pointer.previousY = event.clientY;
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    updatePointer(event);
    inputRef.current.dragging = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event) => {
    const pointer = inputRef.current;
    pointer.dragging = false;
    pointer.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerLeave = () => {
    if (!inputRef.current.dragging) inputRef.current.active = false;
  };

  return (
    <div
      ref={hostRef}
      className={`relative left-1/2 block h-[480px] w-[min(560px,calc(100vw-32px))] max-w-none -translate-x-1/2 overflow-visible touch-none select-none sm:h-[520px] ${className}`}
      role="img"
      aria-label="Interactive 3D white wired game controller"
      onPointerEnter={updatePointer}
      onPointerMove={updatePointer}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={handlePointerUp}
    >
      {!ready && <ControllerFallback />}
      <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />
    </div>
  );
}
