/**
 * SVG wheel generation
 * Based on design by Soma Szoboszlai
 * https://codepen.io/szsoma/pen/bYEXGx
 */

import type { Sector } from '../../types';
import { WHEEL_CONSTANTS } from '../../core/config/constants';

const WHEEL_CENTER = 365;
const WHEEL_RADIUS = 329.1;
const TEXT_RADIUS_RATIO = 0.65;
const STICK_WIDTH = 9.3;
const STICK_HEIGHT = 24.33;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * JavaScript engines disagree on the last digits of Math.sin / Math.cos. Rounding keeps the markup
 * identical on the server and in every browser, so hydration does not report a mismatch.
 * Four decimals, not three: some coordinates are exact at four (258.0425) and would sit right
 * on a rounding boundary at three.
 */
const round = (value: number) => Math.round(value * 10_000) / 10_000;

/** Splits text into lines that fit between the middle circle and the rim. Words are never broken. */
const wrapText = (text: string, textFontSize: number): string[] => {
  const maxCharsPerLine = Math.floor((WHEEL_RADIUS * 0.4) / (textFontSize * 0.6));
  const lines: string[] = [];
  let currentLine = '';

  text.split(' ').forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length <= maxCharsPerLine) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  });
  if (currentLine) lines.push(currentLine);

  return lines;
};

export const generateSectorPaths = (
  sectors: readonly Sector[],
  wheelColors: readonly string[],
  borderColor: string,
  borderWidth: number,
  textFontSize: number,
  textColor: string,
) => {
  const degreesPerSector = 360 / sectors.length;

  return sectors.map((sector, index) => {
    const startAngle = index * degreesPerSector + WHEEL_CONSTANTS.FIRST_SECTOR_START;
    const endAngle = (index + 1) * degreesPerSector + WHEEL_CONSTANTS.FIRST_SECTOR_START;

    const x1 = round(WHEEL_CENTER + WHEEL_RADIUS * Math.cos(toRadians(startAngle)));
    const y1 = round(WHEEL_CENTER + WHEEL_RADIUS * Math.sin(toRadians(startAngle)));
    const x2 = round(WHEEL_CENTER + WHEEL_RADIUS * Math.cos(toRadians(endAngle)));
    const y2 = round(WHEEL_CENTER + WHEEL_RADIUS * Math.sin(toRadians(endAngle)));

    const largeArc = degreesPerSector > 180 ? 1 : 0;
    const path = `M ${WHEEL_CENTER},${WHEEL_CENTER} L ${x1},${y1} A ${WHEEL_RADIUS},${WHEEL_RADIUS} 0 ${largeArc},1 ${x2},${y2} Z`;

    const textAngle = (startAngle + endAngle) / 2;
    const textRadius = WHEEL_RADIUS * TEXT_RADIUS_RATIO;
    const textX = round(WHEEL_CENTER + textRadius * Math.cos(toRadians(textAngle)));
    const textY = round(WHEEL_CENTER + textRadius * Math.sin(toRadians(textAngle)));

    const sectorColor = wheelColors[index % wheelColors.length];
    const lines = wrapText(sector.text || sector.label, textFontSize);

    return (
      // Index keys keep rendering stable even if two sectors share an id.
      <g key={index} className="prize-wheel__sector">
        <path
          className="prize-wheel__sector-path"
          d={path}
          fill={sectorColor}
          stroke={borderWidth === 0 ? sectorColor : borderColor}
          strokeWidth={borderWidth === 0 ? 1 : borderWidth}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <text
          className="prize-wheel__sector-text"
          fill={textColor}
          fontSize={textFontSize}
          fontWeight="bold"
          textAnchor="middle"
          dominantBaseline="middle"
          transform={`rotate(${textAngle}, ${textX}, ${textY})`}
          style={{
            pointerEvents: 'none',
            userSelect: 'none',
            textTransform: 'uppercase',
          }}
        >
          {lines.map((line, i) => (
            <tspan key={i} x={textX} y={textY} dy={`${(i - (lines.length - 1) / 2) * 1.2}em`}>
              {line}
            </tspan>
          ))}
        </text>
      </g>
    );
  });
};

export const generateSticks = (sectorsLength: number, sticksColor: string) => {
  const degreesPerSector = 360 / sectorsLength;

  return Array.from({ length: sectorsLength }, (_, i) => (
    <rect
      key={i}
      className="prize-wheel__stick"
      x={WHEEL_CENTER - STICK_WIDTH / 2}
      y={5}
      width={STICK_WIDTH}
      height={STICK_HEIGHT}
      rx="4"
      ry="4"
      fill={sticksColor}
      transform={`rotate(${i * degreesPerSector} ${WHEEL_CENTER} ${WHEEL_CENTER})`}
    />
  ));
};
