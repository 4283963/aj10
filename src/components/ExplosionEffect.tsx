import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ExplosionEffectProps {
  position: [number, number, number];
  active: boolean;
  intensity?: number;
  onComplete?: () => void;
}

export default function ExplosionEffect({
  position,
  active,
  intensity = 1,
  onComplete,
}: ExplosionEffectProps) {
  const particlesRef = useRef<THREE.Points>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const fireRef = useRef<THREE.Mesh>(null);
  const startTimeRef = useRef<number>(0);
  const completedRef = useRef(false);

  const particleCount = Math.floor(200 * intensity);
  const duration = 2.0;

  const { positions, velocities, colors, sizes } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (1.5 + Math.random() * 3) * intensity;

      positions[i3] = 0;
      positions[i3 + 1] = 0;
      positions[i3 + 2] = 0;

      velocities[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i3 + 1] = Math.cos(phi) * speed + 1;
      velocities[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const colorType = Math.random();
      if (colorType < 0.3) {
        colors[i3] = 1;
        colors[i3 + 1] = 0.2;
        colors[i3 + 2] = 0;
      } else if (colorType < 0.6) {
        colors[i3] = 1;
        colors[i3 + 1] = 0.8;
        colors[i3 + 2] = 0.2;
      } else if (colorType < 0.8) {
        colors[i3] = 0.8;
        colors[i3 + 1] = 0.8;
        colors[i3 + 2] = 0.8;
      } else {
        colors[i3] = 0.3;
        colors[i3 + 1] = 0.3;
        colors[i3 + 2] = 0.3;
      }

      sizes[i] = 0.05 + Math.random() * 0.1;
    }

    return { positions, velocities, colors, sizes };
  }, [particleCount, intensity]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, [positions, colors, sizes]);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uPixelRatio;

        void main() {
          vColor = color;
          vAlpha = 1.0 - smoothstep(0.0, 2.0, uTime);
          
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * uPixelRatio * (1.0 - smoothstep(0.0, 2.0, uTime) * 0.7);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          
          float alpha = vAlpha * (1.0 - smoothstep(0.0, 0.5, dist));
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  useEffect(() => {
    if (active) {
      startTimeRef.current = Date.now();
      completedRef.current = false;
    }
  }, [active]);

  useFrame((state, delta) => {
    if (!active || !particlesRef.current) return;

    const elapsed = (Date.now() - startTimeRef.current) / 1000;

    if (elapsed > duration && !completedRef.current) {
      completedRef.current = true;
      onComplete?.();
      return;
    }

    if (elapsed > duration) return;

    const posAttr = geometry.getAttribute("position") as THREE.BufferAttribute;
    const posArray = posAttr.array as Float32Array;

    const gravity = -9.8;
    const drag = 0.5;

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;

      velocities[i3 + 1] += gravity * delta * 0.1;
      velocities[i3] *= 1 - drag * delta;
      velocities[i3 + 1] *= 1 - drag * delta;
      velocities[i3 + 2] *= 1 - drag * delta;

      posArray[i3] += velocities[i3] * delta;
      posArray[i3 + 1] += velocities[i3 + 1] * delta;
      posArray[i3 + 2] += velocities[i3 + 2] * delta;
    }

    posAttr.needsUpdate = true;

    shaderMaterial.uniforms.uTime.value = elapsed;

    if (shockwaveRef.current) {
      const scale = 1 + elapsed * 3 * intensity;
      shockwaveRef.current.scale.set(scale, scale, scale);
      const mat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - elapsed / 0.5);
    }

    if (fireRef.current) {
      const scale = 1 + elapsed * 0.5;
      fireRef.current.scale.set(scale, scale, scale);
      const mat = fireRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.8 - elapsed * 0.4);
    }
  });

  if (!active) return null;

  return (
    <group position={position}>
      <points ref={particlesRef} geometry={geometry} material={shaderMaterial} />

      <mesh ref={shockwaveRef}>
        <ringGeometry args={[0.5, 0.7, 32]} />
        <meshBasicMaterial
          color="#ff4400"
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <mesh ref={fireRef}>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshBasicMaterial
          color="#ff8800"
          transparent
          opacity={0.6}
          depthWrite={false}
        />
      </mesh>

      <pointLight
        color="#ff4400"
        intensity={5 * intensity}
        distance={10}
        decay={2}
      />
    </group>
  );
}
