import sceneBg from '../assets/scene-bg.png';

export function SceneBackground() {
  return (
    <div
      className="scene-background"
      role="presentation"
      aria-hidden="true"
      style={{ backgroundImage: `url(${sceneBg})` }}
    />
  );
}
