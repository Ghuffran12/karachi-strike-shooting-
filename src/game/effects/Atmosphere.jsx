import { useGame } from '../../store/gameStore.js'
import { cur } from '../missions/index.js'

export default function Atmosphere() {
  const gfx = useGame((s) => s.settings.gfx), { sky, fog, amb, ambI, dirI } = cur.m.mood
  return (
    <>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, fog[0], gfx === 'low' ? Math.min(fog[1], 50) : fog[1]]} />
      <ambientLight intensity={ambI} color={amb} />
      {dirI > 0 && <directionalLight position={[20, 30, 10]} intensity={dirI} color="#9fb8d8" />}
    </>
  )
}
