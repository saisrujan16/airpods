import React, { Suspense, useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Environment, Float, PerspectiveCamera, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

// --- COMPONENT: IMAGE POD ---

const AirPodImage = ({ side, podRef }) => {
  // Load the generated high-quality image
  const texture = useLoader(THREE.TextureLoader, '/airpod.png');
  
  // Mirror the texture for the right side if we only have the left image
  const mirroredTexture = useMemo(() => {
    if (side === 'right') {
      const clonedTexture = texture.clone();
      clonedTexture.wrapS = THREE.RepeatWrapping;
      clonedTexture.repeat.x = -1;
      return clonedTexture;
    }
    return texture;
  }, [texture, side]);

  return (
    <group ref={podRef}>
      <mesh scale={[3, 3, 1]} rotation={[0, 0, side === 'right' ? -0.1 : 0.1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial 
          map={mirroredTexture} 
          transparent={true} 
          side={THREE.DoubleSide} 
          // Use alphaTest to handle the black background if generated as black
          alphaTest={0.01}
        />
      </mesh>
    </group>
  );
};

// --- COMPONENT: CASE MODEL (OPEN & CLOSED) ---

const CaseModel = ({ openCaseMatRef, closedCaseMatRef, groupRef }) => {
  const openTexture = useLoader(THREE.TextureLoader, '/open_empty_case.png');
  const closedTexture = useLoader(THREE.TextureLoader, '/charging_case.png');
  
  return (
    <group ref={groupRef}>
      <mesh scale={[4, 4, 1]} rotation={[0, 0, 0]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial 
          ref={openCaseMatRef}
          map={openTexture} 
          transparent={true} 
          alphaTest={0.01}
          opacity={0}
        />
      </mesh>
      <mesh scale={[4, 4, 1]} position={[0, 0, 0.01]} rotation={[0, 0, 0]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial 
          ref={closedCaseMatRef}
          map={closedTexture} 
          transparent={true} 
          alphaTest={0.01}
          opacity={1}
        />
      </mesh>
    </group>
  );
};

// --- SCENE ---

const Scene = () => {
  const cameraRef = useRef();
  const modelGroupRef = useRef();
  const leftPodRef = useRef();
  const rightPodRef = useRef();
  const caseGroupRef = useRef();
  const openCaseMatRef = useRef();
  const closedCaseMatRef = useRef();

  useGSAP(() => {
    if (!leftPodRef.current || !rightPodRef.current || !cameraRef.current || !modelGroupRef.current || !caseGroupRef.current || !openCaseMatRef.current || !closedCaseMatRef.current) return;

    // --- INITIAL STATE: Offscreen at top ---
    gsap.set(leftPodRef.current.position, { y: 12, x: -6, z: 0 });
    gsap.set(rightPodRef.current.position, { y: 12, x: 6, z: 0 });
    // Case initial state: hidden below
    gsap.set(caseGroupRef.current.position, { y: -15, x: 0, z: 0 });
    gsap.set(caseGroupRef.current.scale, { x: 0.5, y: 0.5, z: 0.5 });
    // Text initial state
    gsap.set('.final-text-box', { opacity: 0, y: 30, filter: "blur(10px)" });
    
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: ".scroller",
        start: "top top",
        end: "bottom bottom",
        scrub: 1.2,
      }
    });

    // 1. Intro: Descend and Settle
    tl.to(leftPodRef.current.position, { y: 0, x: -2.2, duration: 1.5, ease: "expo.out" }, 0)
      .to(rightPodRef.current.position, { y: 0, x: 2.2, duration: 1.5, ease: "expo.out" }, 0)
      .to(cameraRef.current.position, { z: 12, duration: 1.5 }, 0);

    // 2. Cinematic Rotation Effect (Tilt and Swing)
    tl.to(modelGroupRef.current.rotation, { y: Math.PI * 0.1, z: 0.05, duration: 2 }, 1.5)
      .to(leftPodRef.current.rotation, { z: 0.3, duration: 2 }, 1.5)
      .to(rightPodRef.current.rotation, { z: -0.3, duration: 2 }, 1.5);

    // 3. Zoom into details
    tl.to(cameraRef.current.position, { z: 6, x: -1.2, y: 0.5, duration: 2, ease: "power3.inOut" }, 3.5)
      .to(leftPodRef.current.scale, { x: 1.2, y: 1.2, duration: 2 }, 3.5);

    // SCENE 1 - Transition from intro
    tl.to(cameraRef.current.position, { z: 12, x: 0, y: 0, duration: 2 }, 6)
      .to(modelGroupRef.current.rotation, { y: 0, duration: 2 }, 6)
      .to(leftPodRef.current.rotation, { z: 0.2, duration: 2 }, 6)
      .to(rightPodRef.current.rotation, { z: -0.2, duration: 2 }, 6)
      .to(leftPodRef.current.position, { x: -1.8, y: 2.5, duration: 2, ease: "power2.out" }, 6)
      .to(rightPodRef.current.position, { x: 1.8, y: 2.5, duration: 2, ease: "power2.out" }, 6)
      .to(leftPodRef.current.scale, { x: 0.9, y: 0.9, duration: 2 }, 6);

    const D = 10;   // Total duration of the new final scroll sequence
    const T0 = 8;  // Timeline offset to start this sequence

    // [0.0 - 0.2] Empty charging case appears
    tl.to(caseGroupRef.current.position, { y: -0.8, duration: 0.2 * D, ease: "power2.out" }, T0 + 0.0 * D)
      .to(caseGroupRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.2 * D, ease: "power2.out" }, T0 + 0.0 * D);

    // [0.2 - 0.35] Case lid opens smoothly with spring easing
    tl.to(closedCaseMatRef.current, { opacity: 0, duration: 0.02 * D }, T0 + 0.2 * D)
      .to(openCaseMatRef.current, { opacity: 1, duration: 0.02 * D }, T0 + 0.2 * D)
      .to(caseGroupRef.current.scale, { x: 1.05, y: 1.15, duration: 0.05 * D, ease: "power1.out" }, T0 + 0.2 * D)
      .to(caseGroupRef.current.scale, { x: 1, y: 1, duration: 0.1 * D, ease: "elastic.out(1, 0.3)" }, T0 + 0.25 * D);

    // [0.35 - 0.65] AirPods docking sequence (Curved 3D path, perfect alignment, magnetic snap)
    // Applying exact docking slots inside the open empty case image
    tl.to(leftPodRef.current.position, {
        motionPath: { path: [{ x: -1.2, y: 1 }, { x: -0.8, y: 0 }, { x: -0.38, y: -0.68 }] },
        duration: 0.3 * D,
        ease: "power2.inOut"
      }, T0 + 0.35 * D)
      .to(rightPodRef.current.position, {
        motionPath: { path: [{ x: 1.2, y: 1 }, { x: 0.8, y: 0 }, { x: 0.38, y: -0.68 }] },
        duration: 0.3 * D,
        ease: "power2.inOut"
      }, T0 + 0.35 * D)
      .to(leftPodRef.current.rotation, { z: 0, duration: 0.2 * D, ease: "power1.inOut" }, T0 + 0.35 * D)
      .to(rightPodRef.current.rotation, { z: 0, duration: 0.2 * D, ease: "power1.inOut" }, T0 + 0.35 * D)
      // Add depth Z-axis scale adjustment
      .to(leftPodRef.current.scale, { x: 0.58, y: 0.58, duration: 0.3 * D, ease: "power2.inOut" }, T0 + 0.35 * D)
      .to(rightPodRef.current.scale, { x: 0.58, y: 0.58, duration: 0.3 * D, ease: "power2.inOut" }, T0 + 0.35 * D);

    // Magnetic snap effect at final insertion explicitly applied at 0.60 - 0.65
    tl.to(caseGroupRef.current.scale, { x: 1.02, y: 0.98, duration: 0.02 * D, ease: "power1.in" }, T0 + 0.6 * D)
      .to(caseGroupRef.current.scale, { x: 1, y: 1, duration: 0.03 * D, ease: "back.out(2)" }, T0 + 0.62 * D)
      .to(leftPodRef.current.position, { y: -0.73, duration: 0.03 * D, ease: "expo.out" }, T0 + 0.62 * D)
      .to(rightPodRef.current.position, { y: -0.73, duration: 0.03 * D, ease: "expo.out" }, T0 + 0.62 * D);

    // [0.65 - 0.8] Show text
    tl.to('.final-text-box', { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.15 * D, ease: "power2.out" }, T0 + 0.65 * D)
      .to(caseGroupRef.current.position, { y: 0, duration: 0.15 * D, ease: "sine.inOut" }, T0 + 0.65 * D);

    // [0.8 - 1.0] Case closes slowly, Text fades out, Scene ends
    tl.to(openCaseMatRef.current, { opacity: 0, duration: 0.1 * D }, T0 + 0.8 * D)
      .to(closedCaseMatRef.current, { opacity: 1, duration: 0.1 * D }, T0 + 0.8 * D)
      .to(modelGroupRef.current.scale, { x: 0, y: 0, duration: 0.01 * D }, T0 + 0.8 * D) // Lock buds inside
      .to('.final-text-box', { opacity: 0, y: -20, filter: "blur(5px)", duration: 0.2 * D, ease: "power2.inOut" }, T0 + 0.8 * D)
      .to(caseGroupRef.current.scale, { x: 0.9, y: 0.9, duration: 0.2 * D, ease: "power2.inOut" }, T0 + 0.8 * D)
      .to(cameraRef.current.position, { z: 14, duration: 0.2 * D, ease: "power2.inOut" }, T0 + 0.8 * D);

  }, []);

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 0, 15]} fov={35} />
      <Environment preset="city" />
      <ambientLight intensity={1} />
      
      <group ref={modelGroupRef}>
        <Float speed={1.8} rotationIntensity={0.1} floatIntensity={0.5}>
          <AirPodImage side="left" podRef={leftPodRef} />
          <AirPodImage side="right" podRef={rightPodRef} />
        </Float>
      </group>

      <group ref={caseGroupRef}>
        <Float speed={2} rotationIntensity={0.05} floatIntensity={0.2}>
          <CaseModel groupRef={caseGroupRef} openCaseMatRef={openCaseMatRef} closedCaseMatRef={closedCaseMatRef} />
        </Float>
      </group>
      
      {/* Subtle landing floor with shadow */}
      <ContactShadows 
         position={[0, -4, 0]} 
         opacity={0.3} 
         scale={15} 
         blur={1.5} 
         far={5} 
      />
    </>
  );
};

