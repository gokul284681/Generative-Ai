"use client";

import React from "react";

/**
 * Tasteful, role-appropriate Chettinad Hospitality Cast inside the 3D mansion:
 * - Reception Host in formal white veshti with restrained border + ivory cotton shirt
 * - Dining Hall Attendant in dignified Kandangi-inspired mustard & brick-red cotton saree
 */
export function ChettinadStaff() {
  return (
    <group>
      {/* Reception Host inside Entrance Hall (Mugappu) */}
      <group position={[-2.15, 0.41, -1.55]} rotation={[0, 0.45, 0]}>
        {/* White veshti with subtle antique border */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.17, 0.90, 16]} />
          <meshStandardMaterial color="#f6f1e6" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.171, 0.173, 0.09, 16]} />
          <meshStandardMaterial color="#b38842" roughness={0.65} />
        </mesh>
        {/* Tailored ivory cotton shirt */}
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.15, 0.48, 16]} />
          <meshStandardMaterial color="#efe8d8" roughness={0.75} />
        </mesh>
        {/* Head & hair */}
        <mesh position={[0, 1.54, 0]} castShadow>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color="#d8a27c" roughness={0.58} />
        </mesh>
        <mesh position={[0, 1.59, -0.02]} castShadow>
          <sphereGeometry args={[0.112, 14, 14]} />
          <meshStandardMaterial color="#231915" roughness={0.7} />
        </mesh>
      </group>

      {/* Dining Hall Attendant in Kandangi Cotton Saree (mustard & brick-red border) */}
      <group position={[-3.3, 0.41, -9.2]} rotation={[0, 0.55, 0]}>
        {/* Draped Kandangi saree skirt */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.135, 0.19, 0.92, 16]} />
          <meshStandardMaterial color="#c48a34" roughness={0.76} />
        </mesh>
        {/* Contrasting brick-red Kandangi border */}
        <mesh position={[0, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.186, 0.192, 0.10, 16]} />
          <meshStandardMaterial color="#7b2b24" roughness={0.72} />
        </mesh>
        {/* Blouse & diagonal saree pallu */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.135, 0.40, 16]} />
          <meshStandardMaterial color="#7b2b24" roughness={0.72} />
        </mesh>
        <mesh position={[0.02, 1.12, 0.02]} rotation={[0.1, 0, -0.42]} castShadow>
          <boxGeometry args={[0.14, 0.44, 0.27]} />
          <meshStandardMaterial color="#c48a34" roughness={0.74} />
        </mesh>
        {/* Head & braided hair */}
        <mesh position={[0, 1.48, 0]} castShadow>
          <sphereGeometry args={[0.105, 16, 16]} />
          <meshStandardMaterial color="#d8a27c" roughness={0.58} />
        </mesh>
        <mesh position={[0, 1.52, -0.02]} castShadow>
          <sphereGeometry args={[0.108, 14, 14]} />
          <meshStandardMaterial color="#1f1714" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
