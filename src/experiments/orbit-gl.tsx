"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, ShaderMaterial } from "three";
import { useEffect, useMemo, useRef } from "react";
import { makeCloud, orbitScale } from "./orbit";
import type { Settings } from "@/lib/catalog";
import type { PointerState } from "./types";

const vertex = /* glsl */ `
  attribute vec4 shade;
  attribute float size;
  uniform float t, twist, spread, pixels;
  uniform vec2 angle, scale;
  varying vec4 tint;
  void main(){
    float a=position.x+t*0.08;
    float spin=twist*a+t*0.42+0.7*sin(2.0*a-t*0.23);
    mat2 rot=mat2(cos(spin),sin(spin),-sin(spin),cos(spin));
    vec2 section=rot*position.yz*spread;
    float r=1.0+section.x;
    float z=section.y+0.19*sin(2.0*a+0.9+t*0.36);
    float tilt=0.51+angle.y+0.08*sin(t*0.25);
    float yaw=0.31+angle.x;
    vec2 xy=vec2(r*cos(a), r*sin(a)*sin(tilt)+z*cos(tilt));
    float depth=-r*sin(a)*cos(tilt)+z*sin(tilt);
    xy=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*xy;
    gl_Position=vec4(scale*xy,depth*0.2,1.0);
    gl_PointSize=max(1.0,size*pixels*(1.0+depth*0.22));
    tint=vec4(shade.rgb,shade.a*(0.83+0.2*depth));
  }
`;
const fragment = /* glsl */ `
  varying vec4 tint;
  void main(){
    vec2 p=gl_PointCoord*2.0-1.0;
    float d=dot(p,p);
    float alpha=1.0-smoothstep(0.02,0.96,d);
    gl_FragColor=vec4(tint.rgb,tint.a*alpha);
  }
`;

type Props = {
  playing: boolean;
  settings: Settings;
  pointer: PointerState;
  onFail: () => void;
  onReady: () => void;
};
function Ring({ playing, settings, pointer, onReady, onFail }: Props) {
  const { size, viewport, invalidate, gl } = useThree();
  const compact = size.width < 580;
  const cloud = useMemo(
    () => makeCloud(compact ? 72 : 98, compact ? 700 : 1110, settings.palette),
    [compact, settings.palette],
  );
  const material = useRef<ShaderMaterial>(null);
  const elapsed = useRef(0);
  const ready = useRef(false);
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      twist: { value: 3 },
      spread: { value: 1 },
      angle: { value: [0, 0] },
      scale: { value: [1, 1] },
      pixels: { value: 2 },
    }),
    [],
  );
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFail);
    return () => canvas.removeEventListener("webglcontextlost", onFail);
  }, [gl, onFail]);
  useEffect(() => {
    invalidate();
  }, [playing, settings, pointer, invalidate]);
  useFrame((_, delta) => {
    const shader = material.current;
    if (!shader) return;
    if (playing) elapsed.current += Math.min(delta, 0.045) * settings.speed;
    const u = shader.uniforms;
    const k = orbitScale(size.width, size.height);
    u.t.value = elapsed.current;
    u.spread.value = settings.spread;
    u.twist.value = settings.twist;
    u.angle.value = [pointer.yaw, pointer.pitch];
    u.scale.value = [(k * 2) / size.width, (k * 2) / size.height];
    u.pixels.value = Math.max(1.35, k * (compact ? 0.012 : 0.0094)) * viewport.dpr;
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    if (playing) invalidate();
  });
  return (
    <points frustumCulled={false}>
      <bufferGeometry key={String(compact) + settings.palette}>
        <bufferAttribute attach="attributes-position" args={[cloud.coords, 3]} />
        <bufferAttribute attach="attributes-shade" args={[cloud.shades, 4]} />
        <bufferAttribute attach="attributes-size" args={[cloud.sizes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

export default function OrbitGL(props: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" }}
    >
      <Ring {...props} />
    </Canvas>
  );
}