// --- MAIN APP ---

const App = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.4 });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => { lenis.destroy(); clearTimeout(timer); };
  }, []);

  return (
    <div className="scroller" style={{ backgroundColor: '#000', minHeight: '100vh' }}>
      {loading && (
        <div style={{ 
          position: 'fixed', inset: 0, zIndex: 1000, 
          backgroundColor: '#000', display: 'flex', 
          justifyContent: 'center', alignItems: 'center',
          flexDirection: 'column'
        }}>
          <h2 style={{ color: '#fff', fontFamily: 'Outfit', fontWeight: 600, letterSpacing: '0.2em' }}>AIRPODS PRO</h2>
          <p style={{ color: '#888', marginTop: '10px', fontSize: '12px' }}>High Fidelity Audio</p>
        </div>
      )}

      <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
        <Canvas gl={{ antialias: true, alpha: true }}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      <nav className="apple-nav">
        <div className="nav-content">
          <span className="logo"></span>
          <span className="product-name">AirPods Pro</span>
          <button className="buy-btn">Buy</button>
        </div>
      </nav>

      <div style={{ position: 'relative', zIndex: 1, pointerEvents: 'none' }}>
        <section className="section">
          <div className="section-content">
            <h1 className="hero-title">AirPods Pro</h1>
            <p className="hero-subtitle">Rebuilt from the sound up.</p>
          </div>
        </section>

        <section className="section">
          <div className="section-content">
            <h2 className="section-heading">Active Noise Cancellation.</h2>
            <p className="section-desc">Up to 2x more noise cancelled for ultra clarity.</p>
          </div>
        </section>

        <section className="section">
          <div className="section-content">
            <h2 className="section-heading">The detail is in the sound.</h2>
          </div>
        </section>

        <section className="section">
          <div className="section-content" style={{ opacity: 0.6 }}>
            <h2 className="section-heading">Ethereal Comfort.</h2>
          </div>
        </section>

        <section className="section">
          <div className="section-content">
            <h1 className="hero-title">Designed for perfection.</h1>
          </div>
        </section>

        <section className="section">
          {/* Filler section, GSAP text takes over */}
        </section>

        {/* Global fixed text manipulated by GSAP timeline */}
        <div className="final-text-box" style={{
          position: 'fixed',
          top: '25vh',
          left: 0,
          width: '100%',
          textAlign: 'center',
          zIndex: 10,
          pointerEvents: 'none'
        }}>
          <h1 className="hero-title" style={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>Up to 30 hours<br/>of battery life.</h1>
        </div>

        <div style={{ height: '900vh' }}></div>
      </div>
    </div>
  );
};

export default App;
