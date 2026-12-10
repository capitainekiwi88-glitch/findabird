import Svg, { Circle, Path } from 'react-native-svg';

import {
  BIRD_EYE,
  BIRD_SHAPES,
  BIRD_VIEWBOX,
  BirdColors,
  DEFAULT_BIRD_COLORS,
} from '@/constants/bird-shapes';

type Props = { colors?: BirdColors | null; size?: number };

// Dessine un oiseau à partir du gabarit.
// Les couleurs viennent de l'espèce ; une partie non renseignée reste grise.
export function BirdAvatar({ colors, size = 48 }: Props) {
  const palette = { ...DEFAULT_BIRD_COLORS, ...colors };
  return (
    <Svg width={size} height={size} viewBox={BIRD_VIEWBOX}>
      {BIRD_SHAPES.map((shape) => (
        <Path key={shape.part} d={shape.d} fill={palette[shape.part]} />
      ))}
      <Circle cx={BIRD_EYE.cx} cy={BIRD_EYE.cy} r={BIRD_EYE.r} fill={palette.oeil} />
    </Svg>
  );
}
