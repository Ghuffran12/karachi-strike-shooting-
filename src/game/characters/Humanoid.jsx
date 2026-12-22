// Procedural low-poly humanoid (original, no external assets). Front faces -Z.
export default function Humanoid({ rig, skin = '#c8a07a', cloth = '#3d5a80', pants = '#202028', gun = false }) {
  const box = (p, a, c) => <mesh position={p}><boxGeometry args={a} /><meshLambertMaterial color={c} /></mesh>
  const arm = (i, x) => (
    <group ref={(r) => (rig.arms[i] = r)} position={[x, 1.45, 0]}>{box([0, -0.3, 0], [0.14, 0.62, 0.14], skin)}</group>
  )
  return (
    <>
      {box([-0.14, 0.4, 0], [0.22, 0.8, 0.26], pants)}
      {box([0.14, 0.4, 0], [0.22, 0.8, 0.26], pants)}
      {box([0, 1.15, 0], [0.56, 0.7, 0.32], cloth)}
      {box([0, 1.68, 0], [0.3, 0.3, 0.3], skin)}
      {arm(0, -0.38)}
      {arm(1, 0.38)}
      {gun && box([0.2, 1.3, -0.15 - gun[2] / 2], [gun[0], gun[1], gun[2]], gun[3])}
    </>
  )
}
