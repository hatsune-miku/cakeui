import './index.scss'

const letters = [
  { text: 'j', x: 90, fill: '#5b52e0' },
  { text: 'e', x: 192, fill: '#9347d3' },
  { text: 'l', x: 294, fill: '#6a52dc' },
  { text: 'l', x: 362, fill: '#8f45d0' },
  { text: 'y', x: 456, fill: '#5b52e0' },
]
const wave = 'M60 262C200 214 330 296 640 250'
const highlights = [
  'M81 55Q82 47 90 46M82 101V126',
  'M155 124Q161 103 181 96',
  'M280 52V94',
  'M348 52V94',
  'M410 98L420 114',
]
const fin = 'M92 66C108 28 136 0 166 -11Q176 -14 174 -3C171 22 178 46 194 76Z'
const head = 'M16 196C4 108 50 48 119 48C188 48 234 108 222 196Z'

/** Sticker outline, white gap and color are three passes over the same letters, so they always line up. */
function Letters({ outline }: { outline?: { color: string; width: number } }) {
  return (
    <g fill={outline?.color} stroke={outline?.color} strokeWidth={outline?.width}>
      {letters.map((letter) => (
        <text className="jelly-letter" key={letter.x} x={letter.x} y="198" fill={outline ? undefined : letter.fill}>
          {letter.text}
        </text>
      ))}
    </g>
  )
}

export function JellyHero() {
  return (
    <section className="jelly-hero" aria-labelledby="jelly-hero-title">
      <svg className="jelly-sign" viewBox="0 -44 780 344" aria-hidden="true">
        <g className="jelly-word">
          <Letters outline={{ color: '#cdb4ff', width: 50 }} />
          <path d={wave} fill="none" stroke="#cdb4ff" strokeWidth="52" />
          <Letters outline={{ color: '#fff', width: 32 }} />
          <path d={wave} fill="none" stroke="#fff" strokeWidth="35" />
          <Letters />
          <g fill="none" stroke="#fff" strokeWidth="10" opacity="0.5">
            {highlights.map((path) => (
              <path className="jelly-letter" key={path} d={path} />
            ))}
          </g>
        </g>
        <g fill="none" strokeLinecap="round">
          <path d="M62 260C200 216 330 294 638 250" stroke="#a98bf8" strokeWidth="13" />
          <path d="M190 262C330 262 430 300 640 254" stroke="#35cbdc" strokeWidth="11" />
        </g>
        <path
          className="jelly-star"
          d="M206 12C211 31 217 37 236 42C217 47 211 53 206 72C201 53 195 47 176 42C195 37 201 31 206 12Z"
        />
        <g transform="translate(-10 -36)">
          <g className="jelly-splash">
            <g fill="#2fcbe0" stroke="#fff" strokeWidth="14" paintOrder="stroke" strokeLinejoin="round">
              <path d="M102 62C97 42 78 42 60 35C36 26 34 0 56 -4C86 -8 104 26 102 62Z" />
              <path d="M118 56C114 34 118 10 138 2C156 -4 168 12 159 27C151 40 130 38 118 56Z" />
            </g>
            <path
              d="M54 12Q58 4 68 6M136 15Q141 10 147 11"
              fill="none"
              stroke="#fff"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        </g>
        <g transform="translate(528 34)">
          <g className="jelly-friend">
            <g strokeLinejoin="round">
              <path d={fin + head} fill="#cdb4ff" stroke="#cdb4ff" strokeWidth="34" />
              <path d={fin + head} fill="#fff" stroke="#fff" strokeWidth="20" />
            </g>
            <g stroke="#231c44" strokeWidth="6" strokeLinejoin="round">
              <path d={fin} fill="#3f3872" />
              <path d={head} fill="#3f3872" />
              <path d="M42 196C34 142 72 116 119 116C166 116 204 142 196 196Z" fill="#fff6ec" />
            </g>
            <g fill="#fff6ec">
              <ellipse cx="62" cy="98" rx="23" ry="14" transform="rotate(-38 62 98)" />
              <ellipse cx="176" cy="98" rx="23" ry="14" transform="rotate(38 176 98)" />
            </g>
            <path d="M126 34C134 20 144 10 156 4" stroke="#7d74b8" strokeWidth="6" strokeLinecap="round" fill="none" />
            <g fill="#ffb3bd">
              <ellipse cx="72" cy="168" rx="14" ry="8" />
              <ellipse cx="166" cy="168" rx="14" ry="8" />
            </g>
            <g className="jelly-face-smug" stroke="#231c44" strokeWidth="6" strokeLinecap="round" fill="none">
              <path d="M76 142H100M138 142H162M103 164C105 174 117 174 119 165C121 174 133 174 135 164" />
              <circle cx="90" cy="149" r="5" fill="#231c44" />
              <circle cx="152" cy="149" r="5" fill="#231c44" />
            </g>
            <g
              className="jelly-face-happy"
              stroke="#231c44"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M74 150C78 138 94 138 98 150M140 150C144 138 160 138 164 150" />
              <path d="M104 160H134C134 186 104 186 104 160Z" fill="#f0708a" />
            </g>
            <g fill="#3f3872" stroke="#231c44" strokeWidth="6">
              <ellipse cx="34" cy="194" rx="30" ry="17" transform="rotate(14 34 194)" />
              <ellipse cx="204" cy="194" rx="30" ry="17" transform="rotate(-14 204 194)" />
            </g>
          </g>
        </g>
      </svg>
      <h2 className="jelly-hero-title" id="jelly-hero-title">
        软乎乎的果冻特别版
      </h2>
      <p className="jelly-hero-text">还是那些组件，换上大卡片、圆圆的字和会弹的动作。</p>
    </section>
  )
}
