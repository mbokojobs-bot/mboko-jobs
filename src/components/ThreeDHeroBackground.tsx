import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeDHeroBackgroundProps {
  className?: string;
  theme?: 'dark' | 'light' | 'emerald';
}

export const ThreeDHeroBackground: React.FC<ThreeDHeroBackgroundProps> = ({
  className = '',
  theme = 'dark',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let disposed = false;
    let cleanupScene: (() => void) | null = null;

    const initTimer = window.setTimeout(() => {
      if (disposed || !mountRef.current) return;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
      } catch {
        return;
      }

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
      camera.position.z = 30;

      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      container.appendChild(renderer.domElement);

      const particlesCount = 220;
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particlesCount * 3);
      const colors = new Float32Array(particlesCount * 3);

      const emeraldPrimary = new THREE.Color('#10b981');
      const emeraldDeep = new THREE.Color('#059669');
      const mintLight = new THREE.Color('#6ee7b7');

      for (let i = 0; i < particlesCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = Math.cbrt(Math.random()) * 22;

        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi) - 5;

        const choice = Math.random();
        const pColor = choice < 0.45 ? emeraldPrimary : choice < 0.8 ? emeraldDeep : mintLight;
        colors[i * 3] = pColor.r;
        colors[i * 3 + 1] = pColor.g;
        colors[i * 3 + 2] = pColor.b;
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size: 0.72,
        vertexColors: true,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });

      const particlesMesh = new THREE.Points(geometry, material);
      scene.add(particlesMesh);

      const icoGeometry = new THREE.IcosahedronGeometry(9, 1);
      const icoMaterial = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.11,
      });
      const icoMesh = new THREE.Mesh(icoGeometry, icoMaterial);
      icoMesh.position.set(12, 2, -10);
      scene.add(icoMesh);

      const torusGeometry = new THREE.TorusGeometry(14, 0.08, 12, 64);
      const torusMaterial = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.14,
      });
      const torusMesh = new THREE.Mesh(torusGeometry, torusMaterial);
      torusMesh.position.set(-10, -4, -8);
      torusMesh.rotation.x = Math.PI / 3;
      scene.add(torusMesh);

      let mouseX = 0;
      let mouseY = 0;
      let targetX = 0;
      let targetY = 0;

      const handleMouseMove = (event: MouseEvent) => {
        const rect = container.getBoundingClientRect();
        mouseX = ((event.clientX - rect.left) / (rect.width || width)) * 2 - 1;
        mouseY = -((event.clientY - rect.top) / (rect.height || height)) * 2 + 1;
      };

      window.addEventListener('mousemove', handleMouseMove, { passive: true });

      const handleResize = () => {
        if (!container) return;
        const newWidth = container.clientWidth;
        const newHeight = container.clientHeight;
        if (newWidth <= 0 || newHeight <= 0) return;
        camera.aspect = newWidth / newHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, newHeight);
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      let animationFrameId = 0;
      const clock = new THREE.Clock();

      const animate = () => {
        if (disposed) return;
        animationFrameId = requestAnimationFrame(animate);
        const elapsedTime = clock.getElapsedTime();

        targetX += (mouseX * 3.5 - targetX) * 0.04;
        targetY += (mouseY * 3.5 - targetY) * 0.04;

        camera.position.x = targetX;
        camera.position.y = targetY;
        camera.lookAt(scene.position);

        particlesMesh.rotation.y = elapsedTime * 0.035;
        particlesMesh.rotation.x = elapsedTime * 0.015;

        icoMesh.rotation.x = elapsedTime * 0.07;
        icoMesh.rotation.y = elapsedTime * 0.1;

        torusMesh.rotation.z = elapsedTime * 0.04;
        torusMesh.rotation.y = elapsedTime * 0.025;

        renderer.render(scene, camera);
      };

      animate();

      cleanupScene = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        cancelAnimationFrame(animationFrameId);
        resizeObserver.disconnect();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
        geometry.dispose();
        material.dispose();
        icoGeometry.dispose();
        icoMaterial.dispose();
        torusGeometry.dispose();
        torusMaterial.dispose();
        renderer.dispose();
      };
    }, 150);

    return () => {
      disposed = true;
      window.clearTimeout(initTimer);
      if (cleanupScene) cleanupScene();
    };
  }, [theme]);

  return (
    <div
      ref={mountRef}
      className={`absolute inset-0 pointer-events-none overflow-hidden z-0 ${className}`}
    />
  );
};
