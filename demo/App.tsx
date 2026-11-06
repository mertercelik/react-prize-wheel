import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { PrizeWheel } from '../src';
import type { Sector, PrizeWheelRef } from '../src';
import '../src/components/PrizeWheel/PrizeWheel.css';
import './demo.css';

const MAX_SECTORS = 24;

const DEFAULT_LABELS = [
  'Diamond', 'Star', 'Crown', 'Heart',
  'Clover', 'Gem', 'Bolt', 'Fire',
  'Moon', 'Sun', 'Ring', 'Bell',
  'Cherry', 'Rocket', 'Globe', 'Shield',
  'Coin', 'Flame', 'Leaf', 'Pearl',
  'Arrow', 'Wave', 'Snow', 'Spark',
];

const createDefaultSectors = (): Sector[] =>
  DEFAULT_LABELS.map((label, i) => ({ id: i + 1, label, text: label, probability: 10 }));

interface RangeSettingProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

function RangeSetting({ label, value, min, max, step = 1, onChange }: RangeSettingProps) {
  const id = useId();
  return (
    <div className="setting-item">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

interface ColorSettingProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorSetting({ label, value, onChange }: ColorSettingProps) {
  const id = useId();
  return (
    <div className="setting-item">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function App() {
  const wheelRef = useRef<PrizeWheelRef>(null);
  const [winner, setWinner] = useState<Sector | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [sectorCount, setSectorCount] = useState(8);
  const [duration, setDuration] = useState(4);
  const [minSpins, setMinSpins] = useState(5);
  const [maxSpins, setMaxSpins] = useState(8);

  const [frameColor, setFrameColor] = useState('#e3e3e3');
  const [middleColor, setMiddleColor] = useState('#e3e3e3');
  const [middleDotColor, setMiddleDotColor] = useState('#d0d0d0');
  const [winIndicatorColor, setWinIndicatorColor] = useState('#e3e3e3');
  const [winIndicatorDotColor, setWinIndicatorDotColor] = useState('#d0d0d0');
  const [sticksColor, setSticksColor] = useState('#e3e3e3');
  const [wheelColor1, setWheelColor1] = useState('#1592e8');
  const [wheelColor2, setWheelColor2] = useState('#14c187');
  const [borderColor, setBorderColor] = useState('#e3e3e3');
  const [borderWidth, setBorderWidth] = useState(1);

  const [wheelShadowColor, setWheelShadowColor] = useState('#000000');
  const [wheelShadowOpacity, setWheelShadowOpacity] = useState(0.06);
  const [middleShadowColor, setMiddleShadowColor] = useState('#000000');
  const [middleShadowOpacity, setMiddleShadowOpacity] = useState(0.08);
  const [indicatorShadowColor, setIndicatorShadowColor] = useState('#000000');
  const [indicatorShadowOpacity, setIndicatorShadowOpacity] = useState(0.1);

  const [textFontSize, setTextFontSize] = useState(18);
  const [textColor, setTextColor] = useState('#ffffff');

  // All 24 sectors are kept, the wheel shows the first `sectorCount`. Edits survive when the
  // sector count is lowered and raised again.
  const [allSectors, setAllSectors] = useState<Sector[]>(createDefaultSectors);
  const sectors = useMemo(() => allSectors.slice(0, sectorCount), [allSectors, sectorCount]);

  // '' = random (probability based), otherwise the id passed to spin(winningSectorId)
  const [forcedWinnerId, setForcedWinnerId] = useState('');

  useEffect(() => {
    if (!settingsOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [settingsOpen]);

  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinner(null);
  };

  const handleSpinEnd = (sector: Sector) => {
    setIsSpinning(false);
    setWinner(sector);
  };

  const handleButtonClick = () => {
    wheelRef.current?.spin(forcedWinnerId === '' ? undefined : Number(forcedWinnerId));
  };

  const handleSectorCountChange = (count: number) => {
    setSectorCount(count);
    if (Number(forcedWinnerId) > count) setForcedWinnerId('');
  };

  // Keep minSpins <= maxSpins, otherwise PrizeWheel throws
  const handleMinSpinsChange = (value: number) => {
    setMinSpins(value);
    if (value > maxSpins) setMaxSpins(value);
  };

  const handleMaxSpinsChange = (value: number) => {
    setMaxSpins(value);
    if (value < minSpins) setMinSpins(value);
  };

  const updateSector = (index: number, changes: Partial<Sector>) => {
    setAllSectors((current) =>
      current.map((sector, i) => (i === index ? { ...sector, ...changes } : sector)),
    );
  };

  return (
    <div className="demo-container">
      {!settingsOpen && (
        <button
          className="settings-toggle"
          onClick={() => setSettingsOpen(true)}
          aria-label="Open settings"
        >
          &#x2630;
        </button>
      )}

      <aside className={`sidebar ${settingsOpen ? 'sidebar--open' : ''}`} aria-label="Settings">
        <div className="sidebar-header">
          <h2>Settings</h2>
          <button
            className="sidebar-close"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
          >
            &#x2715;
          </button>
        </div>

        <div className="sidebar-content">
          <section className="settings-section">
            <h3>General</h3>
            <div className="settings-grid">
              <RangeSetting
                label={`Sectors: ${sectorCount}`}
                min={2}
                max={MAX_SECTORS}
                value={sectorCount}
                onChange={handleSectorCountChange}
              />
              <RangeSetting
                label={`Duration: ${duration}s`}
                min={2}
                max={10}
                step={0.5}
                value={duration}
                onChange={setDuration}
              />
              <RangeSetting
                label={`Min Spins: ${minSpins}`}
                min={1}
                max={10}
                value={minSpins}
                onChange={handleMinSpinsChange}
              />
              <RangeSetting
                label={`Max Spins: ${maxSpins}`}
                min={1}
                max={10}
                value={maxSpins}
                onChange={handleMaxSpinsChange}
              />
            </div>
          </section>

          <section className="settings-section">
            <h3>Result</h3>
            <p className="section-description">
              Random uses the probability weights. Picking a sector simulates a result decided by your
              backend: <code>spin(winningSectorId)</code>.
            </p>
            <div className="setting-item">
              <select
                className="winner-select"
                value={forcedWinnerId}
                onChange={(e) => setForcedWinnerId(e.target.value)}
                aria-label="Winning sector"
              >
                <option value="">Random (probability)</option>
                {sectors.map((sector) => (
                  <option key={sector.id} value={String(sector.id)}>
                    #{sector.id} {sector.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className="settings-section">
            <h3>Sectors</h3>
            <p className="section-description">Label and probability weight for each sector</p>
            {sectors.map((sector, index) => (
              <div key={sector.id} className="sector-item">
                <span className="sector-index" aria-hidden="true">{index + 1}</span>
                <input
                  type="text"
                  value={sector.label}
                  onChange={(e) => updateSector(index, { label: e.target.value, text: e.target.value })}
                  placeholder="Label"
                  aria-label={`Sector ${index + 1} label`}
                />
                <input
                  type="number"
                  value={sector.probability ?? 10}
                  onChange={(e) => updateSector(index, { probability: Number(e.target.value) })}
                  placeholder="Weight"
                  min="0"
                  max="100"
                  aria-label={`Sector ${index + 1} probability weight`}
                />
              </div>
            ))}
          </section>

          <section className="settings-section">
            <h3>Wheel</h3>
            <div className="settings-grid">
              <ColorSetting label="Color A" value={wheelColor1} onChange={setWheelColor1} />
              <ColorSetting label="Color B" value={wheelColor2} onChange={setWheelColor2} />
              <ColorSetting label="Border" value={borderColor} onChange={setBorderColor} />
              <ColorSetting label="Text" value={textColor} onChange={setTextColor} />
            </div>
          </section>

          <section className="settings-section">
            <h3>Frame</h3>
            <div className="settings-grid">
              <ColorSetting label="Frame" value={frameColor} onChange={setFrameColor} />
              <ColorSetting label="Center" value={middleColor} onChange={setMiddleColor} />
              <ColorSetting label="Center Dot" value={middleDotColor} onChange={setMiddleDotColor} />
              <ColorSetting label="Sticks" value={sticksColor} onChange={setSticksColor} />
            </div>
          </section>

          <section className="settings-section">
            <h3>Indicator</h3>
            <div className="settings-grid">
              <ColorSetting label="Color" value={winIndicatorColor} onChange={setWinIndicatorColor} />
              <ColorSetting label="Dot" value={winIndicatorDotColor} onChange={setWinIndicatorDotColor} />
            </div>
          </section>

          <section className="settings-section">
            <h3>Styling</h3>
            <div className="settings-grid">
              <RangeSetting
                label={`Border: ${borderWidth}px`}
                min={0}
                max={10}
                step={0.5}
                value={borderWidth}
                onChange={setBorderWidth}
              />
              <RangeSetting
                label={`Font Size: ${textFontSize}px`}
                min={10}
                max={32}
                value={textFontSize}
                onChange={setTextFontSize}
              />
            </div>
          </section>

          <section className="settings-section">
            <h3>Shadows</h3>
            <div className="settings-grid">
              <ColorSetting label="Wheel" value={wheelShadowColor} onChange={setWheelShadowColor} />
              <RangeSetting
                label={`W. Opacity: ${wheelShadowOpacity.toFixed(2)}`}
                min={0}
                max={1}
                step={0.01}
                value={wheelShadowOpacity}
                onChange={setWheelShadowOpacity}
              />
              <ColorSetting label="Center" value={middleShadowColor} onChange={setMiddleShadowColor} />
              <RangeSetting
                label={`C. Opacity: ${middleShadowOpacity.toFixed(2)}`}
                min={0}
                max={1}
                step={0.01}
                value={middleShadowOpacity}
                onChange={setMiddleShadowOpacity}
              />
              <ColorSetting label="Indicator" value={indicatorShadowColor} onChange={setIndicatorShadowColor} />
              <RangeSetting
                label={`I. Opacity: ${indicatorShadowOpacity.toFixed(2)}`}
                min={0}
                max={1}
                step={0.01}
                value={indicatorShadowOpacity}
                onChange={setIndicatorShadowOpacity}
              />
            </div>
          </section>
        </div>
      </aside>

      {settingsOpen && <div className="sidebar-overlay" onClick={() => setSettingsOpen(false)} />}

      <main className="main-content">
        <div className="header">
          <h1>React Prize Wheel</h1>
          <p><a href="https://www.npmjs.com/package/@mertercelik/react-prize-wheel" target="_blank" rel="noopener noreferrer">@mertercelik/react-prize-wheel</a></p>
        </div>

        {/* Always rendered so the wheel never moves when the result appears; announced to screen readers */}
        <div className="result-slot" aria-live="polite">
          {winner && !isSpinning && (
            <div className="winner-banner">
              <span className="winner-dot" aria-hidden="true" />
              <span className="winner-label">{winner.label}</span>
              <span className="winner-id">#{winner.id}</span>
            </div>
          )}
        </div>

        <div className="wheel-container">
          <PrizeWheel
            ref={wheelRef}
            sectors={sectors}
            onSpinStart={handleSpinStart}
            onSpinEnd={handleSpinEnd}
            duration={duration}
            minSpins={minSpins}
            maxSpins={maxSpins}
            frameColor={frameColor}
            middleColor={middleColor}
            middleDotColor={middleDotColor}
            winIndicatorColor={winIndicatorColor}
            winIndicatorDotColor={winIndicatorDotColor}
            sticksColor={sticksColor}
            wheelColors={[wheelColor1, wheelColor2]}
            borderColor={borderColor}
            borderWidth={borderWidth}
            wheelShadowColor={wheelShadowColor}
            wheelShadowOpacity={wheelShadowOpacity}
            middleShadowColor={middleShadowColor}
            middleShadowOpacity={middleShadowOpacity}
            indicatorShadowColor={indicatorShadowColor}
            indicatorShadowOpacity={indicatorShadowOpacity}
            textFontSize={textFontSize}
            textColor={textColor}
          />
        </div>

        <button
          className="spin-button"
          onClick={handleButtonClick}
          disabled={isSpinning}
        >
          {isSpinning ? 'Spinning...' : 'Spin'}
        </button>
      </main>
    </div>
  );
}

export default App;
