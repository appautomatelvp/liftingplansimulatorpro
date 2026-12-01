// @purpose: Kiểm thử sàn lưới kỹ thuật fwidth (TechGridFloor) và bóng tiếp xúc mềm theo cao độ nâng (SoftContactShadowPlane)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  TECH_GRID_THEMES,
  createTechGridFloor,
  createSoftContactShadowPlane
} from '../src/graphics/TechGridFloor.js';

describe('TechGridFloor & SoftContactShadowPlane', () => {
  it('builds fwidth anti-aliased shader grid and switches cleanly between dark, light, and quay themes', () => {
    const grid = createTechGridFloor(THREE, { size: 180, cellSize: 1.0, sectionSize: 5.0 });
    expect(grid.mesh.material).toBeInstanceOf(THREE.ShaderMaterial);
    expect(grid.mesh.material.fragmentShader).toContain('fwidth');
    expect(grid.shadowCatcher.receiveShadow).toBe(true);
    expect(grid.shadowCatcher.material).toBeInstanceOf(THREE.ShadowMaterial);

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial());
    const quayMat = new THREE.MeshStandardMaterial({ color: 0x334155 });

    grid.syncWithPreset('dark_studio', floorMesh, quayMat);
    expect(grid.getTheme()).toBe('dark');
    expect(grid.material.uniforms.uAxisColor.value.getHex()).toBe(TECH_GRID_THEMES.dark.axisColor);
    expect(floorMesh.material.color.getHex()).toBe(TECH_GRID_THEMES.dark.floorColor);

    grid.syncWithPreset('print_plan', floorMesh, quayMat);
    expect(grid.getTheme()).toBe('light');
    expect(floorMesh.material.color.getHex()).toBe(TECH_GRID_THEMES.light.floorColor);

    grid.syncWithPreset('liebherr_studio', floorMesh, quayMat);
    expect(grid.getTheme()).toBe('quay');
    expect(floorMesh.material).toBe(quayMat);

    expect(() => grid.dispose()).not.toThrow();
  });

  it('attenuates and spreads soft contact shadow as cargo lifts above ground', () => {
    const shadow = createSoftContactShadowPlane(THREE);
    const opGrounded = shadow.update({ x: 1, z: -2, bottomY: 0, lengthM: 12, widthM: 2.5, theme: 'dark' });
    const scaleGroundedX = shadow.mesh.scale.x;

    const opLifted = shadow.update({ x: 1, z: -2, bottomY: 4.0, lengthM: 12, widthM: 2.5, theme: 'dark' });
    const scaleLiftedX = shadow.mesh.scale.x;

    expect(opGrounded).toBeGreaterThan(0.25);
    expect(opLifted).toBeLessThan(opGrounded * 0.2);
    expect(scaleLiftedX).toBeGreaterThan(scaleGroundedX);
    expect(shadow.mesh.position.x).toBe(1);
    expect(shadow.mesh.position.z).toBe(-2);
    expect(() => shadow.dispose()).not.toThrow();
  });
});
